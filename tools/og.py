#!/usr/bin/env python3
"""og.py <base-url> [out-folder]: the two share pictures (1200x630, English and Czech) from the finished hero.
   Serve a build first, for example: python3 tools/build.py --out /tmp/site && python3 -m http.server 8741 -d /tmp/site
   Name, role and status come from content/site.json. A picture over 120 KB is an error."""
import io, json, pathlib, sys
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
LIMIT = 120 * 1024
CSS = """
  .site-header, .hero-lead, .hero-actions, .hero-bottom, .meet, .agents, .skip, .pv, .read { display: none !important; }
  .hero { height: 715px !important; min-height: 0 !important; margin-top: 0 !important; }
  .shot[data-set="n"] { --pw: 1698px !important; left: -327px !important; top: -135px !important; }
  .hero-copy { position: absolute !important; left: 72px !important; top: 214px !important; bottom: auto !important; transform: none !important; width: 620px !important; max-width: none !important; margin: 0 !important; padding: 0 !important; display: block !important; }
  .hero-copy h1 { font-size: 84px !important; line-height: 1.04 !important; margin: 0 !important; }
  .og-role { font-size: 31px; line-height: 1.4; margin: 34px 0 0; color: var(--text); }
  .og-status { font-size: 25px; line-height: 1.4; margin: 14px 0 0; color: var(--body); }
"""
FILL = """([first, last, role, status]) => {
  const copy = document.querySelector('.hero-copy'), h = copy.querySelector('h1');
  h.textContent = first; h.append(document.createElement('br')); const g = document.createElement('span'); g.className = 'g'; g.textContent = last; h.append(g);
  [['og-role', role], ['og-status', status]].forEach(([c, t]) => { const p = document.createElement('p'); p.className = c; t.forEach((x, i) => { if (i) p.append(document.createElement('br')); p.append(x); }); copy.append(p); });
}"""


def main():
    base, out = sys.argv[1].rstrip("/"), pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / "site/assets"
    site = json.loads((ROOT / "content/site.json").read_text(encoding="utf-8"))
    who, hero, bad = site["identity"], site["hero"], 0
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        for lang, path in (("en", "/"), ("cs", "/cs/")):
            page = browser.new_page(viewport={"width": 1200, "height": 715}, device_scale_factor=2, reduced_motion="reduce", color_scheme="dark")      # the night photo, no particles
            page.add_init_script("document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = %s; document.head.append(s); })" % json.dumps(CSS))
            page.goto(base + path + "?theme=dark", wait_until="load")
            first, last = who["name"][lang].split(" ", 1)
            page.evaluate(FILL, [first, last, who["role"][lang].split(" · "), [hero["status"][lang]]])
            page.evaluate("document.fonts.ready.then(() => 1)")
            page.wait_for_function("[...document.querySelectorAll('.shot img')].some(i => i.offsetWidth && i.complete && i.naturalWidth)")
            page.wait_for_timeout(600)
            shot = Image.open(io.BytesIO(page.screenshot(clip={"x": 0, "y": 0, "width": 1200, "height": 630}))).convert("RGB").resize((1200, 630), Image.LANCZOS)
            for quality in range(88, 60, -3):
                buf = io.BytesIO(); shot.save(buf, "JPEG", quality=quality, optimize=True, progressive=True)
                if buf.tell() <= LIMIT: break
            (out / f"og-{lang}.jpg").write_bytes(buf.getvalue())
            bad += buf.tell() > LIMIT
            print(f"og-{lang}.jpg {shot.size[0]}x{shot.size[1]} {buf.tell()} bytes, quality {quality}")
            page.close()
        browser.close()
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
