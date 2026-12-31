"""check_film.py <folder with a build> [--only empty,files,place,press,window,people] [--selftest]: the recording of a project and the words of the people he works with.

  empty     what the content does not have leaves no trace: no section, no link, no heading, in no page and no .md file
  files     webm, mp4 and the first picture are there, of the size the page says, no sound in them, none over 1.6 MB, both as long as the moments beside them need
  place     360 to 1920 px, both themes and languages: the section stands right after the first screen, the phone whole on its stage with room round it, words and stage beside or under one another and never on one another,
            nothing wider than the window; a link to #film shows the whole phone under the menu (from 1024 px, windows from 700 px high), on a phone and a tablet the heading and the button
  press     no byte of the film before the press; the button plays it and gives way to the controls of the browser, a moment lights up when the film is there, a press on a moment goes there, at the end the button is back; without a script the browser's own player stands there
  window    the project opened on the home page has the same recording, it plays there, without the coloured ground of its page (no box in a box); the card of the project leads to it
  people    as many as the content has, between the five projects and the list, each with name, what he does and the language the words come from; the lines of a quote begin under its first letter, nothing leaves the window
One browser, five pages at once, about 40 s. --selftest breaks each part, every broken part has to fail. Last line: FILM OK n checks or FILM PROBLEMS n. Exit 1 on problems."""
import asyncio, http.server, json, os, pathlib, re, shutil, subprocess, sys, tempfile, threading
from playwright.async_api import async_playwright

SIZES = [(360, 740), (390, 844), (430, 932), (768, 1024), (1024, 768), (1280, 600), (1280, 720), (1440, 900), (1920, 1080)]
PARTS = ("empty", "files", "place", "press", "window", "people")
arg = lambda k, d="": sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
bad, done, root = [], 0, pathlib.Path(sys.argv[1]).resolve()


def ok(good, what):
    global done
    done += 1
    if not good: bad.append(what); print("  BAD", what, flush=True)


class Server(http.server.SimpleHTTPRequestHandler):                          # a film can only be moved through when the server answers for a part of the file
    folder, asked = "", []
    def __init__(self, *a, **k): super().__init__(*a, directory=str(self.folder), **k)
    def log_message(self, *a): pass
    def do_GET(self):
        f = pathlib.Path(self.translate_path(self.path)); r = re.match(r"bytes=(\d+)-(\d*)", self.headers.get("Range", ""))
        if f.suffix in (".webm", ".mp4"): self.asked.append((self.headers.get("Referer", ""), f.name))
        if not (r and f.is_file()): return super().do_GET()
        n = f.stat().st_size; a = int(r[1]); b = min(int(r[2] or n - 1), n - 1); self.send_response(206); self.send_header("Content-Type", self.guess_type(str(f))); self.send_header("Accept-Ranges", "bytes"); self.send_header("Content-Range", f"bytes {a}-{b}/{n}"); self.send_header("Content-Length", str(b - a + 1)); self.end_headers()
        try:
            with f.open("rb") as h: h.seek(a); shutil.copyfileobj(__import__("io").BytesIO(h.read(b - a + 1)), self.wfile)
        except (BrokenPipeError, ConnectionResetError): pass


BOX = """() => { const q = s => document.querySelector(s), box = e => { const r = e.getBoundingClientRect(); return [r.left, r.top + scrollY, r.right, r.bottom + scrollY]; }, text = e => { const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()].filter(r => r.width > 1).map(r => [r.left, r.top + scrollY, r.right, r.bottom + scrollY]); };
  const f = q('.c-film'); return { head: box(q('#h-film'))[1], wide: document.documentElement.scrollWidth, w: innerWidth, h: innerHeight, y: scrollY, bar: q('.site-header').getBoundingClientRect().bottom, stage: box(q('.fm-stage')), phone: box(q('.fm-box')), words: [...f.querySelectorAll('h2, p, .fm-marks li')].flatMap(e => text(e)), play: box(q('.fm-play svg')),
    before: f.previousElementSibling.className, after: (f.nextElementSibling || {}).className, small: Math.min(...[...f.querySelectorAll('p, time, .fm-marks span')].map(e => parseFloat(getComputedStyle(e).fontSize))), rows: [...f.querySelectorAll('.fm-marks button')].map(e => e.getBoundingClientRect().height) }; }"""
QUOTES = """() => { const s = document.querySelector('#people'), box = e => { const r = e.getBoundingClientRect(); return [r.left, r.top + scrollY, r.right, r.bottom + scrollY]; };
  return { before: s.previousElementSibling.id, after: s.nextElementSibling.id, wide: document.documentElement.scrollWidth, w: innerWidth, items: [...s.querySelectorAll('li')].map(l => { const b = l.querySelector('blockquote'), n = b.lastChild, g = document.createRange(), at = i => { g.setStart(n, i); g.setEnd(n, i + 1); return g.getBoundingClientRect(); };
    let first = at(0), second = null; for (let i = 1; i < n.length; i++) { const r = at(i); if (r.width && r.top > first.top + 5) { second = r; break; } }
    return { q: b.textContent.trim(), who: l.querySelector('b').textContent, role: l.querySelector('p > span').textContent, from: l.querySelector('small').textContent, box: box(l), hang: second ? second.left - first.left : 0 }; }) }; }"""
lies = lambda a, b: a[0] < b[2] - .5 and a[2] > b[0] + .5 and a[1] < b[3] - .5 and a[3] > b[1] + .5
PLAN = lambda: (json.loads((root / "film.json").read_text()) if (root / "film.json").is_file() else None)


def pages(): return [f for f in sorted([*root.glob("*.html"), *root.glob("*.md"), *root.glob("cs/**/*"), *root.glob("work/**/*"), *root.glob("projects*/**/*"), *root.glob("how-i-work*/**/*"), *root.glob("experience*/**/*")]) if f.is_file() and f.suffix in (".html", ".md", ".txt")]


def has():                                                                    # what the build shows, read from its own pages
    film = [f for f in pages() if f.suffix == ".html" and 'class="shell c-sec c-film"' in f.read_text(encoding="utf-8")]; people = [f for f in pages() if f.suffix == ".html" and '<section class="people"' in f.read_text(encoding="utf-8")]
    return film, people


def empty(film, people):
    marks = ([] if film else ["c-film", "fm-box", "#film", "Watch a real recording", "skutečný záznam"]) + ([] if people else ['id="people"', "What people say about working", "o spolupráci se mnou", "What I do there"]); at = pages(); ok(len(at) > 100, f"empty: only {len(at)} pages")
    for m in marks: hit = [str(f.relative_to(root)) for f in at if m in re.sub(r"<style.*?</style>", "", f.read_text(encoding="utf-8"), flags=re.S)]; ok(not hit, f"empty: «{m}» stands in {hit[:3]}")
    ok(len(film) in (0, 2) and len(people) in (0, 2), f"empty: the recording is on {len(film)} pages, the words of people on {len(people)}: both languages or none")


def files(film):
    for f in film:
        t = f.read_text(encoding="utf-8"); s = t[t.index('id="film"'):]; s = s[:s.index("</section>")]; w, h = map(int, re.search(r'<video[^>]* width="(\d+)" height="(\d+)"', s).groups()); ends = [int(x) for x in re.findall(r'data-at="(\d+)"', s)]
        names = [n.split("?")[0].lstrip("/") for n in re.findall(r'<source src="([^"]+)"', s)]; ok([n.rsplit(".")[-1] for n in names] == ["mp4", "webm"], f"files: {names}")
        for n in names + [re.search(r'poster="/([^"?]+)', s)[1]]:
            p = root / n; ok(p.is_file() and p.stat().st_size < 1.6e6, f"files: {n} is missing or too heavy ({p.stat().st_size if p.is_file() else 0} bytes)")
            if not p.is_file(): continue
            d = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height:format=duration", "-of", "json", str(p)], capture_output=True, text=True).stdout or "{}"); v = [x for x in d.get("streams", []) if x["codec_type"] == "video"]
            ok(len(v) == 1 and (v[0]["width"], v[0]["height"]) == (w, h), f"files: {n} is {[(x['width'], x['height']) for x in v]}, the page says {w} x {h}"); ok(len(d.get("streams", [])) == len(v), f"files: {n} has sound")
            if n.endswith(("webm", "mp4")): ok(ends and float(d["format"]["duration"]) > ends[-1] + 1 and ends == sorted(set(ends)), f"files: {n} lasts {d['format']['duration']} s, the moments are at {ends}")


async def show(b, url, w, h, theme, path, css="", js=True):
    c = await b.new_context(viewport={"width": w, "height": h}, is_mobile=w <= 900, has_touch=w <= 900, reduced_motion="reduce", color_scheme=theme, java_script_enabled=js); p = await c.new_page()
    p.wrong = []; p.on("pageerror", lambda e: p.wrong.append(str(e)[:120])); a, _, z = path.partition("#"); await p.goto(f"{url}{a}{'&' if '?' in a else '?'}theme={theme}{'#' + z if z else ''}")
    if css: await p.add_style_tag(content=css)
    await p.wait_for_timeout(350); return p


def slug(film): return next(f for f in film if "cs" not in f.relative_to(root).parts).parent.name


async def place(b, url, film, gate, css):
    async def one(lang, theme, w, h):
        async with gate:
            p = await show(b, url, w, h, theme, f"{'/cs' if lang == 'cs' else ''}/work/{slug(film)}/#film", css); v = await p.evaluate(BOX); at = f"place: {lang} {theme} {w}x{h}"; s, f = v["stage"], v["phone"]
            ok(v["wide"] <= v["w"] and "c-top" in v["before"] and v["after"], f"{at}: {v['wide'] - v['w']} px too wide, or it stands after «{v['before']}»"); ok(f[0] - s[0] >= 20 and s[2] - f[2] >= 20 and f[1] - s[1] >= 20 and s[3] - f[3] >= 20, f"{at}: the phone {[round(x) for x in f]} on its stage {[round(x) for x in s]}")
            hit = [q for q in v["words"] if lies(q, s)]; ok(not hit and all(q[0] >= 0 and q[2] <= v["w"] for q in v["words"]), f"{at}: words on the stage or outside the window {hit[:1]}"); ok(v["small"] >= 14 and v["rows"] and min(v["rows"]) >= 44, f"{at}: letters of {v['small']} px, rows of {v['rows']}")
            ok(f[0] < v["play"][0] and f[2] > v["play"][2] and f[1] < v["play"][1] and f[3] > v["play"][3], f"{at}: the button leaves the picture"); ok(not p.wrong, f"{at}: {p.wrong}")
            if w <= 900: ok(v["head"] - v["y"] >= v["bar"] and v["play"][3] - v["y"] <= v["h"], f"{at}: #film shows the heading at {v['head'] - v['y']:.0f} and the button down to {v['play'][3] - v['y']:.0f} of {v['h']}")
            elif h >= 700: ok(f[1] - v["y"] >= v["bar"] and f[3] - v["y"] <= v["h"], f"{at}: #film shows the phone from {f[1] - v['y']:.0f} to {f[3] - v['y']:.0f} of {v['h']}")
            await p.context.close()
    await asyncio.gather(*(one(l, t, w, h) for l, t in (("en", "dark"), ("cs", "light")) for w, h in SIZES))


PLAY = """async ([root, i]) => { const r = root === 'page' ? document : document.querySelector('.pj-reel section').shadowRoot, v = r.querySelector('video'), big = r.querySelector('.fm-play'), rows = [...r.querySelectorAll('.fm-marks li')], wait = async (f, s) => { for (let k = 0; k < s * 20; k++) { if (f()) return true; await new Promise(o => setTimeout(o, 50)); } return false; };
  const out = { before: [big.hidden, v.controls, v.readyState] }; (i < 0 ? big : rows[i].querySelector('button')).click(); const at = i < 0 ? 0 : +rows[i].dataset.at; out.plays = await wait(() => v.currentTime > at + .2 && v.currentTime < at + 5, 8); out.now = v.currentTime; out.on = rows.findIndex(l => l.classList.contains('on')); out.after = [big.hidden, v.controls];
  if (i === rows.length - 1) { v.currentTime = v.duration - .3; out.end = await wait(() => !big.hidden && !v.controls, 6) && rows.every(l => !l.classList.contains('on')); } return out; }"""


async def press(b, url, film, gate, css):
    n = len(re.findall("data-at=", film[0].read_text(encoding="utf-8")))
    async def one(i, w, h):
        async with gate:
            p = await show(b, url, w, h, "dark", f"/work/{slug(film)}/?n={i}", css); await p.wait_for_timeout(500); mine = [a for a in Server.asked if f"n={i}&" in a[0]]; ok(not mine, f"press: {len(mine)} requests for the film before the press"); r = await p.evaluate(PLAY, ["page", i]); at = f"press: {w}: {'the button' if i < 0 else f'moment {i + 1}'}"
            ok(r["before"][:2] == [False, False] and r["plays"] and r["after"] == [True, True], f"{at}: {r}"); ok(i < 0 or r["on"] == i, f"{at}: lit is {r['on'] + 1}"); ok(r.get("end", True), f"{at}: the button is not back at the end"); ok(not p.wrong, f"{at}: {p.wrong}"); await p.context.close()
    async def bare():
        async with gate: p = await show(b, url, 390, 844, "dark", f"/work/{slug(film)}/", js=False); ok(await p.locator(".fm-box video[controls]").count() == 1 and await p.locator(".fm-play").count() == 0 and await p.locator(".fm-marks li time").count() == n, "press: without a script there is no player"); await p.context.close()
    await asyncio.gather(bare(), one(-1, 390, 844), *(one(i, 1440, 900) for i in range(n)))


async def window(b, url, film, gate, css):
    async def one(lang, theme, w, h):
        async with gate:
            s = slug(film); p = await show(b, url, w, h, theme, f"{'/cs' if lang == 'cs' else ''}/?project={s}", css); at = f"window: {lang} {theme} {w}"; path = f"{'/cs' if lang == 'cs' else ''}/work/{s}/#film"
            ok(await p.locator(f'#{s} .p-copy a[href="{path}"]').count() == 1, f"{at}: the card does not lead to {path}")
            try: await p.wait_for_function("(document.querySelector('.pj-reel section') || {}).shadowRoot && document.querySelector('.pj-reel section').shadowRoot.querySelector('.fm-play')", timeout=15000)
            except Exception: ok(False, f"{at}: no recording in the window"); await p.context.close(); return
            await p.wait_for_timeout(700); g = await p.evaluate("""() => { const e = document.querySelector('.pj-reel'), r = e.querySelector('section').shadowRoot, q = s => { const z = r.querySelector(s).getBoundingClientRect(); return [z.left, z.top, z.right, z.bottom]; }, z = e.getBoundingClientRect(), b = document.querySelector('.pj-box'); return { reel: [z.left, z.top, z.right, z.bottom], film: q('.c-film'), stage: q('.fm-stage'), phone: q('.fm-box'), wide: b.scrollWidth - b.clientWidth }; }""")
            ok(g["wide"] <= 0 and g["film"][3] <= g["reel"][3] + 1 and g["phone"][0] - g["stage"][0] >= 20, f"{at}: {g}"); ok(w <= 600 or g["reel"][3] - g["film"][3] < 60, f"{at}: {g['reel'][3] - g['film'][3]:.0f} px of empty room under the recording")
            q = await p.evaluate("(s => [s.backgroundImage, s.backgroundColor])(getComputedStyle(document.querySelector('.pj-reel section').shadowRoot.querySelector('.fm-stage')))"); ok(q == ["none", "rgba(0, 0, 0, 0)"], f"{at}: the phone stands on a ground of its own inside the window: {q}")
            r = await p.evaluate(PLAY, ["window", -1]); ok(r["plays"] and r["after"] == [True, True], f"{at}: {r}"); ok(not p.wrong, f"{at}: {p.wrong}"); await p.context.close()
    await asyncio.gather(one("en", "dark", 1440, 900), one("cs", "light", 390, 844), one("en", "light", 1024, 768))


async def said(b, url, people, gate, css):
    want = len(re.findall("<blockquote", (t := people[0].read_text(encoding="utf-8"))[t.index('id="people"'):].split("</section>")[0]))
    async def one(lang, theme, w, h):
        async with gate:
            p = await show(b, url, w, h, theme, "/cs/" if lang == "cs" else "/", css); v = await p.evaluate(QUOTES); at = f"people: {lang} {theme} {w}"
            ok(v["before"] == "work" and v["after"] == "projects" and v["wide"] <= v["w"], f"{at}: between {v['before']} and {v['after']}, {v['wide'] - v['w']} px too wide"); ok(len(v["items"]) == want > 0, f"{at}: {len(v['items'])} of {want}")
            for x in v["items"]: ok(all(x[k].strip() for k in ("who", "role", "from")) and x["q"][0] in "“„" and len(x["q"]) > 12, f"{at}: {x}"); ok(abs(x["hang"]) <= 2, f"{at}: {x['who']}: the second line begins {x['hang']:.1f} px beside the first letter"); ok(x["box"][0] >= 0 and x["box"][2] <= v["w"], f"{at}: {x['who']} leaves the window")
            await p.context.close()
    await asyncio.gather(*(one(l, t, w, h) for l, t in (("en", "light"), ("cs", "dark")) for w, h in SIZES if (w, h) != (1280, 600)))


async def run(only, css=""):
    film, people = has(); Server.folder = root; s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Server); s.handle_error = lambda *a: None; threading.Thread(target=s.serve_forever, daemon=True).start(); url = f"http://127.0.0.1:{s.server_port}"
    if "empty" in only: empty(film, people)
    if "files" in only and film: files(film)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(); gate = asyncio.Semaphore(5); jobs = []
        if film: jobs += [f(b, url, film, gate, css) for n, f in (("place", place), ("press", press), ("window", window)) if n in only]
        if people and "people" in only: jobs.append(said(b, url, people, gate, css))
        await asyncio.gather(*jobs); await b.close()
    s.shutdown(); return bool(film), bool(people)


async def selftest():
    global root
    film, people = has(); src, missed = root, []
    if not film or not people: print("FILM PROBLEMS: the selftest needs a build with a recording and with quotes"); return 1
    css = {"place": ".fm-box { width: 460px !important; } .fm-lead { width: 900px; }", "people": ".people blockquote { text-indent: 1em; }", "window": ".pj-reel { height: 200px; }"}
    for part in arg("--only", ",".join(PARTS)).split(","):
        with tempfile.TemporaryDirectory() as d:
            root = pathlib.Path(d); shutil.copytree(src, root, symlinks=True, dirs_exist_ok=True); page = root / film[-1].relative_to(src)
            if part == "empty": f = root / "index.html"; f.write_text(f.read_text(encoding="utf-8").replace('<section class="people"', '<section class="nobody"', 1), encoding="utf-8")
            if part == "files": page.write_text(re.sub(r'(<video[^>]* width=")\d+', r"\g<1>999", page.read_text(encoding="utf-8")), encoding="utf-8")
            if part == "press": f = root / "js/case.js"; t = f.read_text(encoding="utf-8"); assert "li.dataset.at - .05" in t; f.write_text(t.replace("li.dataset.at - .05", "li.dataset.at + 90"), encoding="utf-8")
            bad.clear(); await run([part], css.get(part, "")); found = any(x.startswith(part) for x in bad); print("  broken on purpose:", part, "found" if found else "NOT FOUND", flush=True); missed += [] if found else [part]
    root = src; bad.clear(); print(f"FILM PROBLEMS {len(missed)} not found: {missed}" if missed else "FILM OK every broken part was found"); return bool(missed)


if __name__ == "__main__":
    if "--selftest" in sys.argv: sys.exit(asyncio.run(selftest()))
    f, q = asyncio.run(run(arg("--only", ",".join(PARTS)).split(","))); print(f"  a recording: {'yes' if f else 'none, and nothing says there is one'}; words of people: {'yes' if q else 'none, and nothing says there are any'}")
    print(f"FILM PROBLEMS {len(bad)} of {done}" if bad else f"FILM OK {done} checks"); sys.exit(bool(bad))
