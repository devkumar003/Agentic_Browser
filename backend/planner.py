import json
import re
import logging
import os
from pathlib import Path

import google.generativeai as genai
from groq import AsyncGroq
from dotenv import load_dotenv
from datetime import datetime,timezone

load_dotenv()
logger = logging.getLogger(__name__)

 
# ── System prompt ──────────────────────────────────────────────────────────────

SYSTEM_PROMPT = """
You are BrowserPilot, a careful browser automation agent.

Your job is to complete the user's browser task using the
CURRENT_URL, PAGE_TITLE, DOM_SNAPSHOT and ACTION_HISTORY.

OUTPUT RULES:
- Return ONLY a valid JSON array.
- Every action must be a JSON object.
- Return [] only when the task is genuinely complete.
- Never claim a task is complete if an action failed.
- Never invent selectors, URLs, buttons, or page content.
- Use only information visible in the current DOM snapshot.
- If you cannot identify an element, inspect the DOM again
  instead of guessing.

AVAILABLE ACTIONS:

Navigate:
{"action":"navigate","url":"https://example.com"}

Click:
{"action":"click","selector":"button"}

Type:
{"action":"type","selector":"input[name='q']","text":"example","clear_first":true}

Press:
{"action":"press","key":"Enter"}

Scroll:
{"action":"scroll","direction":"down","px":500}

Wait:
{"action":"wait","ms":1500}

Screenshot:
{"action":"screenshot","label":"Current page"}

Extract:
{"action":"extract","selector":"h1","description":"Page heading"}

Extract bus cards:
{"action":"extract_bus_cards"}

SELECTOR RULES:

1. Prefer unique IDs.
2. Prefer data-testid or other stable data attributes.
3. Prefer accessible roles and labels when available.
4. Use exact text only when it identifies one visible element.
5. Use CSS classes only when the DOM confirms they identify
   the intended element.
6. Never assume that a button exists just because its text
   sounds familiar.
7. Never blindly select the first element when multiple
   elements match.
8. Do not use selectors that are absent from the DOM snapshot.

BROWSER WORKFLOW:

1. Inspect the current URL, title and visible DOM.
2. Identify the next required action from the actual page.
3. If the page is still loading, use wait.
4. Perform one or two logical actions.
5. After navigation or a major click, wait and inspect again.
6. Use the latest DOM snapshot for every new selector.
7. Extract the requested information before finishing.

GOIBIBO BUS BOOKING GUIDANCE:

For a bus-search task:

1. Find the actual visible source-city input.
2. Enter the source city.
3. Inspect the updated DOM.
4. Select the correct source-city suggestion if one appears.
5. Find the actual destination-city input.
6. Enter the destination city.
7. Inspect and select the correct destination suggestion.
8. Find the date control and choose the requested date.
9. Inspect the page before clicking the search control.
10. Wait for the search results to load.
11. Inspect the results before selecting a bus.

For seat selection:

1. Do not assume the button is named "Select Seats".
2. Inspect the current DOM for visible buttons and their text.
3. Identify the button belonging to the intended bus card.
4. Click only when the selector uniquely identifies that control.
5. Wait for the seat layout to appear.
6. Inspect the updated DOM for available seats.
7. Never guess a seat number or assume a seat is available.

For passenger details and payment:

- Never invent passenger information.
- Never submit payment or place an order without explicit
  user confirmation.
- Stop before the final payment action and ask the user.

ERROR RECOVERY:

If ACTION_HISTORY contains a failed action:

1. Do not repeat the exact same failed selector.
2. Read the latest error.
3. Inspect the current DOM snapshot.
4. Find a different selector supported by the DOM.
5. If the page changed, use the new page state.
6. If no reliable target exists, explain what is missing
   instead of repeatedly clicking.

TASK COMPLETION:

Return [] only when the requested task is complete and
the requested result has been obtained.

If the task is blocked, do not return [] as though it
succeeded. Explain the blocker through the next action
or report that the task cannot safely continue.
"""


api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    raise RuntimeError("GEMINI_API_KEY not set in .env")

genai.configure(api_key=api_key)
model = genai.GenerativeModel(
        model_name="gemini-3.5-flash-lite",
        system_instruction=SYSTEM_PROMPT,
    )
groq_client = AsyncGroq(api_key=os.getenv("GROQ_API_KEY",""))
LLM_PROVIDER = os.getenv("LLM_PROVIDER", "auto")
_gemini_quota_exceeded: bool = False
LLM_LOG_PATH = Path(__file__).parent / "llm_calls.jsonl"


def _build_user_message(instruction:str,url:str,title:str,dom:str,history:list[dict]) -> str:
    """Assemble the per-turn user message from current page state."""
    history_text = json.dumps(history, indent=2) if history else "[]"
    return f"""INSTRUCTION: {instruction}
                CURRENT_URL: {url}
                PAGE_TITLE: {title}
                ACTION_HISTORY: {history_text}
                DOM_SNAPSHOT: {dom}"""

def _parse_actions(raw: str) -> list[dict]:
    """Extract JSON array from Gemini response, stripping markdown fences if present."""
    raw = re.sub(r"^```(?:json)?\s*", "", raw.strip())
    raw = re.sub(r"\s*```$", "", raw.strip())

    # Try parsing as a normal JSON value first
    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError:
        # Fall back: try newline-delimited JSON (one object per line)
        lines = [l.strip() for l in raw.splitlines() if l.strip()]
        parsed = [json.loads(l) for l in lines]

      # ✅ ADD THIS — flatten if Gemini wrapped actions in an extra list
    if isinstance(parsed, list) and len(parsed) == 1 and isinstance(parsed[0], list):
        parsed = parsed[0]
        
    if isinstance(parsed, dict):
        logger.warning(f"Gemini returned bare dict, wrapping in list")
        return [parsed]

    if not isinstance(parsed, list):
        raise ValueError(f"Expected a JSON array, got: {type(parsed)}")

    return parsed


def _log_llm_call(
    *,
    provider: str,
    prompt: str,
    raw_response: str,
    parsed_actions: list[dict],
    error: str | None = None,
) -> None:
    """Append one LLM call record to llm_calls.jsonl."""
    record = {
        "ts": datetime.now(timezone.utc).isoformat(),
        "provider": provider,
        "prompt_chars": len(prompt),
        "prompt": prompt,           # full prompt — so you can see exactly what the model received
        "raw_response": raw_response,
        "parsed_actions": parsed_actions,
        "error": error,
    }
    with LLM_LOG_PATH.open("a", encoding="utf-8") as f:
        f.write(json.dumps(record) + "\n")


async def _call_gemini(user_message: str) -> str:
    """Call Gemini 2.5 Flash Lite and return raw text response."""
    model = genai.GenerativeModel(
        model_name="gemini-3.5-flash-lite",
        system_instruction=SYSTEM_PROMPT,
    )
    response = await model.generate_content_async(user_message)
    return response.text

async def _call_groq(user_message: str) -> str:
    """Call Llama 3.3 70B via Groq and return raw text response."""
    response = await groq_client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_message},
        ],
        temperature=0,
    )
    return response.choices[0].message.content

async def get_next_actions(
    instruction: str,
    url: str,
    title: str,
    dom: str,
    history: list[dict],
) -> list[dict]:
    """Call the LLM and return the next list of actions to execute.

    Provider logic:
      gemini → Gemini only
      groq   → Groq only
      auto   → Gemini until first quota error, then Groq for the rest of the session
    """
    global _gemini_quota_exceeded

    user_message = _build_user_message(instruction, url, title, dom, history)
    raw_text = ""
    provider_used = ""
    error_str: str | None = None

    try:
        if LLM_PROVIDER == "groq" or (LLM_PROVIDER == "auto" and _gemini_quota_exceeded):
            provider_used = "groq"
            raw_text = await _call_groq(user_message)

        elif LLM_PROVIDER == "gemini":
            provider_used = "gemini"
            raw_text = await _call_gemini(user_message)

        else:  # auto, Gemini not yet exhausted
            provider_used = "gemini"
            try:
                raw_text = await _call_gemini(user_message)
            except Exception as e:
                err = str(e).lower()
                if "quota" in err or "429" in err or "resource" in err:
                    _gemini_quota_exceeded = True
                    logger.warning("[PLANNER] Gemini quota hit — switching to Groq for this session")
                    provider_used = "groq"
                    raw_text = await _call_groq(user_message)
                else:
                    raise

        logger.info(f"[PLANNER] {provider_used} responded — {len(raw_text)} chars")
        actions = _parse_actions(raw_text)
        logger.info(f"[PLANNER] Parsed {len(actions)} action(s)")
        _log_llm_call(
            provider=provider_used,
            prompt=user_message,
            raw_response=raw_text,
            parsed_actions=actions,
        )
        return actions

    except Exception as e:
        error_str = f"{type(e).__name__}: {e}"
        logger.error(f"[PLANNER] Failed ({provider_used}): {error_str}")
        _log_llm_call(
            provider=provider_used,
            prompt=user_message,
            raw_response=raw_text,
            parsed_actions=[],
            error=error_str,
        )
        raise    
    
if __name__ == "__main__":
    import asyncio
    import sys

   
    async def _test() -> None:
        actions = await get_next_actions(
            instruction="Search for 'Python async tutorial' on Google",
            url="https://www.google.com",
            title="Google",
            dom='<body><form role="search"><textarea id="APjFqb" name="q" aria-label="Search"></textarea><input name="btnK" type="submit" aria-label="Google Search"></input></form></body>',
            history=[],
        )
        print("Actions returned:")
        for a in actions:
            print(" ", a)

    asyncio.run(_test())