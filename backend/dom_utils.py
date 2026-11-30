import asyncio
import logging
import re
from bs4 import BeautifulSoup, Tag
from playwright.async_api import Page, Error as PlaywrightError

logger = logging.getLogger(__name__)

# Tags that carry little or no useful information for an LLM planner.
STRIP_TAGS = {
    "script", "style", "svg", "noscript", "iframe",
    "head", "meta", "link", "path", "symbol", "defs",
}

KEEP_ATTRS = {
    "id", "class", "name", "type", "placeholder", "value",
    "href", "aria-label", "role", "title", "alt", "for",
    "data-testid", "data-id", "data-component-type", "data-asin",
    "data-cel-widget", "aria-labelledby", "aria-describedby",
    "aria-expanded", "aria-controls", "autocomplete",
}

MAX_CHARS = 12_000
DOM_RETRIES = 4
RETRY_DELAY_SECONDS = 0.6


async def get_dom_snapshot(page: Page) -> str:
    """Return a simplified HTML snapshot, retrying if navigation replaces the DOM."""
    last_error = None

    for attempt in range(1, DOM_RETRIES + 1):
        if page.is_closed():
            raise RuntimeError("Cannot capture DOM: browser page is already closed")

        try:
            # Wait for the document to exist. Do not wait for networkidle: large
            # shopping sites often keep network requests running continuously.
            try:
                await page.wait_for_load_state("domcontentloaded", timeout=8000)
            except PlaywrightError:
                # A timeout can happen on busy pages; the body read below is
                # still attempted and will be retried if navigation is ongoing.
                pass

            # A short settling delay reduces races with client-side redirects.
            await page.wait_for_timeout(250)

            # Use one browser-side operation to read the body. This avoids the
            # extra locator resolution performed by locator.inner_html().
            raw_html = await page.evaluate(
                "() => document.body ? document.body.innerHTML : ''"
            )

            if not raw_html:
                raise RuntimeError("The page body is not available yet")

            soup = BeautifulSoup(raw_html, "lxml")
            _strip_noise(soup)
            _remove_hidden(soup)
            _prune_attrs(soup)

            snapshot = _collapse_whitespace(soup.prettify())[:MAX_CHARS]
            logger.info(
                "DOM snapshot captured successfully (%s chars, attempt %s)",
                len(snapshot), attempt,
            )
            return snapshot

        except (PlaywrightError, RuntimeError) as exc:
            last_error = exc
            logger.warning(
                "DOM snapshot attempt %s/%s failed: %s",
                attempt, DOM_RETRIES, exc,
            )
            if attempt < DOM_RETRIES:
                await asyncio.sleep(RETRY_DELAY_SECONDS * attempt)

    raise RuntimeError(
        f"Could not capture DOM after {DOM_RETRIES} attempts: {last_error}"
    ) from last_error


def _strip_noise(soup: BeautifulSoup) -> None:
    """Remove tags that are not useful for page understanding."""
    for tag_name in STRIP_TAGS:
        for element in soup.find_all(tag_name):
            element.decompose()


def _prune_attrs(soup: BeautifulSoup) -> None:
    """Keep useful selector and accessibility attributes only."""
    for element in soup.find_all(True):
        if not isinstance(element, Tag):
            continue
        for attr in list(element.attrs):
            if attr not in KEEP_ATTRS:
                del element.attrs[attr]


def _remove_hidden(soup: BeautifulSoup) -> None:
    """Remove elements explicitly hidden with inline CSS."""
    for element in list(soup.find_all(True)):
        if not isinstance(element, Tag):
            continue
        style = str((element.attrs or {}).get("style", ""))
        normalized_style = style.replace(" ", "").lower()
        if "display:none" in normalized_style or "visibility:hidden" in normalized_style:
            element.decompose()


def _collapse_whitespace(text: str) -> str:
    """Collapse excessive whitespace while preserving readable HTML."""
    text = re.sub(r"\n{3,}", "\n\n", text)
    text = re.sub(r"[ \t]{2,}", " ", text)
    return text.strip()
