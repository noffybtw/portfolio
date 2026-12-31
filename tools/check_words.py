"""check_words.py <folder with a build> [--only words,walk] [--selftest]: nothing jumps under somebody who scrolls down a page.

  words   a heading that comes in word by word (core.js, heading) is cut into words until it has come. Each word has to stand there where it stands in the heading's own text afterwards (1.5 px), and the heading has to be as high:
          every such heading of the site once (the pages of projects share one), both languages, ten widths from 320 to 1920
  walk    the pages with the most movement are walked from the top to the end like with a thumb, on a phone and a computer: no layout shift of more than .002 that the visitor did not cause himself
31.12.2026: a rule for the marks of a quote (.people i) had caught the words of the heading above it too, they are <i> while it comes in: all of them lay on one heap at the left edge, on a phone the heading was one line too low,
and when it had come everything under it jumped down by 34 px, at the very moment somebody pressed a filter. 147 calls were green, only the pass button by button had lost a press.
One browser, four pages at once, under a minute. --selftest plants that rule and a second fault, both parts have to see them. Last line: WORDS OK n checks or WORDS PROBLEMS n. Exit 1 on problems."""
import asyncio, functools, http.server, pathlib, re, sys, threading
from playwright.async_api import async_playwright

WIDTHS = (320, 360, 390, 430, 600, 768, 1024, 1280, 1440, 1920)
WALK = ("/", "/cs/", "/experience/", "/projects/", "/how-i-work/", "/work/nick/")
FAULTS = {"words": ".people i,.xp-certs i{display:inline-block;width:.42em;margin-left:-.42em}", "walk": ".people i{display:inline-block;width:.42em;margin-left:-.42em}"}
root, plant = pathlib.Path(sys.argv[1]).resolve(), ""
only = sys.argv[sys.argv.index("--only") + 1].split(",") if "--only" in sys.argv else ["words", "walk"]
bad, done = [], 0


def ok(good, what):
    global done
    done += 1
    if not good: bad.append(what); print("  BAD", what, flush=True)


class Server(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        f = pathlib.Path(self.translate_path(self.path.split("?")[0])); f = f / "index.html" if f.is_dir() else f
        if not (plant and f.suffix == ".html" and f.is_file()): return super().do_GET()
        d = f.read_text(encoding="utf-8").replace("</head>", f"<style>{plant}</style></head>", 1).encode(); self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8"); self.send_header("Content-Length", str(len(d))); self.end_headers(); self.wfile.write(d)


READY = "() => document.readyState === 'complete' && !!window.YK && (!window.ykLay || YK.done)"
# every heading that still waits (one that is on its way already has moved words): its words as they stand now, and the same words in a twin with the text put back, exactly as core.js does it at the end (it keeps the id: two Czech headings have a letter spacing of their own by it)
TWIN = """() => [...document.querySelectorAll('.mv-go')].filter(h => !h.querySelector('.wd:not(.dim)')).map(h => { const c = h.cloneNode(true); c.classList.remove('mv-go');
  [...c.querySelectorAll('span')].forEach(s => { if (s.classList.contains('wd') || s.textContent === ' ' && !s.className) s.replaceWith(s.textContent); }); c.normalize(); h.parentNode.insertBefore(c, h); h.style.display = 'none';
  const own = [], at = c.getBoundingClientRect(), walk = document.createTreeWalker(c, NodeFilter.SHOW_TEXT); for (let n; n = walk.nextNode();) for (const m of n.data.matchAll(/[^ \\n]+/g)) { const g = document.createRange(); g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length); const r = g.getClientRects()[0]; own.push([m[0], r.left - at.left, r.top - at.top, r.width]); }
  c.remove(); h.style.display = ''; const box = h.getBoundingClientRect(), cut = [...h.querySelectorAll('.wd > i')].map(i => { const g = document.createRange(); g.selectNodeContents(i); const r = g.getClientRects()[0]; return [i.textContent, r.left - box.left, r.top - box.top, r.width]; });
  return { t: h.textContent, own, cut, high: [at.height, box.height] }; })"""
SHIFTS = """(() => { const name = n => { while (n && n.nodeType !== 1) n = n.parentNode; return n ? n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (typeof n.className === 'string' && n.className ? '.' + n.className.split(' ').join('.') : '') : 'gone'; };
  window.jumps = []; new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) jumps.push([e.value, scrollY, e.sources.map(s => name(s.node) + ' ' + Math.round(s.previousRect.top) + ' > ' + Math.round(s.currentRect.top)).slice(0, 3).join(', ')]); })).observe({ type: 'layout-shift', buffered: true }); })()"""


async def words(ctx, base, path):
    p = await ctx.new_page(); await p.set_viewport_size({"width": WIDTHS[0], "height": 480}); await p.goto(base + path); await p.wait_for_function(READY, timeout=45000); await p.evaluate("document.fonts.ready.then(() => 1)"); seen = 0
    for w in WIDTHS:
        await p.set_viewport_size({"width": w, "height": 480}); await p.wait_for_timeout(50)
        for h in await p.evaluate(TWIN):
            seen += 1; off = [f"{a[0]} by {b[1] - a[1]:.0f}/{b[2] - a[2]:.0f} px, {b[3] - a[3]:.1f} wider" for a, b in zip(h["own"], h["cut"]) if abs(b[1] - a[1]) > 1.5 or abs(b[2] - a[2]) > 1.5 or abs(b[3] - a[3]) > 1.5]
            ok(len(h["own"]) == len(h["cut"]) > 0 and not off and abs(h["high"][0] - h["high"][1]) < 1, f"words {path} {w}: «{h['t']}» comes in elsewhere than it stays, {', '.join(off[:3])}, height {h['high'][1]:.0f} and then {h['high'][0]:.0f}")
    ok(seen >= len(WIDTHS) // 2, f"words {path}: only {seen} headings measured"); await p.close()


async def walk(b, base, path, phone):
    c = await b.new_context(viewport={"width": 390, "height": 844} if phone else {"width": 1440, "height": 900}, is_mobile=phone, has_touch=phone); await c.add_init_script(SHIFTS); p = await c.new_page(); await p.goto(base + path); await p.wait_for_function(READY, timeout=45000); await p.evaluate("jumps.length = 0")      # the opening has a check of its own (check_h11.py)
    n = await p.evaluate("""async () => { let n = 0; const rest = ms => new Promise(r => setTimeout(r, ms)); while (scrollY + innerHeight < document.documentElement.scrollHeight - 2 && n < 200) { scrollBy({ top: innerHeight * .55, behavior: 'instant' }); n++; await rest(240); } await rest(900); return n; }""")
    j = [x for x in await p.evaluate("jumps") if x[0] > .002]; ok(n > 1 and not j, f"walk {path} {'phone' if phone else 'computer'}: " + (f"{len(j)} jumps, " + "; ".join(f"{x[0]:.3f} at {x[1]:.0f} px: {x[2]}" for x in j[:3]) if n > 1 else "not walked")); await c.close()


async def run(parts):
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Server, directory=str(root))); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start(); base = f"http://127.0.0.1:{srv.server_address[1]}"; room = asyncio.Semaphore(4)
    async def one(job):
        async with room: await job
    async with async_playwright() as pw:
        b = await pw.chromium.launch(); jobs = []
        if "words" in parts:
            ctx = await b.new_context(viewport={"width": 320, "height": 480}); at, known = [], set()
            for f in sorted(root.rglob("index.html"), key=lambda f: (len(f.parts), str(f))):
                heads = {re.sub(r"<[^>]+>|\s+", " ", h).strip() for h in re.findall(r"<h[1-4][^>]*(?:\sdata-words|class=\"[^\"]*\bmv-h\b)[^>]*>(.*?)</h", f.read_text(encoding="utf-8"), re.S)}
                if heads - known: at.append("/" + str(f.relative_to(root)).removesuffix("index.html")); known |= heads
            ok(len(at) >= 8 and len(known) >= 20, f"words: only {len(known)} headings on {len(at)} pages"); jobs += [words(ctx, base, x) for x in (at if not plant else ["/"])]
        if "walk" in parts: jobs += [walk(b, base, x, ph) for x in (WALK if not plant else ["/"]) for ph in ((True, False) if not plant else (True,))]
        await asyncio.gather(*(one(j) for j in jobs)); await b.close()
    srv.shutdown()

if "--selftest" in sys.argv:
    missed = []
    for part, css in FAULTS.items():
        plant, bad, done = css, [], 0; asyncio.run(run([part])); print(f"  {part}: {'found, ' + bad[0][:150] if bad else 'MISSED'}"); missed += [] if any(x.startswith(part) for x in bad) else [part]
    print("SELFTEST " + (f"PROBLEMS: {missed} missed" if missed else f"OK, {len(FAULTS)} planted faults found")); sys.exit(bool(missed))
asyncio.run(run(only)); print(f"WORDS PROBLEMS {len(bad)}" if bad else f"WORDS OK {done} checks"); sys.exit(bool(bad))
