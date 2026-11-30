import asyncio
import json
import logging
import sys
from typing import Any

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from dom_utils import get_dom_snapshot
from planner import get_next_actions
from executor import launch_browser, take_screenshot, execute_action


# --------------------------------------------------
# Configuration
# --------------------------------------------------

MAX_STEPS = 10
MAX_CONSECUTIVE_ERRORS = 3
BROWSER_START_URL = "https://www.google.com"


# --------------------------------------------------
# Logging
# --------------------------------------------------

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(name)s - %(message)s",
)
logger = logging.getLogger(__name__)


# --------------------------------------------------
# FastAPI Application
# --------------------------------------------------

app = FastAPI(title="BrowserPilot")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# WebSocket Helpers
# --------------------------------------------------

async def send_message(websocket: WebSocket, data: dict[str, Any]) -> None:
    """Send a JSON message to the frontend."""
    await websocket.send_text(json.dumps(data, default=str))


async def send_error(websocket: WebSocket, message: str) -> None:
    """Send a consistent error message to the frontend."""
    await send_message(websocket, {
        "type": "error",
        "data": message,
    })


# --------------------------------------------------
# Health Check
# --------------------------------------------------

@app.get("/health")
async def health_check() -> dict[str, str]:
    return {"status": "ok"}


# --------------------------------------------------
# WebSocket Endpoint
# --------------------------------------------------

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket) -> None:
    await websocket.accept()
    logger.info("Client connected")

    try:
        # Keep one browser session alive for this WebSocket connection.
        async with launch_browser() as (browser, page):
            logger.info("Opening Google homepage")

            await page.goto(
                BROWSER_START_URL,
                wait_until="domcontentloaded",
                timeout=30000,
            )

            await send_message(websocket, {"type": "ready"})

            # Send initial screenshot. A screenshot failure should not
            # prevent the user from sending a task.
            try:
                screenshot = await take_screenshot(page)
                if screenshot:
                    await send_message(websocket, {
                        "type": "screenshot",
                        "data": screenshot,
                    })
                    logger.info("Browser ready — initial screenshot sent")
                else:
                    logger.warning("Initial screenshot unavailable")
                    await send_error(websocket, "Initial screenshot unavailable.")
            except Exception as exc:
                logger.exception("Initial screenshot failed")
                await send_error(websocket, f"Initial screenshot failed: {exc}")

            # Receive tasks until the frontend disconnects.
            while True:
                raw_message = await websocket.receive_text()

                try:
                    message = json.loads(raw_message)
                except json.JSONDecodeError:
                    await send_error(websocket, "Invalid JSON message received.")
                    continue

                if not isinstance(message, dict):
                    await send_error(websocket, "Message must be a JSON object.")
                    continue

                message_type = message.get("type")
                logger.info("Received message type: %s", message_type)

                # This stop command is handled when the server is waiting
                # for a new message. It does not interrupt an active task loop.
                if message_type == "stop":
                    await send_message(websocket, {"type": "done"})
                    continue

                if message_type != "task":
                    logger.warning("Ignoring unknown message type: %s", message_type)
                    continue

                instruction = message.get("instruction", "")
                if not isinstance(instruction, str):
                    await send_error(websocket, "Task instruction must be text.")
                    continue

                instruction = instruction.strip()
                if not instruction:
                    await send_error(websocket, "Task instruction cannot be empty.")
                    continue

                logger.info("Task received: %r", instruction)

                # Per-task state. MAX_STEPS is a module-level constant;
                # do not assign to it inside this function.
                action_history: list[dict[str, Any]] = []
                consecutive_errors = 0
                task_finished = False

                # --------------------------------------------------
                # Agent Loop
                # --------------------------------------------------

                for step_num in range(1, MAX_STEPS + 1):
                    logger.info("[LOOP] Step %s/%s", step_num, MAX_STEPS)

                    # Browser health checks.
                    if not browser.is_connected():
                        logger.error("Browser disconnected")
                        await send_error(websocket, "Browser disconnected.")
                        task_finished = True
                        break

                    if page.is_closed():
                        logger.error("Browser page was closed")
                        await send_error(websocket, "Browser page was closed.")
                        task_finished = True
                        break

                    # Observe current page state.
                    try:
                        dom = await get_dom_snapshot(page)
                        current_url = page.url
                        page_title = await page.title()

                        logger.info("[OBSERVE] URL: %s", current_url)
                        logger.info("[OBSERVE] Title: %s", page_title)
                        logger.info("[OBSERVE] DOM length: %s", len(dom))
                    except Exception as exc:
                        logger.exception("DOM extraction failed")
                        await send_error(websocket, f"DOM extraction failed: {exc}")
                        task_finished = True
                        break

                    # Ask the planner for the next browser actions.
                    try:
                        actions = await get_next_actions(
                            instruction,
                            current_url,
                            page_title,
                            dom,
                            action_history,
                        )
                    except Exception as exc:
                        logger.exception("Planner failed")
                        await send_error(websocket, f"Planner failed: {exc}")
                        task_finished = True
                        break

                    if not isinstance(actions, list):
                        logger.error("Planner returned a non-list response")
                        await send_error(
                            websocket,
                            "Planner returned an invalid response; expected a list of actions.",
                        )
                        task_finished = True
                        break

                    # Avoid errors when planner returns non-dictionary items.
                    action_names = [
                        item.get("action", "unknown")
                        for item in actions
                        if isinstance(item, dict)
                    ]
                    logger.info("[PLANNER] %s action(s): %s", len(actions), action_names)

                    # The planner uses an empty action list to signal completion.
                    if not actions:
                        logger.info("Planner reported task complete")
                        await send_message(websocket, {"type": "done"})
                        task_finished = True
                        break

                    # Execute each action returned by the planner.
                    for action in actions:
                        if not isinstance(action, dict):
                            logger.warning("Skipping invalid action: %r", action)
                            action_history.append({
                                "invalid_action": repr(action),
                                "error": "Action must be a JSON object.",
                            })
                            continue

                        if page.is_closed():
                            logger.error("Page closed before action execution")
                            await send_error(websocket, "Browser page was closed before the action.")
                            task_finished = True
                            break

                        logger.info("[EXEC] %s", action)

                        try:
                            execution_error = await execute_action(page, action)
                        except Exception as exc:
                            logger.exception("Unexpected action execution error")
                            execution_error = str(exc)

                        if execution_error:
                            logger.warning("[EXEC] Action failed: %s", execution_error)
                            await send_error(websocket, str(execution_error))

                            action_history.append({
                                **action,
                                "error": str(execution_error),
                            })
                            consecutive_errors += 1

                            if consecutive_errors >= MAX_CONSECUTIVE_ERRORS:
                                logger.warning("Maximum consecutive errors reached")
                                await send_error(
                                    websocket,
                                    "Several actions failed. The page will be re-inspected before continuing.",
                                )
                                consecutive_errors = 0
                                # Stop this batch; next agent iteration gets
                                # a fresh DOM snapshot and can recover.
                                break

                        else:
                            consecutive_errors = 0
                            action_history.append(action)

                            # Screenshot is optional; do not fail the task if
                            # screenshot capture itself fails.
                            try:
                                screenshot = await take_screenshot(page)
                            except Exception as exc:
                                logger.exception("Screenshot capture failed")
                                screenshot = None
                                logger.warning("Continuing without screenshot: %s", exc)

                            await send_message(websocket, {
                                "type": "step",
                                "action": action,
                                "screenshot": screenshot,
                            })

                    if task_finished:
                        break

                else:
                    # A for-loop else executes only when all MAX_STEPS
                    # iterations finish without a break. Do not emit 'done':
                    # the task has NOT been confirmed complete.
                    logger.warning("[LOOP] Maximum steps reached")
                    await send_error(
                        websocket,
                        f"Stopped after {MAX_STEPS} steps. The task was not confirmed complete.",
                    )

                # If task_finished is False after the loop's normal exhaustion,
                # the for-else above already sent the incomplete-task error.
                # The outer while loop now waits for the next user task.

    except WebSocketDisconnect:
        logger.info("Client disconnected")

    except Exception as exc:
        logger.exception("Unexpected WebSocket application error")
        try:
            await send_error(websocket, str(exc))
        except Exception:
            logger.warning("Could not send error to frontend")

    finally:
        logger.info("WebSocket session ended")


# --------------------------------------------------
# Start Server
# --------------------------------------------------

if __name__ == "__main__":
    import uvicorn

    config = uvicorn.Config(
        app,
        host="0.0.0.0",
        port=8000,
        log_level="info",
    )
    server = uvicorn.Server(config)

    # Use the Windows-compatible Proactor event loop on Windows.
    loop_factory = asyncio.ProactorEventLoop if sys.platform == "win32" else None

    asyncio.run(
        server.serve(),
        loop_factory=loop_factory,
    )
