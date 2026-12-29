"""check_h11.py <folder with a build> [--only part,part] [--at "dark 390" (frame: "dark cs", opening: 1440, 390 or rest)] [--shots DIR] [--selftest]: what version 11 changed on the first screen, measured.

  outline   before the first grain lands nobody seems to have stood there: along his outline the canvas shows the same as the photo without him, and no line follows it. Both themes, computer and
            phone, also in a browser that multiplies by the alpha once more when a strip is cut out of a bitmap, as Safari does (played by a script here)
  opening   photo, headline, text, buttons and header move, only transform and opacity, all over after 1.3 s; the second visit is shorter; the headline stays one sentence for a reader; no layout shift;
            without motion, with a place in the address and without JavaScript nothing moves and everything is there
  stream    a role is chosen: his edge loses grains, light stands along the whole way to the sign; let go: all of it is gone
  frame     ten roles, both languages, 1081 to 1920 px: the frame of the pointer (44 px high button, 8 px out, 2 px up and down) and the button touch no letter of the job line, it lies over no other text; the way of
            the stream runs through no name and not through the job line of its role (6 px beside it still count; its own name: only the letters, since version 12 it goes up to the sign right beside them; 2 px of the line box at its end are side bearing, measured at 2x at 1280x800 cs: 37 px of grains there, 0 on a letter)
  signs     the sign over a name is 32 px at most
  (sides is gone since version 13: it wanted the short curve of version 12 at the right edge; both ends of the longer one are measured by check_f13 hero)
  low       light theme: the lower part keeps its light: his trousers and the ground against the photo itself
Every browser is opened by this file itself: start it through slot.sh. --selftest breaks each part, every broken part has to fail. Last line: H11 OK n checks or H11 PROBLEMS n. Exit 1 on problems."""
import functools, http.server, io, sys, threading
import numpy as np
from PIL import Image, ImageFilter
from playwright.sync_api import sync_playwright

ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
BARE = ".hero-copy, .site-header, .hero-bottom, .meet, .agents, .ask, .read, [class*=ask-], .cursor { visibility: hidden !important; } * { cursor: none !important; }"
# a strip cut out of a bitmap comes back with its colours multiplied by the alpha once more (2D canvas: draw, then multiply the colours by hand)
TWICE = """(() => { const real = createImageBitmap; window.createImageBitmap = async function (s, ...a) { if (!(s instanceof ImageBitmap) || typeof a[0] !== 'number') return real.call(window, s, ...a);
  const [x, y, w, h] = a, c = new OffscreenCanvas(w, h), g = c.getContext('2d'); g.drawImage(s, x, y, w, h, 0, 0, w, h); const d = g.getImageData(0, 0, w, h), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const k = p[i + 3] / 255; p[i] *= k; p[i + 1] *= k; p[i + 2] *= k; } g.putImageData(d, 0, 0); return real.call(window, c, a[4] || {}); }; })();"""
bad, done = [], 0


def ok(good, what):
    global done
    done += 1
    if not good: bad.append(what); print("  BAD", what, flush=True)


def serve(root):
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=root)); threading.Thread(target=s.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{s.server_port}"


def page(b, w, h, init="", **more):
    p = b.new_context(viewport={"width": w, "height": h}, **more).new_page(); p.set_default_timeout(90000); p.on("pageerror", lambda e: ok(False, f"script error {e}"))
    if init: p.add_init_script(init)
    return p


def grab(p, name=None, clip=None):
    im = Image.open(io.BytesIO(p.screenshot(clip=clip))).convert("RGB")
    if SHOTS and name: im.save(f"{SHOTS}/{name}.jpg", quality=88)
    return np.asarray(im, float)


def light(a): return a @ np.array([.2126, .7152, .0722])


def drawn(p): p.wait_for_function("document.querySelector('.hero').classList.contains('him') && document.querySelector('canvas.dust')", timeout=120000); p.wait_for_timeout(1500)


def outline(b, url, broken=""):
    for theme, w, h in ((("dark", 390, 844),) if broken else [x for x in (("dark", 390, 844), ("light", 390, 844), ("dark", 1440, 900), ("light", 1440, 900)) if AT in ("", f"{x[0]} {x[1]}")]):
        k = 3 if w == 390 else 1
        for how in (("Safari",) if broken else ("plain", "Safari")):
            p = page(b, w, h, TWICE if how == "Safari" else "", device_scale_factor=k); p.goto(f"{url}/?theme={theme}&grains=keep&t=0"); p.add_style_tag(content=BARE + broken); drawn(p)
            r = p.evaluate("""() => { const e = [...document.querySelectorAll('.shot')].find(e => e.offsetWidth); e.scrollIntoView({ block: innerWidth > 900 ? 'start' : 'center', behavior: 'instant' });
              const q = e.getBoundingClientRect(), m = e.dataset[innerWidth <= 600 ? 'boxS' : 'box'].split(' ').map(Number), X = v => q.left + q.width * v, Y = v => q.top + q.height * v;
              return [X(m[0]), Y(m[1]), X(m[2]), Y(m[3])].map(Math.round); }""")
            p.wait_for_timeout(900); a = grab(p, f"outline-{theme}-{w}-{how}")
            p.add_style_tag(content=".dust { display: none !important; } .hero .patch { display: block !important; opacity: 1 !important; animation: none !important; }"); p.wait_for_timeout(900); f = grab(p, f"outline-{theme}-{w}-cover"); p.context.close()
            box = [v * k for v in r]; W, H = box[2] - box[0], box[3] - box[1]; m = Image.open(f"{sys.argv[1]}/assets/hero/{('n' if theme == 'dark' else 'd') + '-him-s' if w <= 600 else ('paris' if theme == 'dark' else 'brussels') + '-him'}.webp").convert("RGBA").getchannel("A").resize((W, H), Image.LANCZOS).point(lambda v: 255 * (v > 127))
            grow = lambda n: np.asarray(functools.reduce(lambda q, _: q.filter(ImageFilter.MaxFilter(3)), range(abs(n)), m) if n > 0 else functools.reduce(lambda q, _: q.filter(ImageFilter.MinFilter(3)), range(abs(n)), m)) > 0
            y0, y1, x0, x1 = max(0, box[1]), min(h * k, box[3]), max(0, box[0]), min(w * k, box[2]); cut = lambda q: q[y0 - box[1]:y1 - box[1], x0 - box[0]:x1 - box[0]]
            rings = [cut(grow((i + 1) * 2 * k) & ~grow(i * 2 * k)) for i in range(-6, 14)]; A, F = light(a)[y0:y1, x0:x1], light(f)[y0:y1, x0:x1]; near = np.any(rings, 0)
            d = np.abs(A - F)[near]; prof = lambda q: np.array([q[g].mean() for g in rings]); pa = prof(A); dip = lambda v: max(abs(v[i] - (v[max(0, i - 4)] + v[min(len(v) - 1, i + 4)]) / 2) / v.mean() for i in range(2, len(v) - 2)); da, df = dip(pa), dip(prof(F)); line = np.abs(pa - prof(F)).max()      # one ring round him darker or lighter than it should be: that is a line
            print(f"  outline {theme:5} {w} {how:6}: canvas against the photo without him along his outline: the strongest ring {line:.2f} levels off, a pixel {d.mean():.2f} on average; the strongest line that follows it: {100 * da:.1f} % (the photo itself {100 * df:.1f} %)", flush=True)
            ok(line < 1.5 and d.mean() < 3 and da < df + .015, f"outline: {theme} {w} {how}: a line stands round the place where he will be ({line:.1f} levels, {100 * da:.1f} % against {100 * df:.1f} %)")


# every piece that moves is written down when it is made (getAnimations also names what still waits for its turn): on a busy server the short ones are over inside one long frame, and animationstart then finds nothing any more (24.12.2026)
MOVES = """window.__moves = []; (() => { const seen = new WeakSet(), look = () => { for (const a of document.getAnimations()) { const e = a.effect && a.effect.target; if (!e || seen.has(a) || !/^open-/.test(a.animationName || '') || !e.closest('.hero, .site-header')) continue; seen.add(a); const t = a.effect.getComputedTiming();
  window.__moves.push({ who: e.closest('h1') ? 'headline' : e.closest('.site-header') ? 'header' : e.closest('.hero-lead') ? 'text' : e.closest('.hero-actions') ? 'buttons' : e.matches('.shot') ? 'photo' : 'below', from: t.delay, end: t.delay + t.duration,
    props: [...new Set(a.effect.getKeyframes().flatMap(k => Object.keys(k)))].filter(k => !/offset|easing|composite/i.test(k)) }); } };
  for (const n of ['readystatechange', 'DOMContentLoaded', 'animationstart']) document.addEventListener(n, look, true); const t0 = performance.now(); (function f() { look(); if (performance.now() - t0 < 6000) requestAnimationFrame(f); })(); })();"""
SHIFT = "window.__cls = 0; window.__lcp = []; new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) window.__cls += e.value; })).observe({ type: 'layout-shift', buffered: true }); new PerformanceObserver(l => l.getEntries().forEach(e => window.__lcp.push([Math.round(e.startTime), e.element ? e.element.className || e.element.tagName : '', e.size]))).observe({ type: 'largest-contentful-paint', buffered: true });"


def opening(b, url, broken=""):
    p = page(b, 1440, 900); p.goto(url + "/"); p.wait_for_timeout(2500); p.context.close()      # a cold browser stands still for a second at its first page: longer than the whole movement
    for w, h, lang in (((1440, 900, ""),) if broken else [x for x in ((1440, 900, ""), (390, 844, "cs/")) if AT in ("", str(x[0]))]):
        spoil = "new MutationObserver((m, o) => { if (!document.documentElement) return; o.disconnect(); const s = document.createElement('style'); s.textContent = " + repr(broken) + "; document.documentElement.appendChild(s); }).observe(document, { childList: true });" if broken else ""      # before the first look, otherwise the healthy movements are already written down
        p = page(b, w, h, spoil + SHIFT + MOVES); ends = []
        for visit in (1, 2):
            p.goto(f"{url}/{lang}", wait_until="commit")
            p.wait_for_load_state("load"); p.wait_for_timeout(3000)
            try: p.wait_for_function("!document.documentElement.classList.contains('intro')", timeout=20000)      # a busy server: seconds, a person: 1.3 to 2.2 s
            except Exception: pass
            m = p.evaluate("window.__moves"); who = {x["who"] for x in m}; ends.append(max([x["end"] for x in m], default=0))
            ok({"photo", "headline", "text", "buttons", "below", "header"} <= who, f"opening: {w} visit {visit}: only {sorted(who)} move")
            ok(all(set(x["props"]) <= {"transform", "opacity"} for x in m), f"opening: {w}: something else than transform and opacity moves"); first = {q: min([x["from"] for x in m if x["who"] == q], default=0) for q in who}
            if visit == 1: ok(sorted(first, key=first.get)[-1:] == ["header"], f"opening: {w}: the header is not the last {first}")
            s = p.evaluate("[document.documentElement.classList.contains('intro'), document.getAnimations().filter(a => /^open-/.test(a.animationName || '')).length, window.__cls, window.__lcp.slice(-1)[0], document.querySelector('.hero h1').textContent.replace(/\\s+/g, ' ').trim(), document.querySelector('.hero h1').getAttribute('aria-label')]")
            ok(not s[0] and not s[1], f"opening: {w}: it never ends"); ok(s[2] < .01, f"opening: {w}: the layout shifts by {s[2]:.3f}"); ok(s[4] == s[5], f"opening: {w}: a reader hears '{s[5]}', the page says '{s[4]}'")
            print(f"  opening {w} visit {visit}: {len(m)} pieces, over after {ends[-1]:.0f} ms, layout shift {s[2]:.4f}, largest paint {s[3]}", flush=True)
        ok(900 <= ends[0] <= 1300 and 0 < ends[1] <= .6 * ends[0], f"opening: {w}: {ends} ms for the first and the second visit"); p.context.close()
    for how in ("reduced motion", "a place in the address", "no JavaScript") if AT in ("", "rest") and not broken else ():
        p = page(b, 1440, 900, reduced_motion="reduce" if how[0] == "r" else "no-preference", java_script_enabled=how[0] != "n"); p.goto(url + ("/#work" if how[0] == "a" else "/"), wait_until="load")
        if how[0] != "n": ok(not p.evaluate("document.documentElement.classList.contains('intro')"), f"opening: {how}: it opens with movement")
        else: q = p.locator(".hero h1").bounding_box(); d = light(grab(p, "opening-no-js"))[int(q["y"]):int(q["y"] + q["height"]), int(q["x"]):int(q["x"] + q["width"])]; ok(d.size and (d > 180).mean() > .05, "opening: no JavaScript: no headline")
        p.context.close()


# the light walks from name to name by itself until somebody chooses: choose one and let go, then nothing moves any more (24.12.2026: a picture of that walk was taken for rest)
REST = "(() => { const e = document.querySelectorAll('#agents li')[0]; e.querySelector('button').click(); e.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' })); })()"


def stream(b, url, broken=""):                                     # the clock (.local) is hidden: when its minute changed between two pictures, 942 px «stayed behind» (24.12.2026)
    for theme, w, h in ((("dark", 1440, 900),) if broken else [x for x in (("dark", 1440, 900), ("light", 1440, 900), ("dark", 390, 844), ("light", 390, 844)) if AT in ("", f"{x[0]} {x[1]}")]):
        p = page(b, w, h); p.goto(f"{url}/?theme={theme}&grains=keep&loose=0&agents=1"); p.add_style_tag(content=".site-header, .read, .agents, .meet, .ask, [class*=ask-], .hero-copy, .local { opacity: 0 !important; }" + broken); drawn(p); p.wait_for_function("document.querySelector('.hero').classList.contains('is-open')")
        if w < 900: p.evaluate("document.querySelector('.hero-photo').scrollIntoView({ block: 'start', behavior: 'instant' })")
        p.wait_for_timeout(900); p.evaluate(REST); p.wait_for_timeout(2600); r0 = grab(p); p.wait_for_timeout(1500); rest = grab(p); weak = []; own = int((np.abs(rest - r0).max(2) > 30).sum())      # own: what the grains change by themselves between two pictures at rest
        for i in ((1, 7) if broken or w > 900 else (1, 3, 7)):
            p.evaluate("i => document.querySelectorAll('#agents li button')[i].click()", i); p.wait_for_timeout(900); a = grab(p, f"stream-{theme}-{w}-{i}"); c = p.evaluate("i => { const c = document.querySelectorAll('#agents li')[i].way, s = document.querySelector('.dust').parentNode, r = s.getBoundingClientRect(), k = r.width / s.offsetWidth; return c.map((v, j) => (j % 2 ? r.top : r.left) + v * k); }", i)
            d = np.abs(a - rest).max(2); e = np.linspace(0, 1, 25)[:, None]; q = np.array(c[:6]).reshape(3, 2); way = (1 - e) ** 2 * q[0] + 2 * e * (1 - e) * q[1] + e * e * q[2]
            at = lambda x, y, n: d[max(0, int(y) - n):max(1, int(y) + n), max(0, int(x) - n):max(1, int(x) + n)]; on = [bool((z := at(x, y, 7)).size and (z > 30).sum() >= 5) for x, y in way if y > 8]; lost = float((at(*q[0], 12 if w < 900 else 24) > 14).mean())
            print(f"  stream {theme:5} {w} role {i + 1}: light on {sum(on)} of {len(on)} places of the way ({np.hypot(*(q[2] - q[0])):.0f} px), {100 * lost:.0f} % of his edge changed", flush=True)
            if np.mean(on) < .92 or lost < .08: weak.append(i + 1)          # 26.12.2026: .15 before; since version 12 every agent takes its grains from a small place of his own, by day 12 % of the 48 px round it change, at rest 0 to 2 %
        ok(not weak, f"stream: {theme} {w}: no stream out of him to role {weak}")
        p.evaluate("document.querySelector('.hero').dispatchEvent(new Event('x')); document.querySelectorAll('#agents li')[%d].dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }))" % i); on, most, gone = int((np.abs(a - rest).max(2) > 30).sum()), max(60, 2 * own), []
        for step in (900, 700, 700, 700, 1000, 1500):                          # the grains fly home: on a slow machine that takes longer, so look until they are there, 5.5 s at the most (24.12.2026: one look after 1.5 s gave 69 to 708 px)
            p.wait_for_timeout(step); kept = np.abs(grab(p) - rest).max(2) > 30; gone.append(int(kept.sum()))
            if gone[-1] <= most: break
        print(f"  stream {theme:5} {w} at rest {own} px change by themselves, chosen {on}, after the pointer left {gone}, allowed {most}", flush=True)
        ok(on > 3 * most, f"stream: {theme} {w}: the check cannot tell a stream ({on} px) from the grains at rest ({own} px)"); y_, x_ = np.nonzero(kept); where = f" (in x {x_.min()}..{x_.max()}, y {y_.min()}..{y_.max()})" if gone[-1] > most else ""; ok(gone[-1] <= most, f"stream: {theme} {w}: {gone[-1]} px stay behind when the pointer leaves, {most} allowed{where}"); p.context.close()


FRAME = """() => { const box = r => [r.left, r.top, r.right, r.bottom], lines = e => { const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()].filter(r => r.width > 2).map(box); }, hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  const L = [...document.querySelectorAll('#agents li')], others = [...document.querySelectorAll('.hero h1 .w, .hero-lead, .hero-actions a, .meet-btn, .hero-bottom > *')].flatMap(lines).concat([...document.querySelectorAll('.hero-live')].map(e => box(e.getBoundingClientRect())));      // the living line: its whole room, whatever stands in it
  const shot = [...document.querySelectorAll('.shot')].find(e => e.offsetWidth), sr = shot.getBoundingClientRect(), k = sr.width / shot.offsetWidth;
  const words = li => { if (!li.way) return ['no way']; const v = li.way.map((q, j) => j > 5 ? q : (j % 2 ? sr.top : sr.left) + q * k), at = []; for (let e = .04; e < .94; e += .01) { const u = 1 - e; at.push([u * u * v[0] + 2 * e * u * v[2] + e * e * v[4], u * u * v[1] + 2 * e * u * v[3] + e * e * v[5]]); }
    const t = L.filter(o => !o.hidden).map(o => [o.querySelector('b').textContent, lines(o.querySelector('b'))]).concat(li.near ? [['its job line', lines(li.querySelector('span'))]] : []), own = li.querySelector('b').textContent; return t.filter(([n, q]) => q.some(r => at.some(([x, y]) => (m => x > r[0] - m && x < r[2] + m && y > r[1] && y < r[3])(n === own ? -2 : 6)))).map(q => q[0]); };
  return L.map((li, i) => { const b = li.querySelector('.who').getBoundingClientRect(), f = [b.left - 9, b.top - 3, b.right + 9, b.bottom + 3], t = lines(li.querySelector('span')), inside = document.querySelector('.hero').getBoundingClientRect();
    const e = li.getBoundingClientRect(), left = li.classList.contains('left'), m = 32, sx = left ? e.right - 21 - m : e.left + 21, sign = [sx + 3, e.top - 3 - m, sx + m - 3, e.top - 9];
    return { i: i + 1, sign: L.filter((o, j) => j !== i && !o.hidden && lines(o.querySelector('b')).some(q => hit(sign, [q[0], q[1] + 4, q[2], q[3] - 4]))).map(o => o.querySelector('b').textContent), way: words(li), near: li.near, hidden: li.hidden, cross: li.near && t.some(r => hit(f, r)), over: li.near && t.some(r => others.some(o => hit(r, o)) || L.some((o, j) => j !== i && !o.hidden && lines(o.querySelector('b')).some(q => hit(r, q)))), out: li.near && t.some(r => r[0] < 4 || r[2] > innerWidth - 4), rows: li.near ? t.length : 0 }; }); }"""


def settled(p):                                                               # after a resize the names are placed anew: read until two readings are the same
    old = None
    for _ in range(12):
        p.wait_for_timeout(450); r = p.evaluate(FRAME)
        if r == old: break
        old = r
    return r


def frame(b, url, broken=""):
    p = page(b, 1440, 900, reduced_motion="reduce"); near = {}
    for lang in (("",) if broken else ("", "cs/")):
        for theme in (("dark",) if broken else ("dark", "light")):
            if AT and not broken and AT != f"{theme} {lang[:2] or 'en'}": continue
            p.set_viewport_size({"width": 1440, "height": 900}); p.goto(f"{url}/{lang}?theme={theme}&agents=1"); p.add_style_tag(content=".read { display: none !important; }" + broken); p.wait_for_timeout(700)
            for w, h in (((1440, 900),) if broken else ((1081, 768), (1180, 820), (1280, 720), (1280, 800), (1366, 768), (1440, 900), (1536, 864), (1680, 1050), (1920, 945), (1920, 1080))):
                p.set_viewport_size({"width": w, "height": h}); r = settled(p); near[f"{theme} {lang or 'en/'} {w}x{h}"] = sum(bool(x["near"]) for x in r)
                for key, what in (("cross", "the frame crosses the job line"), ("over", "the job line lies over other words"), ("out", "the job line leaves the window"), ("hidden", "a name has no place")): ok(not any(x[key] for x in r), f"frame: {theme} {lang or 'en/'} {w}x{h}: {what} {[x['i'] for x in r if x[key]]}")
                ok(not any(x["sign"] for x in r), f"frame: {theme} {lang or 'en/'} {w}x{h}: the sign over a name lies on {[(x['i'], x['sign']) for x in r if x['sign']]}")
                ok(not any(x["way"] for x in r), f"frame: {theme} {lang or 'en/'} {w}x{h}: the stream runs through words {[(x['i'], x['way']) for x in r if x['way']]}")
    print("  frame: job lines under their names (of 10, the others stand over the button):", near, flush=True); p.context.close()


def signs(b, url, broken=""):
    for w, h, most in ((1440, 900, 32), (390, 844, 24)):
        p = page(b, w, h); p.goto(f"{url}/?theme=dark&grains=keep&loose=0&agents=1"); p.add_style_tag(content=".site-header, .read, .agents, .meet, .ask, [class*=ask-], .hero-copy { opacity: 0 !important; }" + (".dust { transform: scale(1.5); }" if broken else "")); drawn(p); p.wait_for_function("document.querySelector('.hero').classList.contains('is-open')")
        if w < 900: p.evaluate("document.querySelector('.hero-photo').scrollIntoView({ block: 'start', behavior: 'instant' })")
        p.wait_for_timeout(700); p.evaluate(REST); p.wait_for_timeout(2600); rest = light(grab(p)); p.evaluate("document.querySelectorAll('#agents li button')[7].click()"); p.wait_for_timeout(900); a = light(grab(p)); q = p.evaluate("(() => { const b = document.querySelectorAll('#agents li')[7].getBoundingClientRect(); return [b.left, b.top]; })()"); p.context.close()
        x, y = int(q[0]), int(q[1]); z = (np.abs(a - rest) > 60)[max(0, y - 60):y + 16, x + 21:min(w, x + 90)]; c = np.flatnonzero(z.sum(0) > 2); r = np.flatnonzero(z.sum(1) > 6); size = (int(c.max()) + 1 if len(c) else 0,      # from the edge of the letters: left of it runs the stream
                                                                                   int(np.ptp(r)) + 1 if len(r) else 0)
        print(f"  signs {w}: the film sign reaches {size[0]} x {size[1]} px", flush=True); ok(8 < size[0] <= most + 3, f"signs: {w}: {size} px, {most} wanted")


def low(b, url, broken=""):
    for w, h in ((1440, 900),) if broken else ((1440, 900), (1920, 945), (768, 1024), (390, 844)):
        p = page(b, w, h, reduced_motion="reduce"); p.goto(f"{url}/?theme=light"); p.add_style_tag(content=BARE + broken + ".shot { visibility: hidden !important; } .hero-photo { background: #000; }"); p.evaluate("document.querySelector('.hero-photo').scrollIntoView({ block: innerWidth > 900 ? 'start' : 'end', behavior: 'instant' })"); p.wait_for_timeout(500)
        r = p.evaluate("(() => { const q = document.querySelector('.hero-photo').getBoundingClientRect(); return [q.top, q.bottom]; })()"); a = light(grab(p))[:, int(w * .58)]; p.context.close(); v = [a[min(h - 1, int(r[0] + (r[1] - r[0]) * q))] / 240 for q in (.7, .8, .86, .9)]
        print(f"  low light {w}: page over the photo at 70 80 86 90 % of its height: {' '.join(f'{100 * x:.0f}' for x in v)} %", flush=True); ok(max(v[:3]) < .1 and v[3] < .22, f"low: {w}: a white veil lies over the lower part ({v})")


PARTS = {"outline": outline, "opening": opening, "stream": stream, "frame": frame, "signs": signs, "low": low}
BREAK = {"outline": ".dust { filter: contrast(1.25); }", "opening": ".intro .hero-lead, .intro .site-header { animation: none !important; }", "stream": ".dust { opacity: .05 !important; }", "frame": ".js .agents li span { top: 35px !important; } .js .agents li b { display: inline-block; transform: translateX(-12px); } .js .agents li.left b { transform: translateX(12px); }", "signs": "larger",
         "low": "html[data-theme=light] .hero .fade { --b: 78% !important; --b-soft: 5% !important; }"}
only = sys.argv[sys.argv.index("--only") + 1].split(",") if "--only" in sys.argv else list(PARTS)
AT = sys.argv[sys.argv.index("--at") + 1] if "--at" in sys.argv else ""
SHOTS = sys.argv[sys.argv.index("--shots") + 1] if "--shots" in sys.argv else None
with sync_playwright() as pw:
    b, at = pw.chromium.launch(args=ARGS), serve(sys.argv[1])
    for name in only:
        if "--selftest" not in sys.argv: PARTS[name](b, at); continue
        PARTS[name](b, at, BREAK[name]); found = [x for x in bad if x.startswith(name)]; bad[:] = [x for x in bad if x.startswith("missed ")]; done += 1
        if name == "frame" and not any("runs through words" in x for x in found): found = []          # the names moved into their streams have to be noticed, not only the moved job lines
        print("  broken on purpose:", name, "found" if found else "NOT FOUND", flush=True)
        if not found: bad.append(f"missed {name}")
    b.close()
print(f"H11 PROBLEMS {len(bad)}" if bad else f"H11 OK {done} checks"); sys.exit(bool(bad))
