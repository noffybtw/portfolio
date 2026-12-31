"""check_h13.py <folder with a build> [--only part,part] [--at "dark 1440,light 390"] [--names 1,5,6,10] [--shots DIR] [--selftest]: the patch that is drawn out of him grows, soft as sprayed, and closes again.

  growth    the picture with the stream against the picture at rest, how much of the arm (its outer quarter from the neck to the lowest place) has changed (where he is as black as the place behind him the changes round it count): at most 2 % after 0.4 s, 2.5 to 5.5 % after 3 s, 6.5 to 9 % after 8 s
  edge      after 8 s: how much of him is missing at every pixel (0 = he, 1 = only the place behind him), softened by 2 px as an eye does; the way from the line of 10 % to the nearest place with 90 % is at least 8 px at 1440 (half of the
            pixels of that line have it; 5 px on a phone), and the line of 50 % is no circle: its distance from the middle changes by at least 12 % (where the soft rim is wider than .6 of that distance there is no line at all, and its shape cannot be seen: a small patch on a phone)
  whole     on the page as a visitor has it (nothing frozen, only its clock counts pictures, 20 in a second, so that a slow server changes nothing): it grows from 0.4 to 3 to 6 s, never over the limit, and 1.5 s after the pointer has left he is whole; the next name begins while the last one closes
  words     every agent: his line of words (beside the name or over the button) lies on no name, no button, no text, not on him and inside the window; ten names stand in every window, none on another one, on his head, the headline or a button, each sign has its room
growth and edge use frozen pictures (?loose=0&held=<seconds>), whole uses the page as a visitor has it. Start it through slot.sh, one part and one or two views in one call. --selftest breaks each part, every broken part has to fail.
Last line: H13 OK n checks or H13 PROBLEMS n. Exit 1 on problems."""
import io, sys
import numpy as np
from PIL import Image
from playwright.sync_api import TimeoutError as Late, sync_playwright
import check_h12 as T

bad, done = [], 0
VIEWS = [("dark", 1440, 900), ("light", 1440, 900), ("dark", 390, 844), ("light", 390, 844)]
WIDE = [(360, 740), (390, 844), (430, 932), (768, 1024), (1024, 768), (1280, 720), (1440, 900), (1920, 907), (1920, 1080)]
HIDE = ".site-header, .read, .agents, .meet, .ask, [class*=ask-], .hero-copy, .hero-bottom, .cursor, .pv { opacity: 0 !important; }"
LIMITS = {.4: (.0005, .02), 3: (.025, .055), 8: (.065, .09)}


def ok(good, what):
    global done
    done += 1
    if not good: bad.append(what); print("  BAD", what, flush=True)


T.ok = ok


def views(broken): return [v for v in (VIEWS[:1] if broken and not T.AT else VIEWS) if not T.AT or f"{v[0]} {v[1]}" in T.AT.split(",")]
def grab(p): return np.asarray(Image.open(io.BytesIO(p.screenshot())).convert("RGB"), float)


def start(b, url, theme, w, h, more):
    p = T.page(b, w, h); p.goto(f"{url}/?theme={theme}&grains=keep&agents=1{more}"); p.add_style_tag(content=HIDE)
    p.wait_for_function("document.querySelector('.hero').classList.contains('him') && document.querySelector('canvas.dust') && document.querySelector('.hero').classList.contains('is-open')", timeout=90000)
    if w < 900: p.evaluate("document.querySelector('.hero-photo').scrollIntoView({ block: 'start', behavior: 'instant' })")
    p.wait_for_timeout(1300); p.evaluate(T.REST, 0); p.wait_for_timeout(300); p.evaluate(T.RUN, 1.2); return p


class Arm:                                                                    # where he is in the window and which part of him is the arm of a name
    def __init__(self, theme, w, h, r):
        self.him = him = T.Him(theme, r, w <= 600); self.r = r; H = np.zeros((h, w), bool); y, x = np.nonzero(him.m); x, y = x + round(him.x), y + round(him.y); on = (x >= 0) & (x < w) & (y >= 0) & (y < min(h, r["low"])); H[y[on], x[on]] = True; self.H = H; self.Y, self.X = np.mgrid[:h, :w]

    def of(self, n):
        him, r = self.him, self.r; side = np.array([v + him.x for v in (him.l if n["left"] else him.r)]); row = np.clip(self.Y - round(him.y), 0, len(side) - 1).astype(int); hand = max(o["way"][1] for o in r["names"] if o["way"] and o["left"] == n["left"]) + .05 * him.seen
        return self.H & (self.Y - him.y > him.neck) & (self.Y < hand) & (np.abs(self.X - side[row]) < him.most / 4)


def share(a, rest, m, seen):                                                  # changed pixels of the arm. Where he is as black as the place behind him (trousers before a hedge at night) nobody sees him go: there the share of the places round it counts
    y, x = np.nonzero(m); c = (slice(max(0, y.min() - 8), y.max() + 9), slice(max(0, x.min() - 8), x.max() + 9)); d, s, m = (np.abs(a - rest).max(2) > 12)[c], seen[c], m[c]
    near = blur((d & s).astype(float), 3.) / np.maximum(blur(s.astype(float), 3.), .05); return float((np.where(s, d, np.maximum(d, near)) * m).sum() / m.sum())


def growth(b, url, broken=None):
    for theme, w, h in views(broken):
        p = start(b, url, theme, w, h, "&loose=1"); empty = grab(p); p.context.close()
        p = start(b, url, theme, w, h, "&loose=0"); rest = grab(p); r = p.evaluate(T.READ); arm = Arm(theme, w, h, r); out = {}; seen = np.abs(rest - empty).max(2) > 16
        for s, (low, high) in LIMITS.items():
            p.evaluate("s => YK.params.set('held', s)", 8 if broken else s); out[s] = []
            for i in T.NAMES:
                p.evaluate("i => { document.querySelectorAll('#agents li button')[i ? 0 : 1].click(); document.querySelectorAll('#agents li button')[i].click(); }", i - 1); p.evaluate(T.RUN, .5); a = grab(p); m = arm.of(r["names"][i - 1]); v = share(a, rest, m, seen); out[s].append(v)
                if T.SHOTS: Image.fromarray(a.astype("uint8")).save(f"{T.SHOTS}/growth-{theme}-{w}-{i}-{s}.png")
                ok(low <= v <= high, f"growth: {theme} {w}: name {i} after {s} s: {100 * v:.1f} % of the arm, wanted {100 * low:.1f} to {100 * high:.1f}")
        print(f"  growth {theme:5} {w}: " + ", ".join(f"after {s} s {' '.join(f'{100 * v:.1f}' for v in q)} %" for s, q in out.items()) + f" (names {T.NAMES})", flush=True); p.context.close()


def blur(a, s):                                                                # a plain gaussian, no other library needed
    k = np.exp(-.5 * (np.arange(-3 * int(np.ceil(s)), 3 * int(np.ceil(s)) + 1) / s) ** 2); k /= k.sum()
    for axis in (0, 1): a = np.apply_along_axis(lambda v: np.convolve(v, k, "same"), axis, a)
    return a


def edge(b, url, broken=None):
    for theme, w, h in views(broken):
        p = start(b, url, theme, w, h, "&loose=1"); empty = grab(p); p.context.close()
        p = start(b, url, theme, w, h, "&loose=0&held=8"); rest = grab(p); r = p.evaluate(T.READ); arm = Arm(theme, w, h, r); D = rest - empty; size = np.sqrt((D ** 2).sum(2))
        for i in T.NAMES:
            n = r["names"][i - 1]; p.evaluate("i => { document.querySelectorAll('#agents li button')[i ? 0 : 1].click(); document.querySelectorAll('#agents li button')[i].click(); }", i - 1); p.evaluate(T.RUN, .5); a = grab(p); cx, cy = n["way"][:2]
            R = int(arm.him.seen * .16); y0, x0 = max(0, int(cy) - R), max(0, int(cx) - R); cut = (slice(y0, int(cy) + R), slice(x0, int(cx) + R)); H = arm.H[cut]
            if broken: yy, xx = np.mgrid[cut]; q = np.hypot(xx - cx - (12 if n["left"] else -12), yy - cy) < 14; a[cut] = np.where(q[..., None], empty[cut], rest[cut])      # planted: a round hole with a sharp line
            use = H & (size[cut] > 14); loss = np.clip(((rest - a) * D).sum(2)[cut] / np.maximum(size[cut] ** 2, 1), 0, 1) * use; weight = blur(use.astype(float), 2.); L = np.where(use, blur(loss, 2.) / np.maximum(weight, .05), 0)
            top = np.quantile(L[L > .1], .97) if (L > .1).sum() > 20 else 1.; L = L / top; ten, half, most = L >= .1, L >= .5, L >= .9
            rim = ten & ~(np.roll(ten, 1, 0) & np.roll(ten, -1, 0) & np.roll(ten, 1, 1) & np.roll(ten, -1, 1)) & np.roll(H, 2, 0) & np.roll(H, -2, 0) & np.roll(H, 2, 1) & np.roll(H, -2, 1)      # the line of 10 %, where it lies in him and not on his own outline
            ry, rx = np.nonzero(rim); my, mx = np.nonzero(most); d = np.array([np.hypot(my - y, mx - x).min() for y, x in zip(ry, rx)]) if len(my) and len(ry) else np.zeros(1); band = float(np.median(d))
            hy, hx = np.nonzero(half & ~(np.roll(half, 1, 0) & np.roll(half, -1, 0) & np.roll(half, 1, 1) & np.roll(half, -1, 1)) & np.roll(H, 2, 0) & np.roll(H, -2, 0) & np.roll(H, 2, 1) & np.roll(H, -2, 1)); qy, qx = np.nonzero(half); c = (qy.mean(), qx.mean()) if len(qy) else (0, 0); f = np.hypot(hy - c[0], hx - c[1]) if len(hy) else np.ones(1); rough, far = float(f.std() / f.mean()), float(f.mean()) if len(hy) else 1e9
            if T.SHOTS: Image.fromarray(np.hstack([rest[cut], a[cut], np.repeat(np.clip(L, 0, 1)[..., None] * 255, 3, 2)]).astype("uint8")).save(f"{T.SHOTS}/edge-{theme}-{w}-{i}.png")
            print(f"  edge {theme:5} {w} name {i}: from 10 % to 90 % {band:.1f} px, the line of 50 % lies {far:.1f} px from its middle and is {100 * rough:.0f} % uneven, {100 * top:.0f} % missing at most", flush=True)
            ok(band >= (8 if w > 900 else 5), f"edge: {theme} {w}: name {i}: a hard edge, {band:.1f} px"); ok(rough >= .12 or band >= .6 * far, f"edge: {theme} {w}: name {i}: a round line, {100 * rough:.0f} % uneven, {far:.1f} px from its middle")
        p.context.close()


# the pictures of the page stop while the test takes its own: the clock of the patch stands still with them
GATE = """(() => { const raf = window.requestAnimationFrame.bind(window), clock = performance.now.bind(performance); let v = null, q = []; performance.now = () => v == null ? clock() : v;
  window.requestAnimationFrame = f => v == null ? raf(t => v == null ? f(t) : q.push(f)) : q.push(f); window.__stop = () => { v = clock(); };                 // from here on the page has a clock of its own: 50 ms from picture to picture, however long the server draws at one
  window.__go = n => new Promise(ok => { const turn = () => { if (!n--) return ok(); v += 50; const a = q; q = []; a.forEach(f => f(v)); raf(turn); }; raf(turn); }); })()"""
AFTER = """async ([s, i]) => { const e = document.querySelectorAll('#agents li')[Math.abs(i) - 1]; if (i > 0) e.querySelector('button').click(); else if (i < 0) { e.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' })); await new Promise(ok => setTimeout(ok, 400)); }
  await window.__go(Math.round(s * 20)); return s }"""                       # a pointer that has left: the page first waits 0.22 s whether it comes back


def whole(b, url, broken=None):
    for theme, w, h in views(broken):
        c = b.new_context(viewport={"width": w, "height": h}); c.add_init_script(GATE); T_page = T.page; T.page = lambda *a, **k: c.new_page()
        p = start(b, url, theme, w, h, ""); T.page = T_page; p.set_default_timeout(90000); p.wait_for_timeout(1500); p.evaluate("window.__stop()"); p.evaluate("window.__go(2)"); rest = grab(p); r = p.evaluate(T.READ); arm = Arm(theme, w, h, r); i = T.NAMES[0]; m = arm.of(r["names"][i - 1]); share = lambda a: float((np.abs(a - rest).max(2)[m] > 12).mean()); out, t = [], 0
        for s, more in ((.5, .5), (3, 2.5), (6.5, 3.5)): t += p.evaluate(AFTER, [more, i if s == .5 else 0]); out.append((t, share(grab(p))))
        ok(out[0][1] < out[1][1] < out[2][1], f"whole: {theme} {w}: it does not grow {out}"); ok(out[2][1] <= .09 and out[2][1] >= .055, f"whole: {theme} {w}: {100 * out[2][1]:.1f} % at the end")
        j = 6 if i != 6 else 1; p.evaluate(AFTER, [.35, j]); a = grab(p); one, two = share(a), float((np.abs(a - rest).max(2)[arm.of(r["names"][j - 1])] > 12).mean()); ok(0 < one < out[2][1] and two > 0, f"whole: {theme} {w}: the old patch {100 * one:.1f} %, the new one {100 * two:.1f} %")
        p.evaluate(AFTER, [1.5, 0 if broken else -j]); last = np.abs(grab(p) - rest).max(2) * arm.H; left = int((last > 24).sum())
        print(f"  whole {theme:5} {w}: " + ", ".join(f"after {t:.1f} s {100 * v:.1f} %" for t, v in out) + f"; the next name after 0.35 s: the old patch {100 * one:.1f} %, the new one {100 * two:.1f} %; 1.5 s after the pointer has left {left} px differ", flush=True)
        ok(left <= 8, f"whole: {theme} {w}: he is not whole again ({left} px)"); c.close()


STAND = """() => { const box = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, text = e => { const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()].filter(r => r.width > 1).map(r => [r.left, r.top, r.right, r.bottom]); };
  const s = [...document.querySelectorAll('.shot')].find(e => e.offsetWidth), z = s.getBoundingClientRect(), k = z.width / s.offsetWidth, q = document.querySelector('.hero').getBoundingClientRect();
  return { all: document.querySelectorAll('#agents li').length, hero: [q.left, q.top, q.right, q.bottom], words: ['.hero h1', '.hero-lead'].flatMap(c => text(document.querySelector(c))).concat([...document.querySelectorAll('.hero-actions a, .meet-btn, .pause')].map(box), text(document.querySelector('.status')), text(document.querySelector('.local'))),
    names: [...document.querySelectorAll('#agents li')].filter(l => !l.hidden).map(l => ({ name: l.querySelector('b').textContent, near: !!l.near, letters: text(l.querySelector('b'))[0], end: l.way ? [z.left + l.way[4] * k, z.top + l.way[5] * k] : null })) }; }"""
LINE = """i => { const l = [...document.querySelectorAll('#agents li')].filter(l => !l.hidden)[i]; l.querySelector('button').click(); const e = l.near ? l.querySelector('span') : document.querySelector('.meet-cap'), g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()].filter(r => r.width > 1).map(r => [r.left, r.top, r.right, r.bottom]); }"""


def words(b, url, broken=None):
    p = T.page(b, 1440, 900, reduced_motion="reduce"); over = lambda a, c, m=0: a[0] < c[2] + m and a[2] > c[0] - m and a[1] < c[3] + m and a[3] > c[1] - m
    for theme, w, h in ([("light", 1440, 900)] if broken else [(t, *v) for t in ("dark", "light") for v in WIDE if not T.AT or f"{t} {v[0]}" in T.AT.split(",") or f"{t} {v[0]}x{v[1]}" in T.AT.split(",")]):
        for lang in ("", "cs/"):
            p.set_viewport_size({"width": w, "height": h}); p.goto(f"{url}/{lang}?theme={theme}&agents=1"); p.add_style_tag(content=".read, .ask, [class*=ask-], .local { display: none !important; }"); p.evaluate("document.fonts.ready"); p.wait_for_timeout(700)
            if broken: p.add_style_tag(content=".agents li { margin-left: -60px; } .js .agents li span { width: 420px !important; }")
            if w <= 900: p.evaluate("document.querySelector('.hero-photo').scrollIntoView({ block: 'start', behavior: 'instant' })")
            try: p.wait_for_function("() => { const l = [...document.querySelectorAll('#agents li')]; return l.length && l.every(e => e.hidden || e.at && e.way); }", timeout=30000)      # on a loaded machine the names stood nowhere yet after 0.7 s: thirty false faults (31.12.2026)
            except Late: ok(False, f"words: {theme} {w}x{h} {lang[:2] or 'en'}: the names never found their places"); continue
            v = p.evaluate(STAND); him = T.Him(theme, p.evaluate(T.READ), w <= 600); N = v["names"]; what = f"words: {theme} {w}x{h} {lang[:2] or 'en'}"; near = 0; M = 12 if w <= 900 else 16
            ok(len(N) == v["all"], f"{what}: {len(N)} names of {v['all']}")
            for i, n in enumerate(N):
                q = n["letters"]; others = [o for o in N if o is not n]
                hit = [o["name"] for o in others if over(q, o["letters"])] + (["a text or a button"] if any(over(q, t) for t in v["words"]) else []) + (["his head"] if any(him.head(x, y) for x in np.linspace(q[0], q[2], 9) for y in (q[1] + 5, q[3] - 5)) else []); ok(not hit, f"{what}: {n['name']} lies on {hit}")
                ok(q[0] >= 4 and q[2] <= w - 4 and q[1] >= v["hero"][1] and q[3] <= v["hero"][3], f"{what}: {n['name']} leaves the window")
                x, y = n["end"] or (0, 0); sign = (x - M, y - M, x + M, y + M); hit = [o["name"] for o in N if over(sign, (o["letters"][0], o["letters"][1] + 6, o["letters"][2], o["letters"][3] - 5))] + (["a text or a button"] if any(over(sign, t) for t in v["words"]) else []) + (["his head"] if any(him.head(x + dx, y + dy) for dx in (-M, 0, M) for dy in (-M, 0, M)) else []); ok(not hit, f"{what}: the sign of {n['name']} lies on {hit}")
            for i, n in enumerate(N):
                L = p.evaluate(LINE, i); near += n["near"]; ok(bool(L), f"{what}: {n['name']} has no words")
                for q in L:
                    hit = [o["name"] for o in N if over(q, (o["letters"][0], o["letters"][1] + 5, o["letters"][2], o["letters"][3] - 5))] + (["a text or a button"] if any(over(q, t) for t in v["words"]) else [])
                    if w > 900: hit += ["him"] if any(0 <= int(y - him.y) < len(him.m) and 0 <= int(x - him.x) < him.m.shape[1] and him.m[int(y - him.y), int(x - him.x)] for x in np.linspace(q[0], q[2], 12) for y in np.linspace(q[1] + 3, q[3] - 3, 4)) else []
                    ok(not hit, f"{what}: the words of {n['name']} lie on {hit}"); ok(q[0] >= 4 and q[2] <= w - 4, f"{what}: the words of {n['name']} leave the window")
            print(f"  {what}: {len(N)} names, {near} lines beside their name, the others over the button", flush=True)
    p.context.close()


PARTS = {"growth": growth, "edge": edge, "whole": whole, "words": words}
WANT = {"growth": "after 0.4 s", "edge": "a hard edge|a round line", "whole": "not whole again", "words": "lies on|the words of"}
if __name__ == "__main__":
    only = T.arg("--only", ",".join(PARTS)).split(",")
    with sync_playwright() as pw:
        b, at = pw.chromium.launch(args=T.ARGS, ignore_default_args=["--hide-scrollbars"]), T.serve(sys.argv[1])
        for name in only:
            if "--selftest" not in sys.argv: PARTS[name](b, at); continue
            PARTS[name](b, at, True); found = all(any(x.startswith(name) and v in x for x in bad) for v in WANT[name].split("|")); bad[:] = [x for x in bad if x.startswith("missed ")]
            print("  broken on purpose:", name, "found" if found else "NOT FOUND", flush=True)
            if not found: bad.append(f"missed {name}")
        b.close()
    print(f"H13 PROBLEMS {len(bad)}" if bad else f"H13 OK {done} checks"); sys.exit(bool(bad))
