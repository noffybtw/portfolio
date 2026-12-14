"""render.py: tools/og/og.html -> site/assets/og.jpg (1200x630, JPEG q85). Uses the site's own fonts and node script."""
import io, pathlib
from PIL import Image
from playwright.sync_api import sync_playwright

here = pathlib.Path(__file__).resolve().parent
out = here.parent.parent / "site" / "assets" / "og.jpg"
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 1200, "height": 630}, device_scale_factor=1)
    pg.goto((here / "og.html").as_uri())
    pg.wait_for_timeout(800)
    png = pg.screenshot(type="png")
    b.close()
Image.open(io.BytesIO(png)).convert("RGB").save(out, "JPEG", quality=85, optimize=True, progressive=True)
print(out, Image.open(out).size, out.stat().st_size, "bytes")
