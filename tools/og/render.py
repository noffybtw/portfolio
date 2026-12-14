"""render.py: renders tools/og/og.html to site/assets/og.jpg (1200x630, JPEG q85)."""
import io, pathlib
from PIL import Image
from playwright.sync_api import sync_playwright

here = pathlib.Path(__file__).resolve().parent
out = here.parents[1] / "site/assets/og.jpg"
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 1200, "height": 630})
    pg.goto((here / "og.html").as_uri())
    pg.wait_for_function("window.ogReady === true")
    pg.evaluate("document.fonts.ready")
    pg.wait_for_timeout(400)
    png = pg.screenshot(clip={"x": 0, "y": 0, "width": 1200, "height": 630})
    b.close()
Image.open(io.BytesIO(png)).convert("RGB").save(out, "JPEG", quality=85, optimize=True, progressive=True)
print(out, out.stat().st_size, "bytes")
