"""check_h12.py <folder with a build> [--only part,part] [--at "dark 390,dark 430"] [--names 1,5,6,10] [--shots DIR] [--selftest]: ten streams out of ten places of his body, measured.

  places    five names on each side, each stream begins at a place of its own on his outline: the highest name at the highest place, two places never nearer than 7 % of what one sees of him,
            and none of them in his head
  ways      from the place to the sign in one soft bend: never further than 25 % of the distance beside the straight line, not over his face, not over the words of a name, through no other stream
  patch     the picture with the stream against the picture at rest: what changes on him lies round that one place and is a small part of the arm (since version 13 it grows for 7 s up to 8 %, see check_h13.py; here it is looked at when it is full), and after the pointer has left he is whole again
Widths 390, 1024, 1440, 1920, both themes; places and ways also in Czech and at 360, 430, 768. His outline is read from the picture of his grains, not from the numbers the page works with.
Every browser is opened by this file itself: start it through slot.sh, a few widths at a time with --at, patch only one. --selftest breaks each part, every broken part has to fail.
Last line: H12 OK n checks or H12 PROBLEMS n. Exit 1 on problems."""
import functools, http.server, io, sys, threading
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
MAIN = [(390, 844), (1024, 768), (1440, 900), (1920, 907)]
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


def page(b, w, h, **more):                                                    # a computer has the bar of its window on the right (the page is 15 px narrower than its media queries say), a phone has none
    p = b.new_context(viewport={"width": w, "height": h}, **more).new_page(); p.add_init_script("if (innerWidth <= 900) new MutationObserver((_, o) => { if (document.head) { o.disconnect(); const s = document.createElement('style'); s.textContent = '::-webkit-scrollbar { display: none }'; document.head.append(s); } }).observe(document, { childList: true, subtree: true })"); p.set_default_timeout(90000); p.on("pageerror", lambda e: ok(False, f"script error {e}"))
    return p


# everything in px of the window: the ways, the letters of the names, where the picture of him lies, and the lowest line at which he can still be seen
READ = """() => { const s = [...document.querySelectorAll('.shot')].find(e => e.offsetWidth), r = s.getBoundingClientRect(), k = r.width / s.offsetWidth, m = s.dataset[innerWidth > 600 ? 'box' : 'boxS'].split(' ').map(Number);
  const X = v => r.left + r.width * v, Y = v => r.top + r.height * v, cap = document.querySelector('.meet-cap').getBoundingClientRect(), box = document.querySelector('.hero-photo').getBoundingClientRect();
  return { box: [X(m[0]), Y(m[1]), X(m[2]), Y(m[3])], low: Math.min(innerHeight, box.bottom, innerWidth > 900 ? 1e9 : cap.top), names: [...document.querySelectorAll('#agents li')].filter(li => !li.hidden).map(li => {
    const b = li.querySelector('b'), g = document.createRange(); g.selectNodeContents(b); const t = g.getBoundingClientRect(); return { name: b.textContent, left: li.classList.contains('left'), word: [t.left, t.top, t.right, t.bottom], way: li.way ? li.way.slice(0, 6).map((q, j) => (j % 2 ? r.top : r.left) + q * k) : null }; }) }; }"""


class Him:                                                                    # his outline on the screen, from the alpha of his picture
    def __init__(self, theme, r, small=False):
        x0, y0, x1, y1 = r["box"]; self.x, self.y = x0, y0
        a = Image.open(f"{sys.argv[1]}/assets/hero/{('n' if theme == 'dark' else 'd') + '-him-s' if small else 'paris-him' if theme == 'dark' else 'brussels-him'}.webp").convert("RGBA").getchannel("A").resize((round(x1 - x0), round(y1 - y0)), Image.LANCZOS); self.m = m = np.asarray(a) > 127
        rows = np.flatnonzero(m.sum(1) > 2); self.top, last = rows[0], rows[-1]; self.low = min(last, r["low"] - y0); self.seen = self.low - self.top
        self.l = np.array([np.flatnonzero(q)[0] if q.any() else -1 for q in m]); self.r = np.array([np.flatnonzero(q)[-1] if q.any() else -1 for q in m]); wide = np.convolve(self.r - self.l, np.ones(5) / 5, "same")
        tall = last - self.top; a, b = self.top + int(.08 * tall), self.top + int(.3 * tall); self.neck = a + int(np.argmin(wide[a:b])); self.most = wide[self.top:int(self.low)].max()      # the narrowest line under his hair is his neck

    def edge(self, x, y, left):                                               # how far a point of the window is from the line of his outline on that side
        i = np.arange(self.top, len(self.l)); return float(np.hypot((self.l if left else self.r)[i] - (x - self.x), i - (y - self.y)).min())

    def head(self, x, y, slim=1.):                                            # inside his head: over the neck, between the widest points of the hair
        i = slice(self.top, self.neck); q, s = self.l[i].min(), self.r[i].max(); c, h = (q + s) / 2, (s - q) / 2 * slim; return self.top < y - self.y < self.neck and abs(x - self.x - c) < h


def curve(v, n=60): e = np.linspace(0, 1, n)[:, None]; q = np.array(v).reshape(3, 2); return (1 - e) ** 2 * q[0] + 2 * e * (1 - e) * q[1] + e * e * q[2]


def cross(a, b):
    d = lambda p, q, r: (q[0] - p[0]) * (r[..., 1] - p[1]) - (q[1] - p[1]) * (r[..., 0] - p[0])
    for i in range(1, len(a)):
        s = d(a[i - 1], a[i], b); hit = np.flatnonzero(s[1:] * s[:-1] < 0) + 1
        if any(d(b[j - 1], b[j], a[i - 1]) * d(b[j - 1], b[j], a[i]) < 0 for j in hit): return True
    return False


def views(broken, full=True):
    if broken: return [("dark", 1440, 900, "")]
    more = [(360, 740), (430, 932), (768, 1024)] if full else []
    return [(t, w, h, lang) for t in ("dark", "light") for w, h in sorted(MAIN + more) for lang in (("", "cs/") if full else ("",)) if not AT or f"{t} {w}" in AT.split(",")]


def opened(b, url, views, broken):                                            # all layouts in one page, without grains: only where things stand
    p = page(b, 1440, 900, reduced_motion="reduce")
    for theme, w, h, lang in views:
        p.set_viewport_size({"width": w, "height": h}); p.goto(f"{url}/{lang}?theme={theme}&agents=1"); p.add_style_tag(content=".read, .ask, [class*=ask-] { display: none !important; }"); old = None
        for _ in range(12):
            p.wait_for_timeout(300)
            if w < 900: p.evaluate("document.querySelector('.hero-photo').scrollIntoView({ block: 'start', behavior: 'instant' })")
            r = p.evaluate(READ)
            if r == old: break
            old = r
        if broken: r = broken(r, Him(theme, r, w <= 600))
        yield f"{theme} {w} {lang[:2] or 'en'}", r, Him(theme, r, w <= 600)
    p.context.close()


def places(b, url, broken=None):
    for what, r, him in opened(b, url, views(broken), broken):
        N = r["names"]; ok(len(N) == 10 and all(n["way"] for n in N), f"places: {what}: {sum(bool(n['way']) for n in N)} streams"); least = []; off = []
        for left in (True, False):
            q = sorted((n for n in N if n["left"] == left and n["way"]), key=lambda n: n["word"][1]); s = np.array([n["way"][:2] for n in q]); ok(len(q) == 5, f"places: {what}: {len(q)} names on the {'left' if left else 'right'}")
            ok(bool(np.all(np.diff(s[:, 1]) > 0)), f"places: {what}: a higher name begins lower ({[round(v) for v in s[:, 1]]})")
            least += [np.hypot(*(s[i] - s[j])) / him.seen for i in range(len(s)) for j in range(i)]; off += [him.edge(*v, left) for v in s]
        hd = [n["name"] for n in N if n["way"] and him.head(*n["way"][:2])]
        print(f"  places {what:13}: the two nearest places {100 * min(least):.1f} % of him apart ({min(least) * him.seen:.0f} of {him.seen:.0f} px), at most {max(off):.1f} px from his outline, in his head: {hd or 'none'}", flush=True)
        ok(min(least) >= .07, f"places: {what}: two places are only {100 * min(least):.1f} % apart"); ok(not hd, f"places: {what}: a stream begins inside the head {hd}"); ok(max(off) < .05 * him.seen, f"places: {what}: a stream begins {max(off):.0f} px beside him")      # without his picture the page knows him only in 16 slices; patch looks at the real place


def ways(b, url, broken=None):
    for what, r, him in opened(b, url, views(broken), broken):
        N = [n for n in r["names"] if n["way"]]; C = [curve(n["way"]) for n in N]; bend, turn, face, words = [], [], [], []
        for n, c in zip(N, C):
            d = c[-1] - c[0]; L = np.hypot(*d); bend.append(np.abs((c[:, 0] - c[0, 0]) * d[1] - (c[:, 1] - c[0, 1]) * d[0]).max() / L / L); t = np.diff(c, axis=0); a = np.unwrap(np.arctan2(t[:, 1], t[:, 0])); turn.append(np.degrees(np.ptp(a)))
            if any(him.head(x, y, .7) for x, y in c): face.append(n["name"])
            words += [(n["name"], o["name"]) for o in N if np.any((c[:, 0] > o["word"][0]) & (c[:, 0] < o["word"][2]) & (c[:, 1] > o["word"][1] + 6) & (c[:, 1] < o["word"][3] - 5))]      # the letters, not the room above and below them
        meet = [(N[i]["name"], N[j]["name"]) for i in range(len(N)) for j in range(i) if cross(C[i], C[j])]
        print(f"  ways {what:13}: widest bend {100 * max(bend):.0f} % of the distance, sharpest turn {max(turn):.0f} degrees, over his face {face or 'none'}, over words {words or 'none'}, through another stream {meet or 'none'}", flush=True)
        ok(max(bend) <= .25, f"ways: {what}: a bend of {100 * max(bend):.0f} %"); ok(max(turn) < 120, f"ways: {what}: a way turns by {max(turn):.0f} degrees"); ok(not face, f"ways: {what}: over his face {face}"); ok(not words, f"ways: {what}: over the words {words}"); ok(not meet, f"ways: {what}: streams cross {meet}")


# the light walks from name to name by itself until somebody chooses: choose one and let go, then nothing moves any more
REST = "i => { const e = document.querySelectorAll('#agents li')[i]; e.querySelector('button').click(); e.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' })); }"


# the grains go on at most 0.05 s with each picture they draw: on a slow machine their time runs slower than the clock, so wait in their time
RUN = "s => new Promise(ok => { let sum = 0, last = performance.now(); const f = t => { sum += Math.min(50, Math.max(0, t - last)); last = t; sum > s * 1000 ? ok() : requestAnimationFrame(f); }; requestAnimationFrame(f); })"


def patch(b, url, broken=None):
    for theme, w, h, _ in views(broken, False):
        p = page(b, w, h); p.goto(f"{url}/?theme={theme}&grains=keep&loose=0&agents=1"); p.add_style_tag(content=".site-header, .read, .agents, .meet, .ask, [class*=ask-], .hero-copy, .local, .cursor { opacity: 0 !important; }")
        p.wait_for_function("document.querySelector('.hero').classList.contains('him') && document.querySelector('canvas.dust') && document.querySelector('.hero').classList.contains('is-open')", timeout=90000)
        if w < 900: p.evaluate("document.querySelector('.hero-photo').scrollIntoView({ block: 'start', behavior: 'instant' })")
        grab = lambda: np.asarray(Image.open(io.BytesIO(p.screenshot())).convert("RGB"), float)
        p.wait_for_timeout(1500); p.evaluate(REST, 0); p.wait_for_timeout(300); p.evaluate(RUN, 1.6); rest = grab(); r = p.evaluate(READ); him = Him(theme, r, w <= 600); H = np.zeros((h, w), bool); y, x = np.nonzero(him.m); x, y = x + round(him.x), y + round(him.y); on = (x >= 0) & (x < w) & (y >= 0) & (y < min(h, r["low"])); H[y[on], x[on]] = True
        Y, X = np.mgrid[:h, :w]; shares, near, back = [], [], []
        for i in [n - 1 for n in NAMES]:
            n = r["names"][i]; x, y = n["way"][:2]; p.evaluate("i => document.querySelectorAll('#agents li button')[i].click()", i); p.evaluate(RUN, 1.3); a = grab()
            if broken: q = 160 if n["left"] else -160; a = a.copy(); a[int(y) + 40:int(y) + 80, int(min(max(x + q, him.x), him.x + him.m.shape[1])) - 20:][:, :40] = 128      # planted: a hole far from the place
            d = np.abs(a - rest).max(2) * H > 16
            if SHOTS: Image.fromarray(a.astype("uint8")).save(f"{SHOTS}/patch-{theme}-{w}-{i + 1}.png")
            side = np.array([(v + him.x) for v in (him.l if n["left"] else him.r)]); row = np.clip(Y - round(him.y), 0, len(side) - 1).astype(int); hand = max(o["way"][1] for o in r["names"] if o["way"] and o["left"] == n["left"]) + .05 * him.seen; arm = H & (Y - him.y > him.neck) & (Y < hand) & (np.abs(X - side[row]) < him.most / 4)      # the arm: the outer quarter of him on that side, from the neck to the lowest place
            far = np.hypot(X - x, Y - y); over = np.zeros((h, w), bool)
            for u, v in curve(n["way"], 200): over[max(0, int(v) - 14):max(0, int(v) + 15), max(0, int(u) - 14):max(0, int(u) + 15)] = True      # the stream itself runs over his shoulder and his hair by day: what it hides is not lost
            own = d & ~(over & (far >= him.seen * .09)); shares.append(float((d & arm).sum() / arm.sum())); near.append(float((own & (far < him.seen * .09)).sum() / max(1, own.sum())))
            p.evaluate("i => document.querySelectorAll('#agents li')[i].dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }))" if broken is None else "() => 0", i)
            p.wait_for_timeout(300); p.evaluate(RUN, 1.2); left = int(((np.abs(grab() - rest).max(2) > 30) & H & (far < him.seen * .15)).sum())
            back.append(left)
        off = [him.edge(*n["way"][:2], n["left"]) for n in r["names"] if n["way"]]; hd = [n["name"] for n in r["names"] if n["way"] and him.head(*n["way"][:2])]
        ok(max(off) < 4, f"patch: {theme} {w}: a stream begins {max(off):.0f} px beside him"); ok(not hd, f"patch: {theme} {w}: a stream begins inside the head {hd}")
        print(f"  patch {theme:5} {w}: the places at most {max(off):.1f} px from his outline, of the arm changes {' '.join(f'{100 * v:.1f}' for v in shares)} %, of that round the place {' '.join(f'{100 * v:.0f}' for v in near)} %, after the pointer has left {back} px differ (names {NAMES})", flush=True)
        ok(max(shares) <= .09, f"patch: {theme} {w}: {100 * max(shares):.0f} % of the arm vanish"); ok(min(shares) >= .004, f"patch: {theme} {w}: at one name nothing leaves him ({100 * min(shares):.1f} %)")
        ok(min(near) > .7, f"patch: {theme} {w}: he loses grains elsewhere, only {100 * min(near):.0f} % round the place"); ok(max(back) <= 8, f"patch: {theme} {w}: he is not whole again ({back} px)"); p.context.close()


def in_head(r, him):                                                          # planted: the highest stream begins in his hair
    n = min(r["names"], key=lambda n: n["word"][1]); n["way"][0], n["way"][1] = him.x + (him.l[him.neck] + him.r[him.neck]) / 2, him.y + (him.top + him.neck) / 2; return r


def wild(r, him):                                                             # planted: one way goes far round
    v = r["names"][2]["way"]; v[2] += .6 * (v[5] - v[1]) + 200; return r


PARTS = {"places": places, "ways": ways, "patch": patch}
BREAK = {"places": in_head, "ways": wild, "patch": "the pointer never leaves"}
WANT = {"places": "inside the head", "ways": "a bend of", "patch": "not whole again|loses grains elsewhere"}
arg = lambda n, d: sys.argv[sys.argv.index(n) + 1] if n in sys.argv else d
only, AT, SHOTS, NAMES = arg("--only", ",".join(PARTS)).split(","), arg("--at", ""), arg("--shots", None), [int(v) for v in arg("--names", "1,5,6,10").split(",")]
if __name__ == "__main__":
    with sync_playwright() as pw:
        b, at = pw.chromium.launch(args=ARGS, ignore_default_args=["--hide-scrollbars"]), serve(sys.argv[1])
        for name in only:
            if "--selftest" not in sys.argv: PARTS[name](b, at); continue
            PARTS[name](b, at, BREAK[name]); found = all(any(x.startswith(name) and v in x for x in bad) for v in WANT[name].split("|")); bad[:] = [x for x in bad if x.startswith("missed ")]; done += 1
            print("  broken on purpose:", name, "found" if found else "NOT FOUND", flush=True)
            if not found: bad.append(f"missed {name}")
        b.close()
    print(f"H12 PROBLEMS {len(bad)}" if bad else f"H12 OK {done} checks"); sys.exit(bool(bad))
