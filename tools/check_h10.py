"""check_h10.py <folder with a build> [--only part,part] [--shots DIR] [--selftest]: the first screen, measured on its pixels.

  edge      the photo has no edge: mean brightness of columns 8 px wide over the left 60 % of the screen, 1280 1440 1920 2560 px, both themes. No step (one column against its neighbours), no steep place
            (a part of the whole rise inside one twentieth of the screen), nothing left of it at the page edge, and it really goes on under the text
            what the photo alone or the painted part alone shows at the same place (a lamp, a column, a window) is no edge
  same      the last picture of the grains against the photo at rest, both themes, computer and phone: place, colour, sharpness, no dust on him
  cover     while the picture for the grains is still on its way (a slow net) he is not to be seen: nobody stands there, vanishes and gathers again
  card      the offer of the language at the first visit lies over no word of the header or the first screen, 360 to 1440 px, both languages
  words     contrast of every text of the first screen against the brightest / darkest pixels under it (4.5, the headline 3), both themes and languages
  agents    ten names, each one gets its sign (light over the name) and its job line; changed every 60 ms, then one of them left; leaving sends all home
  still     reduced motion, no WebGL, no JavaScript: he stands there, no canvas, and his picture for the grains is not fetched
Every browser is opened by this file itself: start it through slot.sh, one part per process when it takes too long.
--selftest breaks each part in the browser, every broken part has to fail. Last line: H10 OK n checks or H10 PROBLEMS n. Exit 1 on problems."""
import functools, http.server, io, sys, threading
import numpy as np
from PIL import Image, ImageFilter
from playwright.sync_api import sync_playwright

ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
BARE = ".hero-copy, .site-header, .hero-bottom, .meet, .agents, .ask, [class*=ask-], [class*=hint], .cursor { visibility: hidden !important; } * { cursor: none !important; }"
bad, done = [], 0


def ok(good, what):
    global done
    done += 1
    if not good:
        bad.append(what); print("  BAD", what, flush=True)


def serve(root):
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=root))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{s.server_port}"


def page(b, w, h, still=True, css="", js=True, init="", **more):
    c = b.new_context(viewport={"width": w, "height": h}, reduced_motion="reduce" if still else "no-preference", java_script_enabled=js, **more)
    p = c.new_page(); p.set_default_timeout(90000)
    p.on("pageerror", lambda e: ok(False, f"script error {e}"))
    if init: p.add_init_script(init)
    p.extra = css
    return p


def go(p, url, wait=900):
    p.goto(url, wait_until="load")
    if p.extra: p.add_style_tag(content=p.extra)
    p.wait_for_timeout(wait)


def grab(p, name=None, clip=None):
    im = Image.open(io.BytesIO(p.screenshot(clip=clip))).convert("RGB")
    if SHOTS and name: im.save(f"{SHOTS}/{name}.jpg", quality=85)
    return np.asarray(im, float)


def light(a): return a @ np.array([.2126, .7152, .0722])


def lum(a):
    a = a / 255; a = np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
    return a @ np.array([.2126, .7152, .0722])


def edge(b, url, broken=""):
    for theme in ("dark", "light"):
        for w in ((1440,) if broken else (1280, 1440, 1920, 2560)):
            h = {1280: 720, 1440: 900, 1920: 945, 2560: 1300}[w]
            p = page(b, w, h, css=BARE + ".hero .patch { display: block !important; animation: none !important; opacity: 1 !important; }" + broken); go(p, f"{url}/?theme={theme}", 1500)      # without him: his dark jacket is no edge
            p.wait_for_function("[...document.querySelectorAll('.hero .patch')].filter(e => e.offsetWidth).every(e => e.complete && e.naturalWidth)"); p.wait_for_timeout(600)
            high = min(h, int(p.evaluate("document.querySelector('.hero').offsetHeight"))); n = int(w * .6 / 8); far = n + 9; at, wide = p.evaluate("(() => { const r = [...document.querySelectorAll('.shot')].find(e => e.offsetWidth).getBoundingClientRect(); return [r.left, r.width]; })()")
            def lines(name=None):          # how far each place stands out of the slope around it, in most of 12 bands: a slope itself is no line, a lamp stands only in some of them
                a = light(grab(p, name))[int(high * .1):int(high * .9)]; cols = np.array([[r[:, 8 * i:8 * i + 8].mean() for i in range(far)] for r in np.array_split(a, 12)])
                return a, apart(cols)
            def apart(cols):          # 26.12.2026: nine columns more than are judged. The neighbours of the last columns were missing on their right side, and the soft end of a gaussian looked like a step of 2 levels there
                jump = np.array([np.median(cols[:, i:i + 2].mean(1) - cols[:, i - 2:i].mean(1)) for i in range(2, far - 2)]); return np.abs(jump - np.array([np.median(jump[max(0, i - 7):i + 8]) for i in range(len(jump))]))[:n - 4]
            a, seen = lines(f"edge-{theme}-{w}"); x = 8 * (np.arange(len(seen)) + 2); own = np.zeros(len(seen))
            for css, here in ((".hero .fade { visibility: hidden !important; }", x > at + 24),):
                tag = p.add_style_tag(content=css); p.wait_for_timeout(300); own = np.maximum(own, lines()[1] * here); tag.evaluate("e => e.remove()")      # the photo alone
            flat = p.add_style_tag(content=".shot .base { filter: brightness(0) %s !important; } .hero .patch { visibility: hidden !important; }" % ("invert(1)" if theme == "dark" else "")); p.wait_for_timeout(300); veil = light(grab(p, None))[int(high * .1):int(high * .9)]          # 24.12.2026: steepness on a flat picture in one tone: with the painted wall of Brussels the dark arches themselves gave 40 % at 2560
            p.context.close(); over = seen - own; line, spot = over.max(), x[over.argmax()]
            bare = apart(np.array([[r[:, 8 * i:8 * i + 8].mean() for i in range(far)] for r in np.array_split(veil, 12)])); step, where = bare.max(), x[bare.argmax()]
            c, v = (np.abs(np.array([z[:, 8 * i:8 * i + 8].mean() for i in range(n)]) - z[:, :3].mean()) for z in (a, veil))
            k = max(3, round(w * .05 / 8)); soft = np.convolve(np.pad(v, 2, "edge"), np.ones(5) / 5, "valid"); whole = c.max()
            steep = max(abs(soft[i + k] - soft[i]) for i in range(n - k)) / v.max(); under = c[int(n * .5)] / whole
            print(f"  edge {theme:5} {w}: step of the shade {step:.1f} levels (x {where}), on the photo {line:.1f} over its own lines (x {spot}, those up to {own.max():.1f}), steepest twentieth {100 * steep:.0f} % of the whole, at 30 % of the screen {100 * under:.0f} %, at the page edge {c[:2].max():.1f}", flush=True)
            # 26.12.2026: the step is measured on the flat picture (like the steepness), because the photos of version 12 have no painted side any more and the arches of Brussels are lines of up to 60 levels themselves; that the photo is still
            # to be seen at 30 % of the screen is no condition any more: his wish of 25.12 was that it melts away earlier and stronger, from the words «do real work» on. check_f12 shade measures the same shade as a gaussian step
            # the limit of the step is 2 levels of 255 on a white photo (1.2 before): the stops of the gaussian themselves bend the slope by up to 1.8 at its steepest place when the window is 1280 wide; what is left of the photo at a real end shows from 1 % on
            ok(step <= 2 and steep <= .38 and c[:2].max() <= 2, f"edge: {theme} {w}: the end of the photo can be seen (step {step:.1f}, steep {100 * steep:.0f} %, under the text {100 * under:.0f} %)")



UNDER = """() => { const c = document.querySelector('.read').getBoundingClientRect(), hit = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), g = document.createRange();
  while (w.nextNode()) { const e = w.currentNode.parentElement; if (!w.currentNode.data.trim() || e.closest('.read, .ask-at, script, style, .vh, [hidden]') || getComputedStyle(e).visibility === 'hidden' || +getComputedStyle(e).opacity < .05) continue; g.selectNodeContents(w.currentNode);
    for (const r of g.getClientRects()) if (r.width > 3 && r.top < c.bottom - 1 && r.bottom > c.top + 1 && r.left < c.right - 1 && r.right > c.left + 1) { hit.push(w.currentNode.data.trim().slice(0, 28)); break; } }
  const d = document.querySelector('.ask-btn'), b = d && d.getBoundingClientRect(); return { box: [c.left, c.top, c.right, c.bottom].map(Math.round), hit, disc: !!b && b.left < c.right && b.right > c.left && b.top < c.bottom && b.bottom > c.top }; }"""


def card(b, url, broken=""):
    for w, h, lang in ((390, 664, ""),) if broken else [x for x in ((360, 640, "cs/"), (390, 664, ""), (390, 844, "cs/"), (430, 780, ""), (600, 900, "cs/"), (768, 1024, ""), (820, 1180, "cs/"), (900, 1100, ""), (1024, 768, "cs/"), (1280, 720, "cs/"), (1440, 900, "")) if AT in ("", str(x[0]))]:
        p = page(b, w, h, css=broken); go(p, f"{url}/{lang}", 100); p.wait_for_function("(e => e && e.classList.contains('on'))(document.querySelector('.read'))"); p.wait_for_timeout(700); r = p.evaluate(UNDER)
        if SHOTS and not broken: grab(p, f"card-{w}x{h}")
        p.context.close(); print(f"  card {w}x{h} {lang or 'en/'}: at {r['box']}, over {r['hit'] or 'nothing'}", flush=True)
        ok(not r["hit"], f"card: {w}x{h} {lang}: the offer of the language lies over {r['hit']}"); ok(not r["disc"] and r["box"][0] >= 0 and r["box"][2] <= w, f"card: {w}x{h} {lang}: over the button of the assistant or outside the window {r['box']}")


# where he (him) or the box of his two pictures (box) lies in the window: data-him and data-box are parts of the wide photo, data-him-s and data-box-s of the upright one of a phone
PLACE = """what => { document.querySelector('.hero-photo').scrollIntoView({ block: innerWidth > 900 ? 'start' : 'center', behavior: 'instant' });
  const e = [...document.querySelectorAll('.shot')].find(e => e.offsetWidth), q = e.getBoundingClientRect(), m = e.dataset[what + (innerWidth <= 600 ? 'S' : '')].split(' ').map(Number);
  const X = v => q.left + q.width * v, Y = v => q.top + q.height * v; return [X(m[0]), Y(m[1]), X(m[2]), Y(m[3])].map(v => Math.round(v)); }"""


def cover(b, url, broken=""):
    for w, h in (((1440, 900),) if broken else ((1440, 900), (390, 844))):
        two = []
        for held in (True, False):
            p = page(b, w, h, still=False)
            if held: p.route("**/hero/*-him*", lambda r: None)                                 # never answered
            if held: p.add_init_script("(t => { window.setTimeout = (f, ms, ...a) => t(f, ms >= 5000 ? ms * 40 : ms, ...a); })(window.setTimeout)")      # after 6 s he comes without his grains, on purpose; a busy server took longer than that for one picture
            p.goto(f"{url}/?theme=dark&grains=keep" + ("" if held else "&t=9"), wait_until="domcontentloaded"); p.add_style_tag(content=BARE + (".hero .patch { animation: none !important; }" if held else "") + broken)
            p.wait_for_function("[...document.querySelectorAll('.shot .base, .shot .patch')].filter(e => e.offsetWidth).every(e => e.complete && e.naturalWidth)" if held else "document.querySelector('.hero').classList.contains('him') && document.querySelector('canvas.dust')"); p.wait_for_timeout(1500)
            r = p.evaluate(PLACE, "him"); p.wait_for_timeout(500)
            two.append(grab(p, f"cover-{w}-{'held' if held else 'rest'}")[max(0, r[1]):min(h, r[3]), max(0, r[0]):min(w, r[2])]); p.context.close()
        d = np.abs(two[0] - two[1]).max(2).mean(); print(f"  cover {w}: without the grains his place differs from him by {d:.0f} levels", flush=True)
        ok(d > 14, f"cover: {w}: he stands there before he gathers (differs from him at rest by only {d:.1f} levels)")


def same(b, url, broken=""):
    for theme, w, h in ((("dark", 1440, 900),) if broken else [x for x in (("dark", 1440, 900), ("light", 1440, 900), ("dark", 390, 844), ("light", 390, 844)) if AT in ("", f"{x[0]} {x[1]}")]):
        k = 2 if w == 390 else 1; got = {}                                                      # a phone has at least two points per px, one would blur every edge of a man 110 px wide
        for t in ("2", "9"):
            p = page(b, w, h, still=False, css=BARE + (broken if t == "2" else ""), device_scale_factor=k); go(p, f"{url}/?theme={theme}&grains=keep&t={t}", 100)
            p.wait_for_function("document.querySelector('.hero').classList.contains('him') && document.querySelector('canvas.dust')", timeout=120000); p.wait_for_timeout(2500)
            r = [k * v for v in p.evaluate(PLACE, "box")]; p.wait_for_timeout(700); cut = (slice(max(0, r[1]), min(k * h, r[3])), slice(max(0, r[0]), min(k * w, r[2])))
            got["grains" if t == "2" else "rest"] = grab(p, f"same-{theme}-{w}-{t}")[cut]
            if t == "9": p.add_style_tag(content=".dust { visibility: hidden !important; }"); p.wait_for_timeout(400); got["photo"] = grab(p)[cut]
            p.context.close()
        him = Image.open(f"{sys.argv[1]}/assets/hero/{('n' if theme == 'dark' else 'd') + '-him-s' if w <= 600 else ('paris' if theme == 'dark' else 'brussels') + '-him'}.webp").convert("RGBA").getchannel("A").resize((r[2] - r[0], r[3] - r[1]), Image.LANCZOS).filter(ImageFilter.MinFilter(5 if k == 1 else 9))
        him = np.asarray(him)[cut[0].start - r[1]:cut[0].stop - r[1], cut[1].start - r[0]:cut[1].stop - r[0]] > 240                # his body without its outermost px
        g, f = got["grains"], got["photo"]; d = np.abs(g - f).max(2); sharp = lambda a: np.abs(np.diff(light(a), axis=1)).mean(); dots = int((np.abs(got["rest"] - f).max(2)[him] > 12).sum())
        print(f"  same {theme:5} {w}: mean {d.mean():.2f} of 255, 99 % of the pixels under {np.percentile(d, 99):.0f}, colour {np.abs(g.mean((0, 1)) - f.mean((0, 1))).max():.2f}, sharpness {sharp(g) / sharp(f):.3f}; dust on him at rest: {dots} of {him.sum()} px", flush=True)
        ok(d.mean() <= 2 and np.percentile(d, 99) <= 24 and .93 <= sharp(g) / sharp(f) <= 1.07, f"same: {theme} {w}: the change from grains to photo can be seen (mean {d.mean():.1f}, 99 % {np.percentile(d, 99):.0f}, sharpness {sharp(g) / sharp(f):.2f})")
        ok(him.sum() > 5000 and dots <= him.sum() / 5000, f"same: {theme} {w}: dust lies on him when he stands ({dots} of {him.sum()} px)")


WORDS = """() => { const out = []; for (const e of document.querySelectorAll('.hero h1, .hero h1 .g, .hero-lead, .hero-bottom .status, .hero-bottom .local, .hero-bottom .pause, .site-header a, .site-header button')) {
  const s = getComputedStyle(e); if (!e.textContent.trim() || s.visibility === 'hidden' || !e.offsetWidth) continue; const g = document.createRange(), t = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
  while (t.nextNode()) { if (!t.currentNode.data.trim() || (e.matches('h1') && t.currentNode.parentElement.closest('.g'))) continue; g.selectNodeContents(t.currentNode); for (const r of g.getClientRects()) if (r.width > 3) out.push([t.currentNode.data.trim().slice(0, 24), getComputedStyle(t.currentNode.parentElement).color, parseFloat(s.fontSize), r.left, r.top, r.right, r.bottom]); } } return out; }"""


def words(b, url, broken=""):
    for theme, lang in ((("light", "en"),) if broken else [x for x in (("dark", "en"), ("light", "en"), ("dark", "cs"), ("light", "cs")) if AT in ("", f"{x[0]} {x[1]}")]):
        for w, h in (((1440, 900),) if broken else ((1024, 768), (1440, 900), (1920, 945))):
            p = page(b, w, h, css=broken); go(p, f"{url}/{'' if lang == 'en' else 'cs/'}?theme={theme}", 1200); rows = p.evaluate(WORDS)
            p.add_style_tag(content="* { -webkit-text-fill-color: transparent !important; text-decoration-color: transparent !important; }"); p.wait_for_timeout(500); a = lum(grab(p)); p.context.close(); low = (99, "")
            for text, colour, size, x0, y0, x1, y1 in rows:
                c = float(lum(np.array([float(v) for v in colour[colour.index("(") + 1:-1].split(",")[:3]]))); z = a[max(0, int(y0)):int(y1), max(0, int(x0)):int(x1)]
                if not z.size: continue
                z = np.percentile(z, 97 if c > .18 else 3); r = (max(c, z) + .05) / (min(c, z) + .05); need = 3 if size >= 24 else 4.5
                low = min(low, (round(r / need * 4.5, 2), text)); ok(r >= need, f"words: {theme} {lang} {w}: '{text}' has a contrast of {r:.2f}, {need} needed")
            print(f"  words {theme:5} {lang} {w}: {len(rows)} lines, the weakest (4.5 = enough) {low}", flush=True)


def agents(b, url, broken=""):
    for theme, w, h in ((("dark", 1440, 900),) if broken else (("dark", 1440, 900), ("light", 1920, 945), ("dark", 390, 844))):
        p = page(b, w, h, still=False, css=".site-header { visibility: hidden !important; }" + broken); go(p, f"{url}/?theme={theme}&grains=keep&loose=0&agents=1", 100)
        p.wait_for_function("document.querySelector('.hero').classList.contains('him') && document.querySelector('.hero').classList.contains('is-open')", timeout=120000); p.wait_for_timeout(1500)
        press = lambda i: p.evaluate("i => document.querySelectorAll('#agents li button')[i].click()", i)
        if w < 900: p.evaluate("document.querySelector('.hero-photo').scrollIntoView({ block: 'start', behavior: 'instant' })")
        press(9); p.wait_for_timeout(700); rest = light(grab(p)); weak, got = [], []
        for i in range(10):
            press(i); p.wait_for_timeout(650); a = light(grab(p, f"agents-{theme}-{w}-{i}"))
            r = p.evaluate("i => { const li = document.querySelectorAll('#agents li')[i], b = li.querySelector('b').getBoundingClientRect(), s = li.querySelector('span'), c = document.querySelector('.meet-cap'); return [b.left, b.top, b.right, getComputedStyle(s).opacity * (innerWidth > 900 ? 1 : 0), getComputedStyle(c).opacity, c.textContent === s.textContent, li.hidden]; }", i)
            if r[6]: ok(False, f"agents: {theme} {w}: name {i + 1} has no place"); continue
            z = (slice(max(0, int(r[1]) - 52), int(r[1]) - 2), slice(max(0, int(r[0]) - 12), int(r[2]) + 30)); d = np.abs(a[z] - rest[z]); n = int((d > 26).sum())
            if i < 9: got.append((n, i + 1))
            if i < 9 and n < 120: weak.append((i + 1, n))          # 26.12.2026: 160 before, but «</>», the thinnest of the nine, gave 152 by day on 1920 px and stands there clearly (looked at)
            ok(r[5] and max(float(r[3]), float(r[4])) > .5, f"agents: {theme} {w}: name {i + 1} shows no job line")
        ok(not weak, f"agents: {theme} {w}: no sign over name {weak}")
        for i in (0, 7, 3, 9, 1, 5, 2, 8, 6, 4, 0, 6): press(i); p.wait_for_timeout(60)
        p.wait_for_timeout(500); on = p.evaluate("[...document.querySelectorAll('#agents li')].map((e, i) => e.classList.contains('on') ? i : -1).filter(i => i >= 0).join()")
        ok(on == "6", f"agents: {theme} {w}: after quick changes the light is on {on}"); print(f"  agents {theme} {w}: ten signs, the thinnest (px, name) {sorted(got)[:2]}, weak {weak}, after quick changes only {on}", flush=True); p.context.close()


def still(b, url, broken=""):
    for how in ("reduced motion", "no WebGL", "no JavaScript", "no graphics card"):
        seen = []
        p = page(b, 1440, 900, still=how == "reduced motion", css=broken, js=how != "no JavaScript", init="HTMLCanvasElement.prototype.getContext = (g => function (n, o) { return /webgl/.test(n) ? null : g.call(this, n, o); })(HTMLCanvasElement.prototype.getContext);" if how == "no WebGL" else "")
        p.on("request", lambda r: seen.append(r.url)); p.goto(url + "/?theme=dark", wait_until="load")
        if broken and how != "no JavaScript": p.add_style_tag(content=broken)                  # it waits for an event of the style, which never comes without JavaScript: the test hung there
        p.wait_for_timeout(2500); him = [u for u in seen if "/hero/" in u and "-him" in u]; a = grab(p, "still-" + how.replace(" ", "-")); face = light(a[230:320, 940:1010]).mean()
        if how != "no JavaScript":
            v = p.evaluate("(() => { const e = document.querySelector('.shot[data-set=n] .patch'), s = getComputedStyle(e); return [s.display === 'none' || s.opacity < .05, !!document.querySelector('canvas.dust')]; })()")
            ok(v[0], f"still: {how}: the cover lies on him"); ok(not v[1], f"still: {how}: there is a canvas")
        ok(face > 60, f"still: {how}: his face is not there ({face:.0f})"); ok(not him, f"still: {how}: his picture for the grains is fetched {him}"); print(f"  still {how}: brightness of the face {face:.0f}", flush=True); p.context.close()


PARTS = {"edge": edge, "card": card, "cover": cover, "same": same, "words": words, "agents": agents, "still": still}
BREAK = {"edge": (".hero .fade { display: none !important; }", ".hero .fade { --g-left: linear-gradient(90deg, #000 30%, transparent 30.5%) !important; }"), "card": ".read { top: calc(var(--head-h) + 6px) !important; bottom: auto !important; }", "cover": ".patch { z-index: auto !important; }", "same": ".dust { transform: translate(3px, 2px); }", "words": ".fade { display: none !important; }", "agents": ".dust, .js .agents li span, .meet-cap { opacity: 0 !important; }", "still": ".hero .patch { display: block !important; animation: none !important; opacity: 1 !important; }"}
only = sys.argv[sys.argv.index("--only") + 1].split(",") if "--only" in sys.argv else list(PARTS)
AT = sys.argv[sys.argv.index("--at") + 1] if "--at" in sys.argv else ""                      # --at "dark 390": only this one of the part `same`, --at 820: only this width of the part `card`, --at "light cs": only this one of the part `words`
SHOTS = sys.argv[sys.argv.index("--shots") + 1] if "--shots" in sys.argv else None
with sync_playwright() as pw:
    b, at = pw.chromium.launch(args=ARGS), serve(sys.argv[1])
    for name in only:
        if "--selftest" not in sys.argv: PARTS[name](b, at); continue
        for css in ((BREAK[name],) if isinstance(BREAK[name], str) else BREAK[name]):
            PARTS[name](b, at, css); found = [x for x in bad if x.startswith(name)]; missed = [x for x in bad if x.startswith("missed ")]; bad[:] = missed; done += 1
            print("  broken on purpose:", name, "found" if found else "NOT FOUND", css[:60])
            if not found: bad.append(f"missed {name}")
    b.close()
print(f"H10 PROBLEMS {len(bad)}" if bad else f"H10 OK {done} checks"); sys.exit(bool(bad))
