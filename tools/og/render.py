"""render.py: tools/og/og.html -> site/assets/og.jpg (1200x630, JPEG q85)."""
import io, pathlib
from PIL import Image
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE.parent.parent / "site/assets/og.jpg"
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 1200, "height": 630})
    pg.goto((HERE / "og.html").as_uri())
    pg.evaluate("document.fonts.ready"); pg.wait_for_timeout(300)
    png = pg.screenshot(type="png")
    b.close()
Image.open(io.BytesIO(png)).convert("RGB").save(OUT, "JPEG", quality=85, optimize=True, progressive=True)
print(OUT, OUT.stat().st_size, "bytes")
