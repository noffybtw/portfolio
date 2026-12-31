#!/usr/bin/env python3
"""check_l14.py <folder with a build> [--only cases,roll,place,light,voices] [--width 1440,390] [--theme light] [--selftest]: the living line of the first screen and the reviews inside the project Subtitle Translator.

cases   every answer of /api/pulse.json has its sentence, English and Czech: fresh, just now, 59 min, hours, one run, thousands, old, yesterday, nothing today, an unfinished yesterday, two days old, switched off, broken, strange, missing; the same sentence once for a screen reader, no aria-live; time goes on without a new answer, a new answer is asked for after a minute; no numbers after good ones and the line goes at once and comes back with them; a place without the file is asked once, a server in trouble less and less often
roll    the line waits for the end of the opening, the figure stands at n - 1 and rolls once to n, a higher number rolls the same way, with "Pause motion" and with reduced motion it simply stands there
place   360, 390, 768, 1024, 1440, 1920: the buttons, the photo and "Meet the agents" stand at the same place without and with the line; one line on a computer, two on a phone and in a narrow desktop window (900 to 1199 px) as soon as the sentence has its second half; clear of him, of the buttons and of the names round him
light   4.5 : 1 at least on what really lies behind the letters, both photos
voices  the three reviews word for word, both languages, on the page and in the window right after the first block, two columns and one, contrast; nowhere else, not in the home page either
The clock of the page is put forward for all this, nothing waits a real minute. Start it through slot.sh, the parts one or two in a call. --selftest plants faults in every part named and has to find each of them.
Last line: L14 OK n checks or L14 PROBLEMS n. Exit 1 on problems."""
import datetime, functools, http.server, io, json, os, pathlib, re, sys, threading
from zoneinfo import ZoneInfo
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

PORT, UTC = int(os.environ.get("PORT14", 8798)), datetime.timezone.utc      # PORT14: two parts side by side
arg = lambda n, d="": sys.argv[sys.argv.index(n) + 1] if n in sys.argv else d
bad, done, want, SELF = [], 0, [], "--selftest" in sys.argv
plain = lambda s: re.sub(r"\s+", " ", (s or "").replace(" ", " ").replace("⁠", "")).strip()
SIZES = [(360, 740), (390, 844), (768, 1024), (1024, 768), (1440, 900), (1920, 907)]
WIDTHS = [int(x) for x in arg("--width").split(",") if x]
STORE = "https://chromewebstore.google.com/detail/subtitle-translator-trans/floomboamhlmkalghefpabefhciknllf/reviews"
# as they stood in the store on 30.12.2026 (two of them translated, the note says so): written here a second time on purpose, a slip in content/ is found
VOICES = {"en": ["“Really useful extension for learning English while watching movies and TV shows. I like that you can translate words without switching tabs and save them for later. …”", "Vlad B., 29 November 2026", "“Hello! Thank you for the extension! Could it be made to work with the subtitles on BBC iPlayer?”", "Stanislav, 14 October 2026", "My answer: added in version 1.20.0, still a beta.", "“Thank you so much, OH MY GOD, you're a lifesaver!”", "Vlada I., 3 October 2026"],
          "cs": ["„Opravdu užitečné rozšíření k učení angličtiny při sledování filmů a seriálů. Líbí se mi, že slova můžu překládat bez přepínání karet a ukládat si je na později. …“", "Vlad B., 29. listopadu 2026", "„Dobrý den! Děkuji za rozšíření! Šlo by, aby fungovalo i s titulky na BBC iPlayeru?“", "Stanislav, 14. října 2026", "Moje odpověď: přidáno ve verzi 1.20.0, zatím jako beta.", "„Obrovské díky, BOŽEEE, vy jste zachránce!“", "Vlada I., 3. října 2026"]}
NOTE = {"en": "Stanislav and Vlada wrote in Russian, I translated their words.", "cs": "Vlad psal anglicky, Stanislav a Vlada rusky. Přeložil jsem to já."}
HEAD = {"en": ("What people write", "All reviews in the Chrome Web Store"), "cs": ("Co lidé píší", "Všechny recenze v Chrome Web Store")}
CLOCK = """window.__add = window.__ticks = window.__wait = 0; { const n = Date.now.bind(Date), s = window.setInterval.bind(window), f = window.fetch.bind(window), end = () => setTimeout(() => { __wait--; }, 40); Date.now = () => n() + window.__add;
  window.setInterval = (g, ms, ...a) => ms === 15000 ? s(() => { g(); __ticks++; }, 60) : s(g, ms, ...a); window.fetch = (u, o) => { if (!/pulse/.test(u)) return f(u, o); __wait++; const p = f(u, o); p.then(r => r.clone().text()).then(end, end); return p; }; }"""
SETTLED = "n => __ticks > n + 1 && !__wait"
LINE = "() => { const p = document.querySelector('.hero-live'), v = p.querySelector('.vh'), l = p.querySelector('.lv'); return [l ? l.innerText : '', v ? v.textContent : '', p.textContent.length]; }"


class Found(Exception):
    """the planted fault is found: the rest of the part is not needed"""


def found(): return all(any(x in y for y in bad) for x in want)


def ok(good, what):
    global done
    done += 1
    if not good:
        bad.append(what)
        print("  <-  ", what, flush=True)
        if want and found(): raise Found


def pulse(add=0, runs=152, day=0, last=250, at=10, **more):
    """an answer of the server: last and at in seconds before now, day in days"""
    now = datetime.datetime.now(UTC) + datetime.timedelta(seconds=add); z = lambda s: (now - datetime.timedelta(seconds=s)).strftime("%Y-%m-%dT%H:%M:%SZ")
    return {"day": (now.astimezone(ZoneInfo("Europe/Prague")).date() + datetime.timedelta(days=day)).isoformat(), "runs": runs, "yesterday": 265, "last": z(last), "at": z(at), **more}


class Site:
    """one page whose clock and whose answers are in our hands"""
    def __init__(self, b, w=1440, h=900, lang="en", theme="dark", style="", script="", js=None, still=True, motion_off=False):
        self.c = b.new_context(viewport={"width": w, "height": h}, reduced_motion="reduce" if still else "no-preference", **({"is_mobile": True, "has_touch": True} if w < 900 else {}))
        self.p = self.c.new_page(); self.p.set_default_timeout(40000); self.body, self.add, self.asked, self.wrong = "{}", 0, 0, []
        self.p.add_init_script(f"localStorage.setItem('yk-lang', '{lang}');" + ("localStorage.setItem('yk-motion', 'off');" if motion_off else "") + CLOCK + script); self.p.route("**/api/pulse.json", self.answer); self.style = style
        if js: self.p.route("**/js/home.js*", lambda r: r.fulfill(body=changed(js), content_type="text/javascript"))
        self.p.on("pageerror", lambda e: self.wrong.append(str(e)[:120])); self.p.on("console", lambda m: self.wrong.append(m.text[:120]) if m.type == "error" else None); self.w, self.lang, self.theme = w, lang, theme

    def answer(self, r):
        self.asked += 1
        if isinstance(self.body, int): r.fulfill(status=self.body, body="") if self.body else r.abort()      # 0: no connection
        else: r.fulfill(body=self.body, content_type="application/json")

    def open(self, body, query=""):
        self.body = body if isinstance(body, (int, str)) else json.dumps(body); self.add = 0
        self.p.goto(f"http://127.0.0.1:{PORT}/{'cs/' if self.lang == 'cs' else ''}?theme={self.theme}{query}", wait_until="load"); self.p.add_style_tag(content=".read, .ask-at { display: none !important; }" + self.style); self.p.evaluate("document.fonts.ready.then(() => 0)"); self.p.wait_for_function(SETTLED, arg=0); return self

    def later(self, seconds, body=None):
        """the clock goes on; with a body the next answer is this one"""
        if body is not None: self.body = body if isinstance(body, (int, str)) else json.dumps(body)
        self.add += seconds; n = self.asked; self.p.wait_for_function(SETTLED, arg=self.p.evaluate("s => { window.__add = s * 1000; return __ticks; }", self.add)); return self.asked - n

    def line(self): return [plain(x) if isinstance(x, str) else x for x in self.p.evaluate(LINE)]


def changed(js):
    s = (pathlib.Path(sys.argv[1]) / "js/home.js").read_text(encoding="utf-8")
    for a, b in js:
        if a not in s: raise SystemExit(f"L14 PROBLEMS: the fault cannot be planted, home.js has no {a!r}")
        s = s.replace(a, b)
    return s


def cases(b, **f):
    T = {"en": ("Today: {} runs so far", ", the last one ", "Yesterday: 265 runs"), "cs": ("Dnes zatím {} spuštění", ", poslední ", "Včera 265 spuštění")}
    for lang in ("en", "cs") if not SELF else ("en",):
        a, l, y = T[lang]; en = lang == "en"; s = Site(b, 1000, 600, lang=lang, **f); ago = lambda n, u: f"{n} {u} ago" if en else f"před {n} {u}"; big = "1,520" if en else "1 520"
        table = [("fresh", pulse, {}, a.format(152) + l + ago(4, "min")), ("just now", pulse, {"last": 20}, a.format(152) + l + ("just now" if en else "právě teď")), ("59 min", pulse, {"last": 59 * 60 + 20}, a.format(152) + l + ago(59, "min")), ("an hour", pulse, {"last": 60 * 60 + 20}, a.format(152) + l + ago(1, "h")),
                 ("many hours", pulse, {"last": 5 * 3600 + 900}, a.format(152) + l + ago(5, "h")), ("last in the future", pulse, {"last": -90}, a.format(152) + l + ("just now" if en else "právě teď")), ("one run", pulse, {"runs": 1}, a.format(1).replace("runs", "run") + l + ago(4, "min")), ("thousands", pulse, {"runs": 1520}, a.format(big) + l + ago(4, "min")),
                 ("old, 25 min", pulse, {"at": 25 * 60}, a.format(152)), ("last is missing", pulse, {"last": 250, "_del": "last"}, a.format(152)), ("last is no time", pulse, {"_set": ("last", "soon")}, a.format(152)), ("day is yesterday", pulse, {"runs": 265, "yesterday": 9, "day": -1, "at": 25 * 60}, y), ("an unfinished yesterday", pulse, {"runs": 265, "day": -1, "at": 35 * 60}, ""), ("nothing today yet", pulse, {"runs": 0}, y), ("nothing today, last is null", pulse, {"runs": 0, "_set": ("last", None)}, y), ("switched off", None, '{"runs":null}', ""), ("good again", pulse, {}, a.format(152) + l + ago(4, "min")),
                 ("nothing at all", pulse, {"runs": 0, "yesterday": 0}, ""), ("two days old", pulse, {"day": -2}, ""), ("a day that comes", pulse, {"day": 1}, ""), ("runs as a text", pulse, {"runs": "152"}, ""), ("runs with a tag", pulse, {"runs": "<b>1</b>"}, ""), ("half a run", pulse, {"runs": 1.5}, ""), ("less than none", pulse, {"runs": -3}, ""),
                 ("no day", pulse, {"_del": "day"}, ""), ("no at", pulse, {"_del": "at"}, ""), ("a list", None, "[1, 2]", ""), ("null", None, "null", ""), ("empty", None, "{}", ""), ("a name in it", pulse, {"agent": "Webdev", "text": "hello"}, a.format(152) + l + ago(4, "min"))]
        s.open(pulse()); ok(s.line()[0] == table[0][3], f"cases: {lang} at the first load: {s.line()}")
        v = s.line(); tree = s.p.locator(".hero-live").aria_snapshot(); live = s.p.evaluate("!!document.querySelector('.hero-live[aria-live], .hero-live [aria-live], .hero-live[role]')"); ok(plain(tree) == plain(f'- paragraph: "{v[0]}"') or plain(tree) == plain(f"- paragraph: {v[0]}"), f"cases: {lang} read aloud: {tree!r}"); ok(not live, f"cases: {lang} the line speaks up by itself")
        for name, make, kw, says in table:
            body = kw
            if make:
                kw = dict(kw); gone, put = kw.pop("_del", None), kw.pop("_set", None); body = make(s.add + 61, **kw)
                if gone: del body[gone]
                if put: body[put[0]] = put[1]
            n = s.later(61, body); v = s.line(); ok(n == 1 and v[0] == says and v[1] == says and (says or v[2] == 0), f"cases: {lang} {name}: asked {n} times, seen {v[0]!r}, read {v[1]!r}, wanted {says!r}")
        s.later(61, pulse(s.add + 61, last=100)); n = s.later(50); v = s.line(); ok(n == 0 and v[0] == a.format(152) + l + ago(2, "min") == v[1], f"cases: {lang} 50 s later without a new answer: asked {n}, {v[:2]}")
        ok(not s.wrong, f"cases: {lang} errors {s.wrong[:3]}"); s.later(61, 0); v = s.line()[0]; ok(v.startswith(a.format(152) + l), f"cases: {lang} no connection for a minute: {v!r}"); s.later(25 * 60); ok(s.line()[0] == a.format(152), f"cases: {lang} no connection for 25 minutes: {s.line()[0]!r}")
        s.later(3600, pulse(s.add + 3600)); up = s.line()[0]; s.later(61, 503); v = s.line(); n = s.later(61); m = s.later(61); ok(up and v == ["", "", 0] and (n, m) == (0, 1), f"cases: {lang} a server in trouble after good numbers: {up!r}, then {v}, asked again after one minute {n}, after two {m}")
        s.open('{"runs":null}'); v = s.line(); s.later(61, pulse(s.add + 61)); up = s.line()[0]; s.later(61, 404); n = s.later(3600); ok(v == ["", "", 0] and up.startswith(a.format(152) + l) and s.line() == ["", "", 0] and n == 0, f"cases: {lang} switched off from the start {v}, then {up!r}, then no file: {s.line()}, asked {n} times more")
        s.wrong.clear(); s.open("{ broken"); ok(s.line() == ["", "", 0] and not s.wrong, f"cases: {lang} broken from the start: {s.line()}, errors {s.wrong[:2]}"); s.open(404); n = s.later(3600); v = s.line(); ok(n == 0 and v == ["", "", 0] and len(s.wrong) <= 1, f"cases: {lang} no such file: asked {n} times more in an hour, {v}, errors {s.wrong[:2]}")
        s.c.close()


SEE = """window.__log = []; (function look() { const p = document.querySelector('.hero-live'); if (p) { const r = [...p.querySelectorAll('.lv-d')].map(d => { const b = d.querySelector('b'), i = d.querySelector('i'), y = e => e ? +(new DOMMatrix(getComputedStyle(e).transform).m42 / d.offsetHeight).toFixed(2) : null; return [i ? i.textContent : '', b ? b.textContent : d.textContent, y(i), y(b)]; });
  const e = [document.documentElement.classList.contains('intro'), p.textContent !== '', r, performance.now()]; __log.push(e); } requestAnimationFrame(look); })();"""


def roll(b, **f):
    def rolled(log, old, new):
        m = [x[2] for x in log if x[2]]; pairs = {(d[0], d[1]) for x in m for d in x if d[0]}; ways = [d[3] for x in m for d in x if d[0]]
        return pairs == set(zip(old, new)) and ways and ways[0] > .9 and any(.02 < w < .98 for w in ways) and all(x >= y - .02 for x, y in zip(*[[d[3] for x in m for d in x[:1] if d[0]][k:] for k in (0, 1)])), f"{sorted(pairs)}, {len(ways)} frames, first at {ways[:1]}, between {sum(.02 < w < .98 for w in ways)}"
    quiet = lambda: s.p.wait_for_timeout(300) or s.p.wait_for_function("document.querySelector('.hero-live .lv') && !document.querySelector('.lv-d i')")      # a busy machine needs longer
    s = Site(b, w=800, h=600, still=False, script=SEE, **f); s.open(pulse()); s.p.wait_for_function("!document.documentElement.classList.contains('intro') && document.querySelector('.hero-live .lv')"); quiet(); log = s.p.evaluate("__log")
    early = [x for x in log if x[0] and x[1]]; good, pairs = rolled(log, "1", "2"); ok(any(x[0] for x in log) and not early, f"roll: the line was there during the opening in {len(early)} frames"); ok(good, f"roll: 151 -> 152: the digits {pairs}"); ok(s.p.evaluate("!document.querySelector('.lv-d i')") and s.line()[0].startswith("Today: 152 runs"), f"roll: at the end {s.line()[0]!r}")
    s.p.evaluate("__log = []"); s.later(61, pulse(s.add + 61, runs=160)); quiet(); good, pairs = rolled(s.p.evaluate("__log"), "52", "60"); ok(good, f"roll: 152 -> 160: the digits {pairs}")
    s.p.evaluate("__log = []"); s.later(61, pulse(s.add + 61, runs=160, last=1)); s.p.wait_for_timeout(300); n = sum(1 for x in s.p.evaluate("__log") for d in x[2] if d[0]); ok(n == 0 and "just now" in s.line()[0], f"roll: the same number moves in {n} frames, {s.line()[0]!r}")
    s.p.evaluate("document.querySelector('.pause').click(); __log = []"); s.later(61, pulse(s.add + 61, runs=171)); s.p.wait_for_timeout(900); n = sum(1 for x in s.p.evaluate("__log") for d in x[2] if d[0]); ok(n == 0 and "171" in s.line()[0], f"roll: paused, still {n} frames of movement, {s.line()[0]!r}"); ok(not s.wrong, f"roll: errors {s.wrong[:3]}"); s.c.close()
    if SELF: return
    for how, kw in (("Pause motion kept from another page", {"still": False, "motion_off": True}), ("reduced motion", {"still": True})):
        s = Site(b, script=SEE, **{**f, **kw}); s.open(pulse()); s.p.wait_for_timeout(500); n = s.p.evaluate("__log.filter(x => x[2].length).length"); v = s.line()[0]; ok(n == 0 and v.startswith("Today: 152"), f"roll: {how}: {n} frames with a rolling digit, {v!r}"); s.c.close()


WHERE = """() => { const R = e => { const r = e.getBoundingClientRect(); return [r.left, r.top + scrollY, r.right, r.bottom + scrollY].map(v => +v.toFixed(2)); }, q = s => R(document.querySelector(s)), l = document.querySelector('.hero-live .lv'); let t = null, rows = 0;
  if (l) { const g = document.createRange(); g.selectNodeContents(l); const c = [...g.getClientRects()].filter(r => r.width > 1); rows = c.map(r => r.top).sort((x, y) => x - y).filter((y, i, a) => !i || y - a[i - 1] > 8).length; t = [Math.min(...c.map(r => r.left)), Math.min(...c.map(r => r.top)) + scrollY, Math.max(...c.map(r => r.right)), Math.max(...c.map(r => r.bottom)) + scrollY]; }
  const s = [...document.querySelectorAll('.shot')].find(e => e.offsetWidth), z = R(s), n = (innerWidth <= 600 ? s.dataset.rowsS : s.dataset.rows).split(' ').map(Number), k = (n.length - 2) / 2, man = [];
  for (let i = 0; i < k; i++) man.push([z[0] + (z[2] - z[0]) * n[2 + 2 * i], z[1] + (z[3] - z[1]) * (n[0] + (n[1] - n[0]) * i / k), z[0] + (z[2] - z[0]) * n[3 + 2 * i], z[1] + (z[3] - z[1]) * (n[0] + (n[1] - n[0]) * (i + 1) / k)]);
  return { stand: { room: q('.hero-live').slice(1, 4).filter((v, i) => i !== 1), lead: q('.hero-lead'), write: q('.hero-actions a'), see: q('.hero-actions a + a'), photo: q('.hero-photo'), meet: q('.meet-btn'), hero: q('.hero') }, live: t, rows, man, who: [...document.querySelectorAll('.is-open .who')].map(R), wide: document.documentElement.scrollWidth - document.documentElement.clientWidth }; }"""


def place(b, **f):
    for w, h in SIZES if not SELF else [(1440, 900), (390, 844)]:
        if WIDTHS and w not in WIDTHS: continue
        for lang in ("en", "cs") if not SELF else ("en",):
            n = f"place: {w} {lang}"; s = Site(b, w, h, lang, **f).open("{}", "&agents=1" if w > 900 else ""); s.p.wait_for_timeout(500); a = s.p.evaluate(WHERE); ok(a["live"] is None and s.line()[2] == 0, f"{n}: something stands there without data: {s.line()}")
            for name, kw in (("short", {"at": 1500}), ("long", {"runs": 1520, "last": 59 * 60 + 20})):
                s.later(61, pulse(s.add + 61, **kw)); v = s.p.evaluate(WHERE); t = v["live"]; moved = {k: (a["stand"][k], x) for k, x in v["stand"].items() if max(abs(p - q) for p, q in zip(a["stand"][k], x)) > .5}
                ok(t and not moved, f"{n} {name}: moved when the numbers came: {moved}")
                if not t: continue
                rows = 2 if name == "long" and (w <= 480 or 900 < w < 1200) else 1; ok(v["rows"] == rows and v["wide"] <= 0 and t[2] <= w - 18, f"{n} {name}: {v['rows']} lines, wanted {rows}, ends at {t[2]:.0f} of {w}, the page is {v['wide']} px too wide")
                hit = lambda r, m=0: t[0] < r[2] + m and t[2] > r[0] - m and t[1] < r[3] + m and t[3] > r[1] - m; S = v["stand"]
                on = [k for k in ("lead", "write", "see", "meet") if hit(S[k])] + (["the photo"] if w <= 900 and hit(S["photo"]) else []) + ["him"] * any(hit(r, 12) for r in v["man"]) + ["a name"] * any(hit(r) for r in v["who"]); ok(not on, f"{n} {name}: lies on {on}: {[round(x) for x in t]}")
                gap = t[1] - S["lead"][3]; ok(0 <= gap <= 14, f"{n} {name}: {gap:.0f} px under the lead")
            s.later(61, '{"runs":null}'); v = s.p.evaluate(WHERE); moved = {k: x for k, x in v["stand"].items() if max(abs(p - q) for p, q in zip(a["stand"][k], x)) > .5}; ok(v["live"] is None and not moved, f"{n} switched off again: {s.line()}, moved {moved}")
            ok(len(a["who"]) == (10 if w > 900 else 0), f"{n}: {len(a['who'])} names out"); s.c.close()


def light(b, **f):
    lum = lambda c: np.where(c / 255 <= .03928, c / 255 / 12.92, ((c / 255 + .055) / 1.055) ** 2.4) @ np.array([.2126, .7152, .0722])
    for theme in ("dark", "light") if not arg("--theme") else (arg("--theme"),):
        for w, h in [(390, 844), (768, 1024), (1024, 768), (1280, 720), (1440, 900), (1920, 907)] if not SELF else [(1024, 768)]:
            if WIDTHS and w not in WIDTHS: continue
            for lang in ("en", "cs") if not SELF else ("en",):
                s = Site(b, w, h, lang, theme, **f).open(pulse(runs=1520, last=59 * 60 + 20)); s.p.wait_for_function("[...document.querySelectorAll('.shot .base')].filter(i => i.offsetWidth).every(i => i.complete && i.naturalWidth)"); s.p.wait_for_timeout(300)
                r = s.p.evaluate(WHERE)["live"]; c = np.array([float(x) for x in re.findall(r"[\d.]+", s.p.evaluate("getComputedStyle(document.querySelector('.lv')).color"))[:3]]); s.p.add_style_tag(content=".hero-live .lv { color: transparent !important; }"); s.p.wait_for_timeout(120)
                im = np.asarray(Image.open(io.BytesIO(s.p.screenshot(clip={"x": r[0], "y": r[1], "width": r[2] - r[0], "height": r[3] - r[1]}))).convert("RGB")).astype(float)
                H, W = im.shape[0] // 4 * 4, im.shape[1] // 4 * 4; cells = lum(im[:H, :W].reshape(H // 4, 4, W // 4, 4, 3).mean((1, 3))); t = float(lum(c)); k = float(((np.maximum(cells, t) + .05) / (np.minimum(cells, t) + .05)).min()); ok(k >= 4.5, f"light: {theme} {w} {lang}: {k:.2f} : 1 at the worst place"); print(f"  light: {theme} {w} {lang}: {k:.1f} : 1", flush=True); s.c.close()


BLOCK = """q => { const e = document.querySelector(q); if (!e) return null; const li = [...e.querySelectorAll('li')], R = x => x.getBoundingClientRect(), cs = (x, k) => getComputedStyle(x)[k], a = e.querySelector('a'), h4 = document.createElement('i'); h4.style.fontSize = 'var(--h4)'; e.append(h4); const size = cs(h4, 'fontSize'); h4.remove();
  return { head: e.querySelector('h2, h3').textContent, words: li.flatMap(l => [...l.children].map(c => c.textContent)), link: [a.firstChild.data, a.href, a.target, a.rel], from: (e.querySelector('.vo-from') || {}).textContent || '', cols: new Set(li.map(l => Math.round(R(l).left))).size, line: li.map(l => cs(l, 'borderTopWidth')), quote: li.map(l => cs(l.querySelector('blockquote'), 'fontSize')), h4: size, who: li.map(l => cs(l.querySelector('p'), 'fontSize')),
    tall: R(a).height, prev: (e.previousElementSibling || {}).className || '', over: Math.max(...[...e.querySelectorAll('*')].filter(x => !x.closest('.vh')).map(x => R(x).right)) - R(e).right, pics: e.querySelectorAll('img, svg').length }; }"""
LOW = """q => { const n = c => c.match(/[\\d.]+/g).map(Number), L = c => { const f = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); }, g = L(n(getComputedStyle(document.querySelector(q).closest('.pj') ? document.querySelector('.pj-skin') : document.body).backgroundColor));
  return Math.min(...[...document.querySelectorAll(q + ' :is(h2, h3, blockquote, p, a)')].map(e => { const x = L(n(getComputedStyle(e).color)); return (Math.max(x, g) + .05) / (Math.min(x, g) + .05); })); }"""


def voices(b, slip="", **f):
    at = pathlib.Path(sys.argv[1]); there = [p for p in (at / "work/subtitle-translator/index.html", at / "cs/work/subtitle-translator/index.html")]
    marks = ("Vlada I.", "Vlad B.", "c-voices", "What people write", "Co lidé píší")
    files = [p for d in (at, at / "cs", at / "work", *(at / x for x in ("projects", "experience", "how-i-work"))) for p in (d.rglob("*") if d != at else d.glob("*")) if p.suffix in (".html", ".md", ".txt", ".xml") and p not in there]
    seen = [str(p.relative_to(at)) for p in files if any(m in p.read_text(encoding="utf-8") for m in marks)]; ok(len(files) > 60 and not seen, f"voices: {len(files)} other files, the reviews are also in {seen}")
    for p in there: ok('"Review"' not in p.read_text(encoding="utf-8"), f"voices: structured data for reviews in {p}")
    for w, h in [(1440, 900), (390, 844)]:
        for lang in ("en", "cs"):
            for theme in ("dark", "light") if not SELF else ("dark",):
                s = Site(b, w, h, lang, theme, **f); root = f"http://127.0.0.1:{PORT}{'/cs' if lang == 'cs' else ''}"
                for where, q in ((f"{root}/work/subtitle-translator/?theme={theme}", ".c-voices"), (f"{root}/?theme={theme}&project=subtitle-translator", ".pj-voices")):
                    n = f"voices: {w} {lang} {theme} {'page' if q == '.c-voices' else 'window'}"; s.p.goto(where, wait_until="load"); s.p.evaluate("document.fonts.ready.then(() => 0)")
                    try: s.p.wait_for_selector(q, timeout=15000 if not SELF else 5000)
                    except Exception: pass
                    if slip: s.p.evaluate("([q, t]) => { const e = document.querySelector(q + ' blockquote'); if (e) e.textContent = e.textContent.replace(...t); }", [q, slip])
                    v = s.p.evaluate(BLOCK, q)
                    if not v: ok(False, f"{n}: no reviews there"); continue
                    words = [plain(x) for x in v["words"]]; ok(words == VOICES[lang], f"{n}: the words {[x for x, y in zip(words, VOICES[lang]) if x != y] or words}"); ok(plain(v["head"]) == HEAD[lang][0] and plain(v["link"][0]) == HEAD[lang][1] and v["link"][1] == STORE and v["link"][2] == "_blank" and "noopener" in v["link"][3], f"{n}: heading {v['head']!r}, link {v['link']}")
                    ok(plain(v["from"]) == NOTE[lang], f"{n}: the note about the translation {v['from']!r}"); ok(v["cols"] == (2 if w > 900 else 1) and v["line"] == ["1px"] * 3 and v["quote"] == [v["h4"]] * 3 and v["who"] == ["16px"] * 3 and v["tall"] >= 43.5 and v["over"] <= 1 and not v["pics"], f"{n}: the look {[(k, v[k]) for k in ('cols', 'line', 'quote', 'h4', 'who', 'tall', 'over', 'pics')]}")
                    ok(q == ".c-voices" and "c-nums" in v["prev"] or q == ".pj-voices" and "pj-two" in v["prev"], f"{n}: stands after {v['prev']!r}"); k = s.p.evaluate(LOW, q); ok(k >= 4.5, f"{n}: contrast {k:.2f}")
                ok(not [x for x in s.wrong if "404" not in x], f"voices: {w} {lang} errors {s.wrong[:3]}")
                if w == 1440 and theme == "dark" and lang == "en" and not SELF: s.p.goto(f"{root}/?project=video-pipeline"); s.p.wait_for_selector(".pj-two"); ok(s.p.evaluate("!document.querySelector('.pj-voices')"), "voices: another project has them, too")
                s.c.close()


PARTS = {"cases": cases, "roll": roll, "place": place, "light": light, "voices": voices}
FAULTS = {"cases": [("old data keep their «ago»", {"js": [("FRESH = 20 * MIN", "FRESH = 2000 * MIN")]}, "old, 25 min"), ("the rolling copy is read aloud as well", {"js": [('seen.setAttribute("aria-hidden", "true");', "")]}, "read aloud"), ("a text is taken for a number", {"js": [('typeof v === "number" &&', "")]}, "runs as a text"), ("no numbers any more and the old ones stay", {"js": [("data = clean(o); show();", "if (o) { data = clean(o); show(); }")]}, "a server in trouble"), ("an unfinished day passes for a whole one", {"js": [("t - data.at < NIGHT", "true")]}, "an unfinished yesterday")],
          "roll": [("no last step", {"js": [("s.n - 1 : null", "null : null")]}, "151 -> 152"), ("it does not wait for the opening", {"js": [('open = !root.classList.contains("intro")', "open = true")]}, "during the opening")],
          "place": [("its room is not kept", {"style": ".hero-live { min-height: 0 !important; }"}, "moved when"), ("too wide", {"style": ".lv { letter-spacing: .5em; }"}, "lies on")],
          "light": [("too grey", {"style": ".hero-live { color: #6a7078 !important; }"}, "light: dark")], "voices": [("a word is corrected", {"slip": [" save them", " store them"]}, "the words"), ("the window forgets them", {"js": [('doc.querySelector(".c-voices")', "null")]}, "no reviews")]}

if __name__ == "__main__":
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    class Server(http.server.ThreadingHTTPServer):
        allow_reuse_address = True
        def handle_error(self, *a): pass                      # a page that was closed in the middle of a film
    s = Server(("127.0.0.1", PORT), functools.partial(Quiet, directory=sys.argv[1])); threading.Thread(target=s.serve_forever, daemon=True).start(); only = arg("--only", ",".join(PARTS)).split(","); missed = []
    with sync_playwright() as pw:
        b = pw.chromium.launch(ignore_default_args=["--hide-scrollbars"])
        for name in only:
            t = datetime.datetime.now()
            if not SELF: PARTS[name](b)
            for what, kw, says in FAULTS[name] if SELF else []:
                bad.clear(); want[:] = says.split("|")
                try: PARTS[name](b, **kw)
                except Found: pass
                for c in b.contexts: c.close()
                print(f"  planted in {name}: {what}: {'found' if found() else 'NOT FOUND'}", flush=True); missed += [] if found() else [what]
            print(f"{name}: {(datetime.datetime.now() - t).seconds} s", flush=True)
        b.close()
    bad = missed if SELF else bad
    print(f"L14 PROBLEMS {len(bad)}" if bad else f"L14 OK {done} checks" + (", every planted fault found" if SELF else "")); sys.exit(bool(bad))
