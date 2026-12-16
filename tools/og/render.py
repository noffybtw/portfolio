"""render.py: renders tools/og/og.html to site/assets/og-en.jpg and og-cs.jpg (1200x630, JPEG q85), text from content.json."""
import io, json, pathlib
from PIL import Image
from playwright.sync_api import sync_playwright

here = pathlib.Path(__file__).resolve().parent
root = here.parents[1]
C = json.loads((root / "content/content.json").read_text())
with sync_playwright() as p:
    b = p.chromium.launch()
    for lang in ("en", "cs"):
        pg = b.new_page(viewport={"width": 1200, "height": 630})
        pg.goto((here / "og.html").as_uri())
        name, role = C["identity"]["name"][lang], C["identity"]["role"][lang]
        num = C["projects"][0]["results"][0]["label"][lang]  # "AI agents in daily use" (value 14)
        pg.evaluate("""([name, role, num, lang]) => {
            document.documentElement.lang = lang;
            document.getElementById('t-name').textContent = name;
            const h = document.getElementById('t-big'); h.textContent = name;
            const s = document.createElement('span'); s.textContent = role; h.appendChild(s);
            document.getElementById('t-num').textContent = num;
        }""", [name, role, num, lang])
        pg.evaluate("document.fonts.ready")
        pg.wait_for_timeout(700)
        png = pg.screenshot(clip={"x": 0, "y": 0, "width": 1200, "height": 630})
        out = root / f"site/assets/og-{lang}.jpg"
        Image.open(io.BytesIO(png)).convert("RGB").save(out, "JPEG", quality=85, optimize=True, progressive=True)
        print(out, out.stat().st_size, "bytes")
        pg.close()
    b.close()
