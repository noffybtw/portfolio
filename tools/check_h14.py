"""check_h14.py <folder with a build> [--set desk|phone] [--at "dark 1920x945,light 1440x900"] [--theme dark] [--table] [--selftest]: all ten names of the first screen follow one pattern.

  sign      the sign of a name stands over that name: its middle between the two ends of the name, its lower edge over the letters, clear of the header (on a phone: inside the photo); the stream ends in it
  text      the sign stands on no line of the headline, the lead and the living line and on no button (computer; found late on 27.12.2026: Czech, light, 1440 x 900)
  words     the line of words lies on none of them and on no word of the bottom line (27.12.2026: light, 1280 x 720, the words of Research on the clock)
  frame     the line of words keeps its distance from the frame that the pointer draws round the name (8 px wider on both sides, 2 px higher, it leans after the mouse): at least 7 px under it, 14 px beside it
  next      the line of words stands at least 10 px from the letters of every other name
  pair      the first name of each side stands at the crown: both at one height (16 px), none of the others higher, both on their own side of his head
  all       ten names stand, each has its line beside it or over the button (on a phone always over the button), no way crosses the letters of a name or another way, none is bent by more than a quarter of its length
Only where things stand, without grains. One browser, eight pages at once; start it through slot.sh. --selftest puts the sign beside the first pair and the words at the frame: both have to be found.
Last line: H14 OK n checks or H14 PROBLEMS n. Exit 1 on problems."""
import asyncio, functools, http.server, sys, threading
import numpy as np
from playwright.async_api import async_playwright

SIZES = [(1024, 768), (1081, 768), (1280, 600), (1280, 720), (1366, 650), (1366, 768), (1440, 780), (1440, 900), (1536, 730), (1680, 930), (1920, 945), (1920, 1080), (2560, 1300), (3440, 1300)]
PHONES = [(360, 740), (375, 667), (390, 844), (412, 915), (430, 932), (600, 900), (700, 900), (768, 1024), (820, 1180), (900, 1200)]
arg = lambda n, d="": sys.argv[sys.argv.index(n) + 1] if n in sys.argv else d
SIZES = {"desk": SIZES, "phone": PHONES}.get(arg("--set"), SIZES + PHONES); AT, TABLE, BREAK, THEMES = arg("--at"), "--table" in sys.argv, "--selftest" in sys.argv, arg("--theme", "dark,light").split(",")
bad, done, near = [], 0, {}


def ok(good, what):
    global done
    done += 1
    if not good: bad.append(what)
    if not good and not BREAK: print("  BAD", what, flush=True)


READ = """() => { const s = [...document.querySelectorAll('.shot')].find(e => e.offsetWidth), z = s.getBoundingClientRect(), k = z.width / s.offsetWidth, R = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, T = e => { const g = document.createRange(); g.selectNodeContents(e); const q = [...g.getClientRects()].filter(r => r.width > 1); return [Math.min(...q.map(r => r.left)), Math.min(...q.map(r => r.top)), Math.max(...q.map(r => r.right)), Math.max(...q.map(r => r.bottom))]; };
  const m = s.dataset.him.split(' ').map(Number); return { text: ['.hero h1', '.hero-lead'].flatMap(c => { const g = document.createRange(); g.selectNodeContents(document.querySelector(c)); return [...g.getClientRects()].filter(r => r.width > 1).map(r => [r.left, r.top + r.height * .12, r.right, r.bottom - r.height * .12]); }).concat([...document.querySelectorAll('.hero-live, .hero-actions a')].map(R)), foot: [...document.querySelectorAll('.hero-bottom > *')].filter(e => e.offsetWidth).map(R), all: document.querySelectorAll('#agents li').length, bar: Math.max(document.querySelector('.site-header').getBoundingClientRect().bottom, document.querySelector('.hero-photo').getBoundingClientRect().top), narrow: innerWidth <= 900, cx: z.left + z.width * m[4], names: [...document.querySelectorAll('#agents li')].filter(l => !l.hidden).map(l => ({ n: l.querySelector('b').textContent, left: l.classList.contains('left'), box: R(l.querySelector('.who')), word: T(l.querySelector('b')), way: l.way ? l.way.slice(0, 6).map((q, j) => (j % 2 ? z.top : z.left) + q * k) : null, job: l.near ? T(l.querySelector('span')) : null })) }; }"""


def curve(v, n=60): e = np.linspace(0, 1, n)[:, None]; q = np.array(v).reshape(3, 2); return (1 - e) ** 2 * q[0] + 2 * e * (1 - e) * q[1] + e * e * q[2]


def cross(a, b):
    d = lambda p, q, r: (q[0] - p[0]) * (r[..., 1] - p[1]) - (q[1] - p[1]) * (r[..., 0] - p[0])
    for i in range(1, len(a)):
        s = d(a[i - 1], a[i], b); hit = np.flatnonzero(s[1:] * s[:-1] < 0) + 1
        if any(d(b[j - 1], b[j], a[i - 1]) * d(b[j - 1], b[j], a[i]) < 0 for j in hit): return True
    return False


def judge(what, v):
    N = v["names"]; M = 12 if v["narrow"] else 16; ok(len(N) == v["all"] == 10 and all(n["way"] for n in N), f"all: {what}: {len(N)} names of {v['all']}")
    if BREAK:
        for n in (N[0], N[5]): n["way"][4:6] = [v["cx"], (n["box"][1] + n["box"][3]) / 2]; w = n["job"] and n["job"][2] - n["job"][0] or 200; n["job"] = [n["box"][0] - 10 - w, n["box"][1], n["box"][0] - 10, n["box"][3]] if n["left"] else [n["box"][2] + 10, n["box"][1], n["box"][2] + 10 + w, n["box"][3]]
    C = [curve(n["way"]) for n in N]; bends = []
    for n, c in zip(N, C):
        x, y = n["way"][4:6]; b, w = n["box"], n["word"]
        ok(b[0] <= x <= b[2] and y + M <= w[1] + 6 and y - M >= v["bar"] - 4, f"sign: {what}: {n['n']}: the sign stands at {x:.0f}, {y:.0f}, the name at {[round(q) for q in b]}, the header ends at {v['bar']:.0f}")
        if not v["narrow"]: hit = [q for q in v["text"] if x - M < q[2] and x + M > q[0] and y - M < q[3] and y + M > q[1]]; ok(not hit, f"text: {what}: the sign of {n['n']} at {x:.0f}, {y:.0f} stands on {[[round(e) for e in q] for q in hit[:2]]}")
        if n["job"]:
            j = n["job"]; lean = (b[2] - b[0]) / 2 * .04; f = [b[0] - 8 - lean, b[1] - 2 - 1.4, b[2] + 8 + lean, b[3] + 2 + 1.4]; side, under = max(f[0] - j[2], j[0] - f[2]), max(j[1] - f[3], f[1] - j[3]); ok(side >= 14 or under >= 7, f"frame: {what}: {n['n']}: the words stand {side:.0f} px beside and {under:.0f} px under the frame")
            lies = [q for q in v["text"] + v["foot"] if j[0] < q[2] and j[2] > q[0] and j[1] < q[3] and j[3] > q[1]]; ok(not lies, f"words: {what}: the words of {n['n']} at {[round(q) for q in j]} lie on {[[round(e) for e in q] for q in lies[:2]]}")
            for o in N:
                if o is n: continue
                q = o["word"]; gap = max(q[0] - j[2], j[0] - q[2], q[1] - j[3], j[1] - q[3]); ok(gap >= 10, f"next: {what}: the words of {n['n']} end {gap:.0f} px from the name {o['n']}")
        d = c[-1] - c[0]; L = np.hypot(*d); bend = np.abs((c[:, 0] - c[0, 0]) * d[1] - (c[:, 1] - c[0, 1]) * d[0]).max() / L / L; bends.append(bend); ok(bend <= .25, f"all: {what}: the way of {n['n']} is bent by {100 * bend:.0f} %")
        over = [o["n"] for o in N if np.any((c[:, 0] > o["word"][0]) & (c[:, 0] < o["word"][2]) & (c[:, 1] > o["word"][1] + 6) & (c[:, 1] < o["word"][3] - 5))]; ok(not over, f"all: {what}: the way of {n['n']} runs over {over}")
    meet = [(N[i]["n"], N[j]["n"]) for i in range(len(N)) for j in range(i) if cross(C[i], C[j])]; ok(not meet, f"all: {what}: ways cross {meet}")
    if v["narrow"]: v["cx"] = (C[0][0][0] + C[5][0][0]) / 2          # on a phone the photo is zoomed: the middle between his shoulders
    a, b = N[0], N[5] if len(N) > 5 else N[-1]; ya, yb = a["box"][1], b["box"][1]
    ok(abs(ya - yb) <= 16 and min(ya, yb) <= min(n["box"][1] for n in N) and a["box"][2] < v["cx"] < b["box"][0], f"pair: {what}: {a['n']} at {ya:.0f}, {b['n']} at {yb:.0f}, his middle {v['cx']:.0f}, {a['box'][2]:.0f} and {b['box'][0]:.0f}")
    near[what] = sum(bool(n["job"]) for n in N)
    if TABLE: print(f"  {what:22} lines at the names {near[what]:2}, widest bend {100 * max(bends):.0f} %, " + "; ".join(f"{n['n']} {n['box'][0]:.0f}-{n['box'][2]:.0f} y {n['box'][1]:.0f}{'' if n['job'] else ' (button)' }" for n in N[:2] + N[5:7]), flush=True)


async def main():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=sys.argv[1])); threading.Thread(target=s.serve_forever, daemon=True).start(); url = f"http://127.0.0.1:{s.server_port}"
    async with async_playwright() as pw:
        b = await pw.chromium.launch(ignore_default_args=["--hide-scrollbars"])

        async def one(theme, lang, part):
            c = await b.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce"); p = await c.new_page(); p.set_default_timeout(60000); p.on("pageerror", lambda e: ok(False, f"script error {e}"))
            await p.add_init_script("if (innerWidth <= 900) new MutationObserver((_, o) => { if (document.head) { o.disconnect(); const s = document.createElement('style'); s.textContent = '::-webkit-scrollbar { display: none }'; document.head.append(s); } }).observe(document, { childList: true, subtree: true })")          # a phone has no bar that takes 15 px
            for w, h in SIZES[part::2] if not BREAK else [(390, 844) if arg("--set") == "phone" else (1440, 900)]:
                if AT and f"{theme} {w}x{h}" not in AT.split(","): continue
                await p.set_viewport_size({"width": w, "height": h}); await p.goto(f"{url}/{lang}?theme={theme}&agents=1"); await p.add_style_tag(content=".read, .ask-at { display: none !important; }"); old = None
                for _ in range(20):
                    await p.wait_for_timeout(200); v = await p.evaluate("document.querySelector('.hero').classList.contains('is-open')") and await p.evaluate(READ)
                    if v and v == old: break
                    old = v
                judge(f"{theme} {w}x{h} {lang[:2] or 'en'}", v)
            await c.close()
        await asyncio.gather(*(one(t, l, i) for t in THEMES for l in ("", "cs/") for i in ((0, 1) if not BREAK else (0,)))); await b.close()


asyncio.run(main())
if BREAK:
    want = [k for k in (("sign:",) if arg("--set") == "phone" else ("sign:", "frame:")) if not any(x.startswith(k) and "Coordinator" in x or x.startswith(k) and "Koordin" in x for x in bad)]; print(f"H14 {'OK' if not want else 'PROBLEMS'}: broken on purpose, not found: {want or 'nothing'} ({len(bad)} faults seen)"); sys.exit(bool(want))
print("  lines at the names:", ", ".join(f"{k} {v}" for k, v in sorted(near.items()) if v < 10 and int(k.split()[1].split("x")[0]) > 900) or "ten everywhere"); print(f"H14 PROBLEMS {len(bad)}" if bad else f"H14 OK {done} checks"); sys.exit(bool(bad))
