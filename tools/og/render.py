#!/usr/bin/env python3
"""render.py: tools/og/og.html -> site/assets/og-en.jpg, og-cs.jpg (1200x630, JPEG 85) with python Playwright."""
import io, json
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parents[2]
C = json.loads((ROOT / "content/content.json").read_text())
tpl = (ROOT / "tools/og/og.html").read_text()
nick = next(p for p in C["projects"] if p["slug"] == "nick")
with sync_playwright() as pw:
    br = pw.chromium.launch(); pg = br.new_page(viewport={"width": 1200, "height": 630})
    for lang in ["en", "cs"]:
        I = C["identity"]
        html = (tpl.replace("{{role}}", I["role"][lang]).replace("{{focus}}", I["focus"][lang])
                .replace("{{first}}", I["first"][lang]).replace("{{last}}", I["last"][lang])
                .replace("{{label}}", nick["results"][0]["label"][lang]))
        tmp = ROOT / "tools/og" / f"_og-{lang}.html"; tmp.write_text(html)
        pg.goto(tmp.as_uri()); pg.wait_for_timeout(400)
        png = pg.screenshot(type="png")
        out = ROOT / f"site/assets/og-{lang}.jpg"
        Image.open(io.BytesIO(png)).convert("RGB").save(out, "JPEG", quality=85, optimize=True, progressive=True)
        tmp.unlink(); print(out, out.stat().st_size)
    br.close()
