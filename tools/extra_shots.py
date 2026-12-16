"""extra_shots.py <base-url> <out-prefix>: hero at 1 s and 4 s (1440 + 390), the work index with a hover preview,
and /work/nick/ scrolled to the flow diagram mid-animation. Writes <=1000 px JPEGs."""
import io, sys
from PIL import Image
from playwright.sync_api import sync_playwright
base, pre = sys.argv[1].rstrip("/"), sys.argv[2]
def save(png, path):
    im = Image.open(io.BytesIO(png)).convert("RGB"); im.thumbnail((1000, 1000)); im.save(path, quality=80); print(path)
with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h in ((1440, 900), (390, 844)):
        m = w < 700
        ctx = b.new_context(viewport={"width": w, "height": h}, is_mobile=m, has_touch=m)
        pg = ctx.new_page(); pg.goto(base + "/", wait_until="commit")
        pg.wait_for_timeout(1000); save(pg.screenshot(), f"{pre}-hero-{w}-1s.jpg")
        pg.wait_for_timeout(3000); save(pg.screenshot(), f"{pre}-hero-{w}-4s.jpg")
        ctx.close()
    ctx = b.new_context(viewport={"width": 1440, "height": 900}); pg = ctx.new_page()
    pg.goto(base + "/", wait_until="networkidle")
    row = pg.locator(".row-a").nth(1); row.scroll_into_view_if_needed(); pg.wait_for_timeout(400)
    bb = row.bounding_box(); pg.mouse.move(bb["x"] + 300, bb["y"] + bb["height"] / 2); pg.wait_for_timeout(200)
    pg.mouse.move(bb["x"] + 420, bb["y"] + bb["height"] / 2 + 4, steps=8); pg.wait_for_timeout(900)
    save(pg.screenshot(), f"{pre}-hover-st.jpg")
    row = pg.locator(".row-a").nth(5); row.scroll_into_view_if_needed(); pg.wait_for_timeout(300)
    bb = row.bounding_box(); pg.mouse.move(bb["x"] + 500, bb["y"] + bb["height"] / 2, steps=6); pg.wait_for_timeout(700)
    save(pg.screenshot(), f"{pre}-hover-tile.jpg")
    pg.goto(base + "/work/nick/", wait_until="networkidle")
    pg.evaluate("document.querySelector('[data-flow]').scrollIntoView({block:'center'})"); pg.wait_for_timeout(1100)
    save(pg.screenshot(), f"{pre}-flow-mid.jpg")
    pg.wait_for_timeout(2500); save(pg.screenshot(), f"{pre}-flow-done.jpg")
    b.close()
