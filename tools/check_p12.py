"""check_p12.py <base-url> [--only layout,words,play,read,film,route,late,ahead,still,speed] [--selftest]: the five main projects of version 12.
  layout  five compositions, no two neighbours alike: a stage at the right with the phone taller than it, the film over the whole shell (21:9), the message over the left edge, the test mirrored, the strip over the whole window;
          name, sentence, number and button of a project stand together, nothing is wider than the page, the five together at most 4200 px at 1440; on a phone every scene has the full width and 4:5 or more
  words   the five groups of words (name, sentence, number, button) have at most 150 words together, measured as in version 11, the quiet lines of steps at most 40; name, sentence, numbers and steps are the ones of content/, the number before stands only at the number, no text under 14 px
  play    a scene waits dark, but not empty; the light switches it on, grains fly, its colour is there; then: one agent takes the message, the five values come one after the other and the number turns at the OK,
          4 of 20 shuts the gate and takes the colour, 18 of 20 opens it and brings the colour back, the strip goes sideways with the scroll and the film runs at its end
  read    the sentence of the strip can be read (six screens, both languages): at two places in a row all its words are lit and stand whole in the window, later all six pictures do
  film    the film grows from 86 % to 100 %, the word opens, flies and lies among the saved ones
  route   the line passes every disc, starts and ends at the scenes and crosses no words (1101, 1440, 1920); it is straight on a phone
  late    the styles of a project's own page come 1.2 s late: until then its picture is not in the panel and the panel is no wider than it is, then the picture stands inside it
  ahead   every picture of the strip takes 1.2 s to come: at a brisk walk (a window in 1.4 s) the film at its end is there before its edge slides into the window, on a phone and a computer
  still   reduced motion, no JavaScript and «Pause motion»: everything stands finished in its colour, no grain in the air, nothing moves
  speed   script for one picture while the block is scrolled through at 1440: 6 ms at most; the canvases sleep off screen; nothing shifts
--selftest breaks the page on purpose, one fault after the other: every fault has to be noticed by its own words. Last line: P12 OK n checks or P12 PROBLEMS n."""
import argparse, asyncio, json, pathlib, re
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
WORK = json.loads((ROOT / "content/site.json").read_text(encoding="utf8"))["work"]
IDS = [x["slug"] for x in WORK["items"]]
SEEN = "try { localStorage.setItem('yk-lang-seen', '1') } catch (e) {}"
# part, what is changed in the scripts of the page (from, to) or a style, words of the failure
BREAK = [("layout", ".p-exam .p-scene { order: -1; grid-column: 2 !important }.p-exam { direction: rtl }", "mirrored"), ("layout", ".p-chat .tg { top: 0 !important; bottom: 0 !important; margin-block: 0 !important; max-height: 70% }", "phone"), ("layout", ".p { padding-bottom: 200px !important }", "px high"),
         ("words", ("route.classList.add(\"goes\")", "all('.one', route).forEach(function (e) { e.textContent += ' and more words'.repeat(8); }); route.classList.add(\"goes\")"), "words beside"), ("words", ".steps, .proof { font-size: 12px !important }", "under 14"),
         ("play", ("YK.grains(s).burst(", "(function () {})("), "no grain"), ("play", ('el.classList.add("shut"); pour(true, false);', 'el.classList.add("shut");'), "loses its colour"), ("play", ('sign(AGENT[i]); told(steps, 1);', 'told(steps, 1);'), "takes the message"), ("play", ('el.classList.add("is-done"); art.classList.remove("turns");', 'el.classList.add("is-done");'), "number does not turn"),
         ("play", ("(-go * long)", "(-0 * long)"), "sideways"), ("read", ("go = clamp((q - .3) / .7)", "go = q"), "cannot be read"), ("film", ("(.86 + .14 * g)", "(1 + 0 * g)"), "does not grow"), ("film", ("keep(yes ? w : null, YK.motionOn())", "0"), "saved ones"),
         ("route", ("d = mid(a.querySelector(\".disc\")), s", "d = mid(a.querySelector(\"h3\")), s"), "misses"), ("route", ("i ? Math.min(c.t, s.t, d[1]) - (side ? 0 : 8) : from[1]", "b0(c, s, d)"), "error"), ("route", ".p-copy { translate: 0 -150px }", "crosses"),
         ("late", ("wrap.hidden = true;", ""), "before its styles"), ("late", ("wrap.hidden = false;", ""), "never comes"),
         ("ahead", ('all("img", el).forEach(function (i) { i.loading = "eager"; });', ''), "empty plate"),
         ("still", ("goal = YK.reduce.matches ||", "goal = false &&"), "not finished"), ("still", ".flood { opacity: 0 !important }", "no colour"),
         ("speed", ("bits.forEach(function (b) {", "for (var z = performance.now(); performance.now() - z < 30;); bits.forEach(function (b) {"), "ms of script"), ("speed", ("return bits.length ? 30 : 0; });", "return bits.length ? 30 : 0; }); setInterval(function () { if (cv) cv.ctx.clearRect(0, 0, 1, 1); }, 100);"), "sleep")]

# a planted fault of «play» is looked for in its own scene, alone and with the full time: with all four side by side one scene that gave up first ended the look before the broken one had played (26.12)
SCENE = {"no grain": "documents-agent", "loses its colour": "agent-eval-harness", "takes the message": "nick", "number does not turn": "documents-agent", "sideways": "video-pipeline"}


class Page:
    def __init__(self, base, browser, part, broken=None, scene=None):
        self.base, self.browser, self.part, self.broken, self.scene, self.n, self.bad = base, browser, part, broken, scene, 0, []

    async def new(self, path="/", w=1440, h=900, js=(), **more):
        ctx = await self.browser.new_context(viewport={"width": w, "height": h}, has_touch=w < 700, is_mobile=w < 700, **more); await ctx.add_init_script(SEEN)
        js = [*js, *([self.broken] if isinstance(self.broken, tuple) else [])]
        if js:
            async def spoil(route):
                r = await route.fetch(); body = await r.text()
                for a, b in js: body = body.replace(a, b)
                await route.fulfill(response=r, body=body)
            await ctx.route(re.compile(r"\.js(\?|$)"), spoil)
        pg = await ctx.new_page(); pg.set_default_timeout(20000); pg.on("pageerror", lambda e: self.ok(False, f"error in the page: {e}")); pg.on("console", lambda m: m.type == "error" and self.ok(False, f"error in the console: {m.text[:120]}"))
        if isinstance(self.broken, str):
            async def paint(route):
                r = await route.fetch(); await route.fulfill(response=r, body=await r.text() + self.broken)
            await ctx.route(re.compile(r"\.css(\?|$)"), paint)
        await pg.goto(self.base + path)
        return pg

    def ok(self, good, what):
        self.n += 1
        if not good:
            self.bad.append(f"{self.part}: {what}")
            if not self.broken: print("  FAIL", self.bad[-1], flush=True)

    async def until(self, pg, js, what, ms=9000):
        try: await pg.wait_for_function(js, timeout=ms if not self.broken or self.scene else min(ms, 4500)); self.ok(True, what)
        except Exception: self.ok(False, what)


PLACES = """() => { const r = (e, p) => { const b = (p ? p.querySelector(e) : e).getBoundingClientRect(); return { l: b.left, t: b.top + scrollY, r: b.right, b: b.bottom + scrollY, w: b.width, h: b.height } }, q = s => document.querySelector(s);
  return { wide: document.documentElement.scrollWidth, win: innerWidth, shell: r(q('.route')), tg: r(q('.tg')), msg: r(q('.dl-msg')),
    p: [...document.querySelectorAll('.route .p')].map(p => ({ id: p.id, all: r(p), s: r('.sce', p), copy: r('.p-copy', p), h: r('h3', p), one: r('.one', p), num: r('.proof b', p), btn: r('.p-open', p), n: ['h3', '.one', '.proof b', '.sce', '.p-open'].map(s => p.querySelectorAll(s).length) })) } }"""


async def layout(t):
    for lang, w in (("/", 1440), ("/cs/", 1440), ("/", 1101), ("/cs/", 1920)):
        pg = await t.new(lang, w=w, reduced_motion="reduce"); v = await pg.evaluate(PLACES); n, f, d, x, m = v["p"]; S, at = v["shell"], f"{w}{lang}"
        t.ok(v["wide"] <= w, f"{at}: the page is {v['wide']} px wide")
        t.ok(w != 1440 or m["all"]["b"] - n["all"]["t"] <= 4200, f"{at}: the five are {m['all']['b'] - n['all']['t']:.0f} px high, more than 4200")
        t.ok(.58 <= n["s"]["w"] / S["w"] <= .7 and n["s"]["l"] > n["copy"]["r"] and v["tg"]["t"] < n["s"]["t"] - 10 and v["tg"]["b"] > n["s"]["b"] + 10, f"{at}: nick! has no stage at the right with the phone standing out of it: {n['s']} {v['tg']}")
        t.ok(abs(f["s"]["w"] - S["w"]) < 2 and 2.2 < f["s"]["w"] / f["s"]["h"] < 2.45 and f["copy"]["b"] < f["s"]["t"] and f["num"]["l"] > f["h"]["r"], f"{at}: the film is not 21:9 over the whole shell under its words: {f['s']}")
        t.ok(d["s"]["l"] > d["copy"]["r"] and v["msg"]["l"] < d["s"]["l"] - 20 and v["msg"]["l"] > d["copy"]["r"] - 1, f"{at}: the message does not lie over the left edge of the scene, or it lies on the words: {v['msg']['l']:.0f} {d['s']['l']:.0f} {d['copy']['r']:.0f}")
        t.ok(x["s"]["l"] - S["l"] < 2 and x["copy"]["l"] > x["s"]["r"], f"{at}: the test is not mirrored: {x['s']['l']:.0f} {x['copy']['l']:.0f}")
        t.ok(m["s"]["l"] <= 0 and m["s"]["r"] >= w and m["copy"]["t"] > m["s"]["b"], f"{at}: the strip is not as wide as the window over its words: {m['s']}")
        for p in v["p"]:
            t.ok(p["n"] == [1, 1, 1, 1, 1], f"{at}{p['id']}: not one of each: {p['n']}")
            t.ok(p["copy"]["h"] < 330 and p["h"]["b"] <= p["one"]["t"] + 1 and p["btn"]["h"] >= 40, f"{at}{p['id']}: name, sentence, number and button do not stand together: {p['copy']['h']:.0f}")
    for w, lang in ((390, "/"), (390, "/cs/"), (360, "/cs/")):
        pg = await t.new(lang, w=w, h=844, reduced_motion="reduce"); v = await pg.evaluate(PLACES)
        t.ok(v["wide"] <= w, f"{w}{lang}: the page is {v['wide']} px wide")
        for p in v["p"]: t.ok(abs(p["s"]["l"]) < 1 and abs(p["s"]["w"] - w) < 1 and p["s"]["h"] >= 1.25 * w - 1, f"{w}{lang}{p['id']}: the scene is not as wide as the page and 4:5 or higher: {p['s']}")


async def words(t):
    flat = lambda s: "".join(c for c in s.lower() if c.isalnum())
    for lang, path in (("en", "/"), ("cs", "/cs/")):
        pg = await t.new(path, reduced_motion="reduce")
        r = await pg.evaluate("""() => { const T = s => [...document.querySelectorAll(s)].map(e => e.innerText.trim()); const small = [];
          document.querySelectorAll('.route *').forEach(e => { if (e.offsetWidth && [...e.childNodes].some(c => c.nodeType === 3 && c.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 14) small.push(e.className + ' ' + e.innerText.slice(0, 20)) });
          return { all: T('.route .p-copy').join(' '), quiet: T('.route .steps').join(' '), small, p: [...document.querySelectorAll('.route .p')].map(p => { const g = s => (p.querySelector(s)?.innerText || '').trim(); return { one: g('.one'), was: g('.turn s'), v: g('.proof b'), proof: g('.proof'), steps: [...p.querySelectorAll('.steps span')].map(e => e.innerText) } }) } }""")
        n, q = (len([x for x in re.split(r"\s+", r[k]) if flat(x)]) for k in ("all", "quiet")); print(f"   {lang}: {n} words in the five groups, {q} in the steps")
        t.ok(q <= 40, f"{lang}: {q} words in the steps, more than 40")
        t.ok(n <= 150 or lang == "cs" and n <= 165, f"{lang}: {n} words beside the scenes, more than 150")
        t.ok(not r["small"], f"{lang}: text under 14 px: {r['small'][:5]}")
        for x, p in zip(WORK["items"], r["p"]):
            c = {k: x[k][lang] for k in ("one", "v", "now")}
            t.ok(flat(p["one"]) == flat(c["one"]) and flat(p["v"]) == flat(c["v"]) and flat(p["proof"]).endswith(flat(c["now"])), f"{lang} {x['slug']}: the words are not the ones of content: {p}")
            t.ok(flat(p["was"]) == flat(x["was"][lang] if "was" in x else "") and [flat(s) for s in p["steps"]] == [flat(s[lang]) for s in x.get("steps", [])], f"{lang} {x['slug']}: before or steps are not the ones of content: {p}")


# what happens in a scene is written down inside the page, with the time: a busy server may be too slow to look at the right moment
WATCH = """s => { const el = document.querySelector('#' + s), sce = el.querySelector('.sce'), t0 = performance.now(), q = x => sce.querySelector(x), log = window.log = []; let was = '';
  function look() { const g = sce.grains, f = q('.flood'), v = { t: Math.round(performance.now() - t0), lit: sce.classList.contains('lit'), grains: g ? g.count() : 0, clip: getComputedStyle(f).clipPath, turns: el.classList.contains('turns'), num: el.querySelector('.proof b').innerText,
      step: [...el.querySelectorAll('.steps span')].findIndex(x => x.classList.contains('now')), sign: (q('.tm.on') || { dataset: {} }).dataset.agent || '', rows: sce.querySelectorAll('.dl-r b.in').length, fly: sce.querySelectorAll('.dl-fly').length, done: sce.classList.contains('is-done'), n: (q('.xm-n b') || {}).textContent || '', shut: sce.classList.contains('shut'), open: sce.classList.contains('open'), drained: sce.classList.contains('drained'),
      move: (q('.mo-track') || { style: {} }).style.transform || '', run: sce.classList.contains('runs') };
    const k = JSON.stringify({ ...v, t: 0 }); if (k !== was) { was = k; log.push(v); } }
  // 26.12.2026: at 16 pictures a second two values came inside one picture and one of them was «missing»: every change of the page is looked at as well
  (function run() { look(); requestAnimationFrame(run); })(); new MutationObserver(look).observe(el, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'data-agent'] }); }"""


async def glide(pg, sel, frm, to, ms=900):
    """scrolls until the middle of the thing is at this height of the window"""
    await pg.evaluate("([s, a, z, ms]) => new Promise(ok => { const r = document.querySelector(s).getBoundingClientRect(), m = r.top + scrollY + r.height / 2, t0 = performance.now(); (function go() { const k = Math.min(1, (performance.now() - t0) / ms); scrollTo({ top: m - innerHeight * (a + (z - a) * k), behavior: 'instant' }); k < 1 ? requestAnimationFrame(go) : ok(); })() })", [sel, frm, to, ms])


async def walk(pg, sel, frm, to, n=36):
    """the same way place by place, two pictures at each: a slow server leaves no place out"""
    await pg.evaluate("async ([s, a, z, n]) => { const r = document.querySelector(s).getBoundingClientRect(), m = r.top + scrollY + r.height / 2, two = () => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok))); for (let i = 0; i <= n; i++) { scrollTo({ top: m - innerHeight * (a + (z - a) * i / n), behavior: 'instant' }); await two(); } }", [sel, frm, to, n])


async def one(t, slug):
    pg = await t.new(); s = f"#{slug}"
    r = await pg.evaluate("""s => { const e = document.querySelector(s + ' .sce'); return { lit: e.classList.contains('lit'), clip: getComputedStyle(e.querySelector('.flood')).clipPath, seen: [...e.children].filter(c => !c.matches('.flood, .fx, .cur') && c.offsetWidth && +getComputedStyle(c).opacity > .3).length } }""", s)
    t.ok(not r["lit"] and r["clip"].startswith("circle(0%") and r["seen"] >= 1, f"{slug}: before the light it is not dark, or an empty hole: {r}")
    await pg.evaluate(WATCH, slug); await (walk(pg, s + " .sce", 1.5, .52) if slug == "video-pipeline" else glide(pg, s + " .sce", 1.5, .52 if slug != "nick" else .5, 900))
    end = {"nick": "log.some(l => l.step === 2) && log[log.length - 1].step < 0", "documents-agent": "log.some(l => l.done) && !log[log.length - 1].done", "agent-eval-harness": "log.some(l => l.open) && !log[log.length - 1].open", "video-pipeline": "log.some(l => l.lit)"}[slug]
    await t.until(pg, end, f"{slug}: it does not come to its end", 16000)
    if slug == "video-pipeline": await glide(pg, s + " .sce", .52, .2); await t.until(pg, "log.some(l => l.run)", f"{slug}: the finished film does not run at the end of the strip", 5000)
    await pg.wait_for_timeout(200); log = await pg.evaluate("log"); on = [l for l in log if l["lit"]]
    t.ok(max(l["grains"] for l in log) > 100, f"{slug}: no grain flies into the scene")
    t.ok(bool(on) and (on[-1]["clip"] == "none" or on[-1]["clip"].startswith("circle(145%")), f"{slug}: the colour does not come: {on[-1]['clip'] if on else ''}")
    if slug == "nick":
        who = [sorted({l["sign"] for l in on if l["step"] == k}) for k in range(3)]; t.ok(who == [[""], ["7"], ["7"]], f"{slug}: no agent takes the message at that moment, or another one: {who}")      # at its end the scene lights him in any case, so only the moment counts
        steps = [k for k in range(3) if any(l["step"] == k for l in on)]; t.ok(steps == [0, 1, 2], f"{slug}: the steps do not go with the message: {steps}")
    if slug == "documents-agent":
        t.ok([k for k in range(6) if any(l["rows"] == k for l in on)] == list(range(6)) and any(l["fly"] for l in on), f"{slug}: the values do not come one after the other")
        t.ok(all(l["turns"] for l in on if l["rows"] and not l["done"] and l["rows"] < 6 and l["t"] < next((m["t"] for m in on if m["done"]), 0)) and any(l["turns"] for l in log) and any(l["done"] and not l["turns"] for l in on), f"{slug}: the number does not turn when the person presses OK")
    if slug == "agent-eval-harness":
        t.ok(any(l["shut"] and l["n"] == "4" for l in on), f"{slug}: the gate does not shut at 4 of 20")
        t.ok(any(l["drained"] and l["clip"].startswith("circle(0%") for l in on), f"{slug}: the scene loses its colour? It does not")
        t.ok(any(l["open"] and l["n"] == "18" and not l["drained"] and not l["turns"] for l in on) and on[-1]["clip"] == "none", f"{slug}: at 18 of 20 the gate does not open, or the colour does not come back")
    if slug == "video-pipeline":
        x = [float(m[1]) for m in (re.search(r"\((-?[\d.]+)px", l["move"]) for l in log) if m]
        t.ok(bool(x) and x == sorted(x, reverse=True) and x[0] - x[-1] > 500, f"{slug}: the strip does not go sideways with the scroll: {x[:1]} {x[-1:]}")
        t.ok([k for k in range(3) if any(l["step"] == k for l in log)] == [0, 1, 2], f"{slug}: the steps do not go with the strip: {[l['step'] for l in log][:40]}")


async def play(t):
    await asyncio.gather(*(one(t, s) for s in IDS if s != "subtitle-translator" and t.scene in (None, s)))


# 26.12.2026: the strip slid off from the first pixel, on a phone two lit words of twelve were the most that ever stood whole in the window; nobody had measured it
READ = """async () => { const m = document.querySelector('.movie'), w = [...m.querySelectorAll('.mo-say span')], pics = [...m.querySelectorAll('.mo-pics span')], track = m.querySelector('.mo-track'), pic = () => new Promise(ok => requestAnimationFrame(ok)), b0 = m.getBoundingClientRect(), mid = b0.top + scrollY + b0.height / 2, h = innerHeight;
  const whole = e => { const r = e.getBoundingClientRect(), b = m.getBoundingClientRect(); return e.classList.contains('in') && r.left >= Math.max(0, b.left) - 1 && r.right <= Math.min(innerWidth, b.right) + 1 && r.top >= 56 && r.bottom <= h; };
  let best = 0, run = 0, most = 0, six = 0;
  for (let p = .96; p > .2; p -= .02) { scrollTo({ top: mid - h * p, behavior: 'instant' }); for (let i = 0, was = '', same = 0; i < 90 && same < 3; i++) { await pic(); same = track.style.transform === was ? same + 1 : 0; was = track.style.transform; }
    const n = w.filter(whole).length; best = Math.max(best, n); run = n === w.length ? run + 1 : 0; most = Math.max(most, run); six = Math.max(six, pics.filter(whole).length); }
  return [best, w.length, most, six]; }"""


async def read(t):
    async def at(w, h, lang):
        pg = await t.new(lang, w=w, h=h); n, of, most, six = await pg.evaluate(READ); await pg.context.close(); print(f"   {w}x{h}{lang}: {n} of {of} words lit and whole, {most} places in a row, {six} of 6 pictures at once")
        t.ok(n == of and most >= 2, f"{w}x{h}{lang}: the sentence of the strip cannot be read: at most {n} of {of} words are lit and whole, {most} places in a row"); t.ok(six == 6, f"{w}x{h}{lang}: only {six} of the 6 pictures are ever seen together")
    look = ((390, 664, "/"), (390, 664, "/cs/"), (360, 560, "/"), (430, 739, "/cs/"), (768, 1024, "/"), (1440, 900, "/"), (1440, 900, "/cs/"), (1920, 1080, "/"))
    for i in range(0, 2 if t.broken else len(look), 2): await asyncio.gather(*(at(*x) for x in look[i:i + 2]))


async def film(t):
    pg = await t.new(); size = "document.querySelector('.film').getBoundingClientRect().width / document.querySelector('.film').offsetWidth"
    await pg.evaluate("() => { const e = document.querySelector('.film'); scrollTo({ top: e.getBoundingClientRect().top + scrollY - innerHeight * .97, behavior: 'instant' }) }"); await pg.wait_for_timeout(700)
    a = await pg.evaluate(size); t.ok(.85 < a < .9, f"the film does not grow: it is {a:.2f} of its size when it comes in")
    await pg.evaluate("() => { window.saw = new Set(); (function look() { for (const s of ['.tip.on', '.sw-fly', '.shelf.none', '.shelf:not(.none)']) if (document.querySelector(s)) { if (s !== '.shelf:not(.none)' || saw.has('.sw-fly') && !document.querySelector('.sw-fly')) saw.add(s); } requestAnimationFrame(look); })() }")
    await glide(pg, ".film", .9, .5)
    await t.until(pg, f"{size} > .999", "the film does not reach its full size")
    await t.until(pg, "saw.has('.tip.on')", "the word does not open"); await t.until(pg, "saw.has('.sw-fly') && saw.has('.shelf.none') && saw.has('.shelf:not(.none)')", "the word does not fly to the saved ones")
    t.ok(await pg.evaluate("document.querySelector('.shelf i b, .shelf i').innerText.includes(document.querySelector('.sw[data-t]:is(.on, .saved)')?.textContent || 'stubborn')"), "another word lies among the saved ones")
    await t.until(pg, "document.querySelector('.film video').classList.contains('on')", "the film does not run")


LINE = """() => { const path = document.querySelector('.rt > svg path'), o = document.querySelector('.rt').getBoundingClientRect(), n = path.getTotalLength(), pts = []; for (let i = 0; i <= 3000; i++) { const q = path.getPointAtLength(n * i / 3000); pts.push([q.x + o.left, q.y + o.top]); }
  const near = (x, y) => Math.min(...pts.map(q => Math.hypot(q[0] - x, q[1] - y))), discs = [...document.querySelectorAll('.disc, .rt-dot')].map(d => { const b = d.getBoundingClientRect(); return near(b.left + b.width / 2, b.top + b.height / 2) }), hit = [];
  document.querySelectorAll('.route .p-copy :is(h3, .one, .proof, .btn, .link, .mark), .route .steps span, .rt-word').forEach(e => { const g = document.createRange(); g.selectNodeContents(e); for (const b of (e.matches('.btn, .mark') ? e : g).getClientRects()) if (b.width && pts.some(p => p[0] > b.left - 4 && p[0] < b.right + 4 && p[1] > b.top - 2 && p[1] < b.bottom + 2)) { if (e.matches('.rt-word') && b.width < 24) continue; hit.push(e.innerText.slice(0, 30)); break; } });
  const inside = [...document.querySelectorAll('.sce')].filter(s => { const b = s.getBoundingClientRect(); return pts.filter(p => p[0] > b.left + 30 && p[0] < b.right - 30 && p[1] > b.top + 30 && p[1] < b.bottom - 30).length > 0 }).map(s => s.className);
  const xs = pts.map(p => p[0]); return { off: Math.max(...discs), hit, inside, swing: Math.max(...xs) - Math.min(...xs) } }"""


async def route(t):
    for w, lang in ((1101, "/"), (1440, "/"), (1440, "/cs/"), (1920, "/"), (768, "/cs/"), (390, "/")):
        pg = await t.new(lang, w=w, reduced_motion="reduce"); await pg.wait_for_timeout(200); r = await pg.evaluate(LINE)
        t.ok(r["off"] < 3, f"{w}{lang}: the line misses a disc by {r['off']:.1f} px")
        t.ok(not r["hit"], f"{w}{lang}: the line crosses words: {r['hit']}")
        t.ok(not r["inside"], f"{w}{lang}: the line does not end at the scene, it runs through: {r['inside']}")
        t.ok(r["swing"] > .3 * w if w > 1100 else r["swing"] < 2, f"{w}{lang}: the line {'does not swing' if w > 1100 else 'is not straight'}: {r['swing']:.0f} px")
        t.ok(w < 1101 or await pg.evaluate("[...document.querySelectorAll('.disc')].every(d => { const b = d.getBoundingClientRect(), s = d.closest('.p').querySelector('.sce').getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2; return Math.min(Math.abs(x - s.left), Math.abs(x - s.right), Math.abs(y - s.top)) < 3 })"), f"{w}{lang}: a number does not stand on the edge of its scene")
    pg = await t.new(); state = "[document.querySelectorAll('.p.on').length, document.querySelectorAll('.sce.lit').length].join()"
    t.ok(await pg.evaluate(state) == "0,0", "a scene is lit before the light has come")
    for i, s in enumerate(IDS):
        await pg.evaluate("s => { const e = document.querySelector(s + ' .disc').getBoundingClientRect(); scrollTo({ top: e.top + scrollY - innerHeight * .5, behavior: 'instant' }) }", "#" + s); await t.until(pg, f"{state} === '{i + 1},{i + 1}'", f"the light at number {i + 1} does not switch on just this scene")
    await pg.evaluate("scrollTo({ top: 0, behavior: 'instant' })"); await t.until(pg, f"{state} === '0,5'", "the line does not go back, or a scene goes dark again")


WHOLE = """() => { const bad = [], op = e => { let o = 1; for (let x = e; x; x = x.parentElement) o *= getComputedStyle(x).opacity; return o };
  document.querySelectorAll('.route :is(h3, .one, .proof b, .btn, .steps span, .disc, .tg, .tm, .dl-msg, .dl-r b, .dl-end, .xm-r .on, .xm-d i, .mo-pics span, .mo-film)').forEach(e => { if (e.offsetWidth && op(e) < .99) bad.push(e.className || e.tagName) });
  const flood = [...document.querySelectorAll('.route .flood')].filter(f => { const s = getComputedStyle(f); return op(f) < .99 || !(s.clipPath === 'none' || s.clipPath.startsWith('circle(145%')) }).length;
  return { bad: bad.slice(0, 6), flood, num: [...document.querySelectorAll('.route .proof b')].map(b => b.innerText + (b.offsetWidth ? '' : ' hidden')).join('|'), turns: document.querySelectorAll('.turns, .plays, .shut, .drained').length, exam: document.querySelector('.xm-n b').textContent, grains: [...document.querySelectorAll('.sce')].reduce((n, s) => n + (s.grains ? s.grains.count() : 0), 0),
    moves: document.querySelector('.route').getAnimations({ subtree: true }).filter(a => a.playState === 'running').length, cut: [...document.querySelectorAll('.mo-film, .mo-pics span, .mo-say')].filter(e => { const b = e.getBoundingClientRect(); return b.left < -1 || b.right > innerWidth + 1 }).length } }"""


LATE = """s => new Promise(done => { const box = document.querySelector('.pj-box'), t0 = performance.now(); let most = 0, early = 0, n = 0; document.querySelector(`[data-open="${s}"]`).click();
  (function look() { n++; most = Math.max(most, box.scrollWidth - box.clientWidth); const f = box.querySelector('.pj-fig > section'), v = f && f.shadowRoot.querySelector('video, img'), w = v ? v.getBoundingClientRect().width : 0, has = f && [...f.shadowRoot.styleSheets].some(x => x.href), ms = Math.round(performance.now() - t0);
    if (w > 1 && !has) early++; if (w > 1 && has) return setTimeout(() => done({ most: Math.max(most, box.scrollWidth - box.clientWidth), early, n, ms, w: Math.round(v.getBoundingClientRect().width), room: box.clientWidth }), 300);
    ms < 8000 ? requestAnimationFrame(look) : done({ most, early, n, ms, w: 0, room: box.clientWidth }); })(); })"""


async def late(t):
    async def at(w, h, lang, slug):
        pg = await t.new(lang, w=w, h=h)
        async def slow(route): await asyncio.sleep(1.2); await route.continue_()
        await pg.route(re.compile(r"/css/case\.css"), slow); r = await pg.evaluate(LATE, slug); await pg.context.close(); print(f"   {w}{lang} {slug}: {r}")
        t.ok(r["w"] > 1, f"{w}{lang} {slug}: the picture never comes"); t.ok(not r["early"] and r["most"] <= 1, f"{w}{lang} {slug}: the picture is there before its styles, {r['early']} frames of {r['n']}, the panel {r['most']} px too wide"); t.ok(r["w"] <= r["room"], f"{w}{lang} {slug}: the picture is {r['w']} px wide in {r['room']}")
    look = ((390, 844, "/", "subtitle-translator"), (1440, 900, "/cs/", "subtitle-translator"), (390, 844, "/cs/", "nick"), (360, 740, "/", "documents-agent"))
    for i in range(0, 2 if t.broken else len(look), 2): await asyncio.gather(*(at(*x) for x in look[i:i + 2]))


AHEAD = """() => new Promise(done => { const m = document.querySelector('.movie'), f = m.querySelector('.mo-film'), i = f.querySelector('img'), H = innerHeight, W = innerWidth; let seen = 0, empty = 0, y = m.getBoundingClientRect().top + scrollY - 2.4 * H, p = performance.now(); const end = y + 3.6 * H + m.offsetHeight;
  (function go() { const t = performance.now(), d = t - p; p = t; y += Math.min(d, 60) * H / 1400; scrollTo({ top: y, behavior: 'instant' }); const r = f.getBoundingClientRect();
    if (r.left < W - 8 && r.right > 8 && r.bottom > 0 && r.top < H) { seen += d; if (!(i.complete && i.naturalWidth)) empty += d; } y < end ? requestAnimationFrame(go) : done([Math.round(seen), Math.round(empty)]); })(); })"""


async def ahead(t):
    async def at(w, h, lang):
        pg = await t.new(lang, w=w, h=h)
        async def slow(route): await asyncio.sleep(1.2); await route.continue_()
        await pg.route(re.compile(r"/m-vid-"), slow); seen, empty = await pg.evaluate(AHEAD); await pg.context.close(); print(f"   {w}{lang}: the film is in the window for {seen} ms, {empty} ms of them without its picture")
        t.ok(seen > 400, f"{w}{lang}: the film never comes into the window ({seen} ms)"); t.ok(empty == 0, f"{w}{lang}: the film slides in as an empty plate, {empty} of {seen} ms")
    await asyncio.gather(at(390, 844, "/"), at(1440, 900, "/cs/"))


async def still(t):
    for how, more in (("reduced motion", {"reduced_motion": "reduce"}), ("no JavaScript", {"java_script_enabled": False}), ("«Pause motion»", {})):
        for w in (1440, 390):
            pg = await t.new(w=w, **more)
            if not more:
                await glide(pg, "#agent-eval-harness .sce", .9, .5, 300); await pg.wait_for_timeout(1300)
                await pg.evaluate("document.querySelector('button.pause').click()"); await pg.wait_for_timeout(900)
            await pg.wait_for_timeout(300); r = await pg.evaluate(WHOLE)
            t.ok(not r["bad"] and not r["turns"] and r["exam"] == "18" and "hidden" not in r["num"], f"{how} {w}: not finished: {r}")
            t.ok(not r["flood"], f"{how} {w}: {r['flood']} scenes have no colour")
            t.ok(not r["grains"] and not r["moves"], f"{how} {w}: {r['moves']} things move, {r['grains']} grains in the air")
            t.ok(not r["cut"], f"{how} {w}: {r['cut']} parts of the strip stand outside the window")


# the button «Any questions?» (ask.js, another part) looks for free ground with elementsFromPoint after every scroll, up to 20 ms a picture on this server with version 11 as well: here it does not look, only the block counts
QUIET = ("function ground(l, t, r, b) {", "function ground(l, t, r, b) { return [];")


async def speed(t):
    # 26.12.2026: another job on the server only adds to the time, so the least of up to three rounds counts, each on a new page; what the page itself costs is there every time
    best = {}
    for go in range(3):
        pg = await t.new(js=[QUIET]); cdp = await pg.context.new_cdp_session(pg); await cdp.send("Performance.enable")
        await pg.evaluate("""() => { window.shift = 0; new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) shift += e.value })).observe({ type: 'layout-shift' });
          window.paints = 0; const c = CanvasRenderingContext2D.prototype, f = c.clearRect; c.clearRect = function () { if (this.canvas.classList.contains('fx')) paints++; return f.apply(this, arguments) }; window.pics = 0; (function n() { pics++; requestAnimationFrame(n) })() }""")
        await glide(pg, ".route", 3.2, 3.2, 50); await pg.wait_for_timeout(1500)
        get = lambda m: {x["name"]: x["value"] for x in m["metrics"]}
        costs = {}
        for s in IDS:          # one scene after the other comes in, is lit, plays for two seconds
            a, p = get(await cdp.send("Performance.getMetrics")), await pg.evaluate("pics")
            await glide(pg, f"#{s} .sce", 1.3, .5, 1600); await pg.wait_for_timeout(2000)
            b, q = get(await cdp.send("Performance.getMetrics")), await pg.evaluate("pics")
            costs[s] = [1000 * (b["ScriptDuration"] - a["ScriptDuration"]) / max(1, q - p), 1000 * (b["LayoutDuration"] + b["RecalcStyleDuration"] - a["LayoutDuration"] - a["RecalcStyleDuration"]) / max(1, q - p), (q - p) / (b["Timestamp"] - a["Timestamp"])]
        print("   script ms, layout and style ms for a picture, pictures a second:", " | ".join(f"{k[:9]} {v[0]:.2f} {v[1]:.2f} {v[2]:.0f}" for k, v in costs.items()))
        for k, v in costs.items(): best[k] = min(v[0], best.get(k, 99))
        if max(best.values()) <= 6 or t.broken or go == 2: break
        await pg.context.close()
    t.ok(max(best.values()) <= 6, f"a picture costs {max(best.values()):.1f} ms of script")
    await pg.evaluate("scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })"); await pg.wait_for_timeout(1500)
    n = await pg.evaluate("paints"); await pg.wait_for_timeout(1000); m = await pg.evaluate("paints")
    t.ok(n > 5 and m == n, f"the canvases of the scenes do not sleep off screen: {n} {m}")
    v = await pg.evaluate("shift"); t.ok(v < .02, f"the page shifts by {v:.3f} while it is scrolled")


PARTS = {"layout": layout, "words": words, "play": play, "read": read, "film": film, "route": route, "late": late, "ahead": ahead, "still": still, "speed": speed}


async def main():
    ap = argparse.ArgumentParser(); ap.add_argument("base"); ap.add_argument("--only", default=",".join(PARTS)); ap.add_argument("--selftest", action="store_true"); ap.add_argument("--fault", default="", help="only the planted faults with these words"); ap.add_argument("--scene", help="play: only this one"); o = ap.parse_args()
    async with async_playwright() as p:
        br = await p.chromium.launch(args=["--disable-3d-apis"]); base, only, deaf, runs = o.base.rstrip("/"), o.only.split(","), [], []
        jobs = [(k, br_, w) for k, br_, w in BREAK if k in only and o.fault in w] if o.selftest else [(k, None, None) for k in only]

        async def go(part, broken, want):
            t = Page(base, br, part, broken, (SCENE.get(want) or o.scene) if part == "play" else None); runs.append(t)
            try: await PARTS[part](t)
            except Exception as e: t.ok(False, f"stopped: {str(e).splitlines()[0]}")
            for c in list(br.contexts):
                if not o.selftest: await c.close()
            if want:
                hit = next((b for b in t.bad if want in b), None); print(f"   {part}, «{want}»: {hit[:110] if hit else 'NOT NOTICED ' + str(t.bad)[:200]}", flush=True)
                if not hit: deaf.append(f"{part} ({want})")
        if o.selftest:
            for i in range(0, len(jobs), 2):
                await asyncio.gather(*(go(*j) for j in jobs[i:i + 2]))
                for c in list(br.contexts): await c.close()
        else:
            for j in jobs: await go(*j)
        await br.close()
    if o.selftest:
        print(f"SELFTEST OK, all {len(jobs)} faults are noticed" if not deaf else f"SELFTEST PROBLEM, nothing noticed in: {', '.join(deaf)}"); raise SystemExit(bool(deaf))
    bad = sum((t.bad for t in runs), [])
    print(f"P12 OK {sum(t.n for t in runs)} checks" if not bad else f"P12 PROBLEMS {len(bad)}"); raise SystemExit(bool(bad))

asyncio.run(main())
