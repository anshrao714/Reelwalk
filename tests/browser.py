"""Smoke tests and optional README screenshots using Playwright Chromium."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def check(browser, url, width, height, screenshots):
    page = browser.new_page(viewport={"width": width, "height": height})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("requestfailed", lambda req: errors.append(req.url))
    page.on("response", lambda res: errors.append(str(res.status)) if res.status >= 400 else None)
    page.set_default_timeout(9000)
    page.goto(url)
    page.wait_for_function("window.reelwalkCatalogue?.length > 0")
    page.evaluate("document.fonts.ready")

    def capture(name):
        if screenshots and width > 1000:
            path = ROOT / "docs" / "screenshots" / (name + ".jpg")
            path.parent.mkdir(exist_ok=True, parents=True)
            page.wait_for_timeout(450)
            page.screenshot(path=path, quality=88, animations="disabled")

    capture("square")
    page.locator("#search").click()
    page.locator("input").fill("Interstellar")
    page.locator(".movie").first.click()
    assert page.locator("#heading").inner_text() == "Interstellar"
    assert page.locator(".recs .movie").count() == 5
    page.locator('[data-do="save"]').click()
    capture("similar")
    page.locator(".recs .movie").first.click()
    assert page.locator("#heading").inner_text() != "Interstellar"
    page.keyboard.press("Escape")
    page.reload()
    page.locator("#watch").click()
    assert "Interstellar" in page.locator("#results").inner_text()
    page.keyboard.press("Escape")
    page.locator("#map").click()
    page.locator('[data-place="2"]').click()
    page.locator("#heading").wait_for()
    assert page.locator("#heading").inner_text() == "Horror"
    capture("horror")
    page.keyboard.press("Escape")
    page.locator("#profile").click()
    page.locator('[data-part="outfit"][data-choice="1"]').click()
    page.locator('[data-do="apply"]').click()
    assert page.evaluate("JSON.parse(localStorage.getItem('reelwalk.character')).outfit") == 1
    assert not errors, errors
    print("Passed", url, width, height)
    page.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--screenshots", action="store_true")
    parser.add_argument("--executable")
    parser.add_argument("--url")
    args = parser.parse_args()
    handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT / "site"))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        url = args.url or f"http://127.0.0.1:{server.server_port}/"
        browser = pw.chromium.launch(executable_path=args.executable, headless=True)
        for w, h in [(1440, 900), (390, 844)]:
            check(browser, url, w, h, args.screenshots)
        browser.close()
        server.shutdown()
