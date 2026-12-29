"""check_sharp.py <built folder | base url> [--pages /,/cs/ ] [--widths 390,768,1440,1920] [--list N]: pictures that are blurry because they have too few pixels.

Found on /how-i-work/: stamps of 304 px, shown 460 px wide on a screen of scale 2. Here every page is scrolled through, and every
picture that is seen (img, css background, image in an svg, canvas) is measured: its own pixels against the pixels it is shown with. 1 = one for one. At scale 1 and 2 it needs .95, at scale 3 .66
(a phone at 3 does not show more than 2 to the eye). The side that decides counts, so a cut photo is measured as it is cut. Left out: drawn files (svg), the few pixels that stand in
for a photo while it loads (once the photo lies on them), and small tiles of noise that repeat.
Split it by width, one minute a call. It has failed on version 14 at the three places that were blurry."""
import argparse, asyncio, pathlib, sys, time
from playwright.async_api import async_playwright
from check_pairs import serve

SCREENS = {390: (844, 3, .66), 768: (1024, 2, .95), 1440: (900, 2, .95), 1920: (907, 1, .95)}

MEASURE = """async ([dpr]) => {
  const own = new Map(), found = new Map(), wait = ms => new Promise(r => setTimeout(r, ms));
  const real = url => { if (!own.has(url)) own.set(url, new Promise(done => { const i = new Image(); i.onload = () => done([i.naturalWidth, i.naturalHeight]); i.onerror = () => done(null); i.src = url; })); return own.get(url); };
  const drawn = url => /^data:image\\/svg|\\.svg([?#]|$)/i.test(url);
  const zoom = e => { let k = 1; for (; e && e.nodeType === 1; e = e.parentElement) { const c = getComputedStyle(e); if (c.transform !== 'none') { const m = new DOMMatrix(c.transform); k *= Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1; } if (c.scale !== 'none') k *= parseFloat(c.scale) || 1; } return k; };
  const where = e => { const out = []; for (; e && e !== document.body && out.length < 3; e = e.parentElement) { const c = typeof e.className === 'string' ? e.className.trim().split(/\\s+/)[0] : ''; out.unshift(e.tagName.toLowerCase() + (c ? '.' + c : '')); } return out.join(' > '); };
  const note = (e, kind, ratio, shown, has, url) => { const key = kind + (url || ''); let m = found.get(e); if (!m) found.set(e, m = {}); m[key] = { kind, ratio, shown: Math.round(shown), has, where: where(e), url: (url || '').split('/').pop().slice(0, 60) }; };
  const seen = e => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }); };
  const over = e => { const a = e.getBoundingClientRect(); return [e, ...e.querySelectorAll('img')].some(i => { if (i.tagName !== 'IMG' || !i.complete || !i.naturalWidth) return false; const b = i.getBoundingClientRect(); return b.left <= a.left + 2 && b.top <= a.top + 2 && b.right >= a.right - 2 && b.bottom >= a.bottom - 2; }); };
  const back = async (e, pseudo) => {
    const c = getComputedStyle(e, pseudo); if (c.backgroundImage.indexOf('url(') < 0 || (pseudo && c.content === 'none')) return;
    const layers = c.backgroundImage.match(/url\\("[^"]*"\\)|[a-z-]+-gradient\\((?:[^()]|\\((?:[^()]|\\([^()]*\\))*\\))*\\)|none/g) || [], sizes = c.backgroundSize.split(/,\\s*/);
    const W = pseudo ? parseFloat(c.width) : e.clientWidth || e.getBoundingClientRect().width, H = pseudo ? parseFloat(c.height) : e.clientHeight || e.getBoundingClientRect().height; if (!(W > 4 && H > 4)) return;
    for (let i = 0; i < layers.length; i++) {
      const m = /^url\\("(.*)"\\)$/.exec(layers[i]); if (!m || drawn(m[1]) || (m[1].startsWith('data:') && over(e))) continue; const n = await real(m[1]); if (!n) continue;
      const s = sizes[i % sizes.length]; if (/^auto/.test(s) && n[0] <= 256 && c.backgroundRepeat.startsWith('repeat')) continue; let k;
      if (s === 'cover') k = Math.max(W / n[0], H / n[1]); else if (s === 'contain') k = Math.min(W / n[0], H / n[1]);
      else { const p = s.split(' '), px = (v, full) => !v || v === 'auto' ? 0 : v.endsWith('%') ? parseFloat(v) / 100 * full : parseFloat(v), w = px(p[0], W), h = px(p[1], H); k = Math.max(w / n[0], h / n[1]) || 1; }
      k *= zoom(e); note(e, 'css', 1 / (k * dpr), n[0] * k, n[0], m[1]);
    } };
  const look = async () => {
    for (const e of document.querySelectorAll('body *')) {
      if (e.closest('template, noscript')) continue; const t = e.tagName.toLowerCase(); if (['script', 'style', 'path', 'g', 'br'].includes(t)) continue; if (!seen(e)) continue;
      if (t === 'img') { const url = e.currentSrc; if (!url || drawn(url)) continue; const n = await real(url), c = getComputedStyle(e); if (!n) { note(e, 'img', 0, e.offsetWidth, 0, url); continue; }
        const w = e.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight), h = e.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom), a = w / n[0], b = h / n[1];
        const k = (c.objectFit === 'contain' || c.objectFit === 'scale-down' ? Math.min(a, b) : Math.max(a, b)) * zoom(e); note(e, 'img', 1 / (k * dpr), n[0] * k, n[0], url); }
      else if (t === 'canvas') { const k = e.offsetWidth * zoom(e) / e.width; if (e.width > 1) note(e, 'canvas', 1 / (k * dpr), e.offsetWidth * zoom(e), e.width); }
      else if (t === 'image') { const url = e.href.baseVal; if (!url || drawn(url)) continue; const n = await real(url), m = e.getScreenCTM(); if (!n || !m) continue; const z = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)), a = e.width.baseVal.value * z / n[0], b = e.height.baseVal.value * z / n[1], k = /slice|none/.test(e.getAttribute('preserveAspectRatio') || '') ? Math.max(a, b) : Math.min(a, b); note(e, 'svg', 1 / (k * dpr), n[0] * k, n[0], url); }
      if (!e.ownerSVGElement) { await back(e, null); await back(e, '::before'); await back(e, '::after'); }
    } };
  document.documentElement.style.scrollBehavior = 'auto';
  const end = () => document.documentElement.scrollHeight - innerHeight;
  for (let y = 0; ; y += innerHeight * .8) { scrollTo(0, y); await wait(45); if (y >= end()) break; }
  for (let i = 0; i < 40 && [...document.images].some(e => e.currentSrc && !e.complete && e.checkVisibility()); i++) await wait(50);
  for (let y = 0; ; y += innerHeight * .8) { scrollTo(0, y); await wait(45); await look(); if (y >= end()) break; }
  return [...found.values()].flatMap(m => Object.values(m));
}"""


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("site")
    ap.add_argument("--pages")
    ap.add_argument("--widths", default="390,768,1440,1920")
    ap.add_argument("--list", type=int, default=0, help="print the N pages with the worst pictures instead of all")
    ap.add_argument("--tabs", type=int, default=5)
    a = ap.parse_args()
    base = a.site.rstrip("/") if a.site.startswith("http") else serve(a.site)
    if a.pages:
        pages = a.pages.split(",")
    elif a.site.startswith("http"):
        sys.exit("a base url needs --pages")
    else:          # the extension page is a project of its own with its own checks
        pages = [p for p in sorted(("/" + str(f.parent.relative_to(a.site)).strip(".") + "/").replace("//", "/") for f in pathlib.Path(a.site).rglob("index.html")) if not p.startswith("/subtitle-translator")]
    bad, total, t0 = [], 0, time.time()
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        for width in (int(w) for w in a.widths.split(",")):
            height, dpr, need = SCREENS[width]
            ctx = await browser.new_context(viewport={"width": width, "height": height}, device_scale_factor=dpr, reduced_motion="reduce", has_touch=width < 700, is_mobile=width < 700)
            queue, lines = list(pages), []

            async def tab():
                page = await ctx.new_page()
                while queue:
                    path = queue.pop(0)
                    await page.goto(base + path, wait_until="load")
                    got = await page.evaluate(MEASURE, [dpr])
                    lines.append((path, got))
                await page.close()
            await asyncio.gather(*(tab() for _ in range(a.tabs)))
            await ctx.close()
            lines.sort(key=lambda x: min((p["ratio"] for p in x[1]), default=9) if a.list else x[0])
            for n, (path, got) in enumerate(lines):
                total += len(got)
                worst = min(got, key=lambda p: p["ratio"], default=None)
                if worst and (not a.list or n < a.list):
                    print(f"  {width} {path}: {len(got)} pictures, worst {worst['ratio']:.2f} ({worst['kind']} {worst['where']}, {worst['has']} px shown {worst['shown']} px wide at scale {dpr})")
                bad += [{**p, "page": path, "width": width, "dpr": dpr} for p in got if p["ratio"] < need]
        await browser.close()
    places = {}
    for p in bad:
        places.setdefault((p["width"], p["where"], p["kind"]), []).append(p)
    for (width, where, kind), ps in sorted(places.items()):
        w = min(ps, key=lambda p: p["ratio"])
        on = sorted({p["page"] for p in ps})
        print(f"FAIL {width} {kind} {where}: {len(ps)} on {len(on)} pages ({', '.join(on[:3])}{' ...' if len(on) > 3 else ''}), worst {w['ratio']:.2f}: {w['url'] or 'canvas'} has {w['has']} px, shown {w['shown']} px at scale {w['dpr']}")
    print(f"{time.time() - t0:.0f} s, {len(pages)} pages")
    if not total:
        print("PROBLEMS nothing was measured")
        return 1
    print(f"SHARP {'OK' if not bad else 'PROBLEMS'} {total - len(bad)} of {total} pictures have enough pixels")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
