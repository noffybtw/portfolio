"""check_pairs.py <built folder | base url> [--pages /,/cs/ | --all = every page of the folder] [--widths 390,1440] [--list N] [--sheet out.jpg]: letters that are glued together. --sheet draws the faults (first letter red, second blue).

His photo of 28.12.2026: a-v, t-y and y-k of his name at the foot had run into each other, and the layout audit had passed it (it counts blobs of ink, three glued pairs
of fifteen letters stay under its limit). Here every two neighbours of every word set 28 px or larger are drawn again in the page's own styles, each alone in its place,
and the shortest way between the two inks is measured. His name must keep 0.028 em (the font is made for 0.034); all other text must not touch (0.008 em).
--selftest: the same pages with the name set 0.04 em tighter must fail."""
import argparse, functools, http.server, io, pathlib, sys, threading
import cv2, numpy as np
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

BIG, NAME_EM, TEXT_EM, DPR = 28, .028, .008, 3          # 3 = the screen of his phone; glyph places are not rounded to whole pixels (see the launch)
PAGES = ["/", "/cs/", "/projects/", "/how-i-work/", "/experience/", "/cs/experience/"]

COLLECT = """([big]) => {
  const out = new Map(), walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n; while ((n = walk.nextNode())) {
    const e = n.parentElement; if (!e || e.closest('script, style, noscript, template, svg, [hidden]')) continue;
    const c = getComputedStyle(e), size = parseFloat(c.fontSize); if (size < big) continue;
    let text = n.textContent; if (c.textTransform === 'uppercase') text = text.toUpperCase();
    const style = { fontFamily: c.fontFamily, fontSize: c.fontSize, fontWeight: c.fontWeight, fontStyle: c.fontStyle, fontStretch: c.fontStretch, letterSpacing: c.letterSpacing,
      fontKerning: c.fontKerning, fontFeatureSettings: c.fontFeatureSettings, fontVariationSettings: c.fontVariationSettings, fontVariantNumeric: c.fontVariantNumeric, fontOpticalSizing: c.fontOpticalSizing };
    const name = !!e.closest('.ft-name');
    for (const word of text.split(/\\s+/)) { const g = [...word]; for (let i = 0; i + 1 < g.length; i++) {
      const key = JSON.stringify([g[i], g[i + 1], style]); if (!out.has(key)) out.set(key, { a: g[i], b: g[i + 1], style, name, word: word.slice(0, 24), size }); } }
  }
  return [...out.values()];
}"""

DRAW = """([pairs, w, h]) => {
  document.documentElement.style.cssText = 'background:#000'; document.body.style.cssText = 'margin:0;padding:0;background:#000;min-width:0;display:block';
  const box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#000;display:flex;flex-wrap:wrap;align-content:flex-start';
  const wide = [];
  pairs.forEach(p => { for (const side of [0, 1]) {
    const cell = document.createElement('div'); cell.style.cssText = `position:relative;overflow:hidden;width:${w}px;height:${h}px;flex:none`;
    const line = document.createElement('div'); Object.assign(line.style, p.style, { position: 'absolute', left: Math.round(w * .2) + 'px', top: '0', lineHeight: h + 'px', whiteSpace: 'pre', textTransform: 'none', margin: '0', textShadow: 'none', textRendering: 'geometricPrecision' });
    [p.a, p.b].forEach((ch, i) => { const s = document.createElement('span'); s.textContent = ch; const col = i === side ? '#fff' : 'transparent'; s.style.cssText = `color:${col};-webkit-text-fill-color:${col};-webkit-text-stroke:0;background:none`; line.appendChild(s); });
    cell.appendChild(line); box.appendChild(cell);
  } });
  document.body.replaceChildren(box);
}"""


def serve(folder):
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=folder))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{srv.server_address[1]}"


def gap(a, b):
    """shortest way between two inks in device pixels; 0 = they touch or lie on each other"""
    if not a.any() or not b.any():
        return None
    d = cv2.distanceTransform((~a).astype(np.uint8), cv2.DIST_L2, 5)
    return max(0.0, float(d[b].min()) - 1)


def measure(page, pairs):
    found = []
    pairs = sorted(pairs, key=lambda p: p["size"])
    i = 0
    while i < len(pairs):
        size = pairs[i]["size"]                                   # one batch: pairs of nearly the same size, cells as large as the largest of them needs
        batch = [p for p in pairs[i:i + 400] if p["size"] <= size * 1.3]
        big = max(p["size"] for p in batch)
        w, h = int(big * 3.4), int(big * 1.7)
        view = page.viewport_size
        per = max(1, (view["width"] // w) * (view["height"] // h) // 2)
        batch = batch[:per]
        page.evaluate(DRAW, [batch, w, h])
        page.wait_for_timeout(60)
        img = np.asarray(Image.open(io.BytesIO(page.screenshot())).convert("L")) > 127
        cols = view["width"] // w
        for k, p in enumerate(batch):
            masks = []
            for side in (0, 1):
                n = 2 * k + side
                x, y = (n % cols) * w * DPR, (n // cols) * h * DPR
                masks.append(img[y:y + h * DPR, x:x + w * DPR])
            g = gap(*masks)
            if g is not None:
                found.append({**p, "px": g / DPR, "em": g / DPR / p["size"], "ink": masks})
        i += len(batch)
    return found


def sheet(bad, path):
    tiles = []
    for f in bad[:48]:
        a, b = f["ink"]
        rgb = np.zeros((*a.shape, 3), np.uint8)
        rgb[a] = (255, 70, 70)
        rgb[b] = (70, 130, 255)
        rgb[a & b] = (255, 255, 255)
        ys, xs = np.nonzero(a | b)
        crop = Image.fromarray(rgb[max(0, ys.min() - 4):ys.max() + 5, max(0, xs.min() - 4):xs.max() + 5])
        k = min(300 / crop.width, 130 / crop.height, 4)
        tile = Image.new("RGB", (330, 170), (30, 30, 30))
        tile.paste(crop.resize((max(1, int(crop.width * k)), max(1, int(crop.height * k))), Image.NEAREST), (15, 8))
        ImageDraw.Draw(tile).text((8, 150), f"{f['width']} {f['word'][:18]} {f['size']:.0f}px {f['em']:.3f}em".encode("ascii", "replace").decode(), fill=(220, 220, 220))
        tiles.append(tile)
    if tiles:
        out = Image.new("RGB", (990, 170 * ((len(tiles) + 2) // 3)), (0, 0, 0))
        for i, t in enumerate(tiles):
            out.paste(t, ((i % 3) * 330, (i // 3) * 170))
        out.thumbnail((1000, 1000))
        out.save(path, quality=90)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("site")
    ap.add_argument("--pages", default=",".join(PAGES))
    ap.add_argument("--widths", default="390,1440")
    ap.add_argument("--list", type=int, default=6)
    ap.add_argument("--selftest", action="store_true")
    ap.add_argument("--sheet")
    ap.add_argument("--all", action="store_true")
    a = ap.parse_args()
    base = a.site.rstrip("/") if a.site.startswith("http") else serve(a.site)
    if a.all:          # the extension page is a project of its own with its own checks
        found = sorted("/" + str(f.parent.relative_to(a.site)).strip(".") + "/" for f in pathlib.Path(a.site).rglob("index.html"))
        a.pages = ",".join(p.replace("//", "/") for p in found if not p.startswith("/subtitle-translator"))
    print(f"pages: {len(a.pages.split(','))}")
    bad, total, names = [], 0, 0
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--font-render-hinting=none"])
        for width in (int(x) for x in a.widths.split(",")):
            seen = set()
            closest = []
            for path in a.pages.split(","):
                ctx = browser.new_context(viewport={"width": width, "height": 800}, device_scale_factor=DPR, reduced_motion="reduce")
                page = ctx.new_page()
                page.goto(base + path, wait_until="load")
                page.evaluate("document.fonts.ready.then(() => 1)")
                page.wait_for_timeout(500)
                if a.selftest:
                    page.add_style_tag(content=".ft-name p, .ft-name span { letter-spacing: -.09em !important; }")
                pairs = []
                for p in page.evaluate(COLLECT, [BIG]):
                    key = (p["a"], p["b"], tuple(sorted(p["style"].items())))
                    if key not in seen:
                        seen.add(key)
                        pairs.append(p)
                if not pairs:
                    ctx.close()
                    continue
                page.set_viewport_size({"width": 1280, "height": 900})          # the styles are taken at the width under test (computed, in px), the drawing has more room
                for f in measure(page, pairs):
                    f["page"] = path
                    total += 1
                    names += f["name"]
                    closest.append(f)
                    if f["em"] < (NAME_EM if f["name"] else TEXT_EM):
                        bad.append({**f, "width": width})
                ctx.close()
            closest.sort(key=lambda f: f["em"])
            for f in closest[:a.list]:
                print(f"  {width}: {f['a']}{f['b']} in «{f['word']}» {f['size']:.0f} px: {f['px']:.1f} px = {f['em']:.3f} em{' (name)' if f['name'] else ''} {f['page']}")
            named = [f for f in closest if f["name"]]
            if named:
                m = min(named, key=lambda f: f["em"])
                print(f"  {width}: the name, {len(named)} pairs, closest {m['a']}{m['b']} {m['px']:.1f} px = {m['em']:.3f} em at {m['size']:.0f} px")
        browser.close()
    if a.sheet:
        sheet(bad, a.sheet)
    for f in bad:
        print(f"FAIL {f['width']} {f['page']} {f['a']}{f['b']} in «{f['word']}» {f['size']:.0f} px: {f['px']:.1f} px = {f['em']:.3f} em{' (name)' if f['name'] else ''}")
    if not total or not names:
        print(f"PROBLEMS nothing was checked: {total} pairs, {names} of the name")
        return 1
    if a.selftest:
        caught = [f for f in bad if f["name"]]
        print(f"SELFTEST {'OK' if caught else 'BAD'}: the tightened name gave {len(caught)} faults")
        return 0 if caught else 1
    print(f"PAIRS {'OK' if not bad else 'PROBLEMS'} {total - len(bad)} of {total} pairs apart ({names} of the name)")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
