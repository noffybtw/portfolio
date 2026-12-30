"""check_m12.py <folder with a build> [--only press,midway,quiet,narrow,fade] [--at "dark 1440,light 390"] [--selftest]: what was repaired after the parts of version 12 were joined.

  press   the places of the ten names are searched ahead, in a quiet moment after he has gathered: the first press only shows them. Measured on one and the same machine, a page that may search ahead against
          a page that may not: at most 60 % of the time, and the places and the ways are the same to the pixel
  midway  since 30.12.2026 the search goes in small steps: a press while it is under way brings it to its end instead of beginning anew. Stopped after some steps, then pressed: the places and the ways are the same as with a whole search,
          and the press does less of the counting than a whole one (V8's own count of the calls, no clock)
  quiet   the search ahead changes nothing that one sees: the first screen before and after it, 0 px
  narrow  no page is ever wider than the window, from its first moment on and scrolled down to its end (360, 390, 430, 700, 900 px, or --widths). 26.12.2026: a word bubble hung out until its script had run (422 px on a phone of 390, for half a second);
          the grains of a scene are drawn 60 px over its edges (450 px, and the button of the assistant went out of the picture with it)
  fade    the language link of the phone's menu: the soft change to the other page is never broken off. The browser itself leaves the fade out when a change of page takes over four seconds: such a change says something
          about the server and not about the site, it is written down with its time and made again. Six changes have to be measured, otherwise the part is red
Every browser is opened by this file itself: start it through slot.sh, one view with --at takes half a minute. --selftest breaks each part, every broken part has to fail.
Last line: M12 OK n checks or M12 PROBLEMS n. Exit 1 on problems."""
import functools, http.server, io, sys, threading, time
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
NEVER = "window.requestIdleCallback = () => 0"                               # a page that never finds a quiet moment
SIZE = {390: 844, 768: 1024, 1024: 768, 1440: 900, 1920: 1080}
WHOLE = "document.querySelector('.hero').dataset.him && document.fonts.status === 'loaded' && !document.documentElement.classList.contains('intro')"
PRESS = """() => { const b = document.querySelector('.meet button'), t = performance.now(); b.click(); const ms = performance.now() - t;
  return { ms, at: [...document.querySelectorAll('#agents li')].map(li => [li.hidden, li.style.transform, (li.way || []).map(v => +(+v).toFixed(2)), li.near, li.querySelector('span').style.cssText]) } }"""
arg = lambda n, d: sys.argv[sys.argv.index(n) + 1] if n in sys.argv else d
bad, done = [], 0


def ok(good, what):
    global done
    done += 1
    print(("  ok  " if good else "  BAD ") + what, flush=True)
    if not good: bad.append(what)


def serve(root):
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=root)); threading.Thread(target=s.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{s.server_port}"


def page(b, w, never, **more):
    p = b.new_context(viewport={"width": w, "height": SIZE[w]}, **more).new_page(); p.set_default_timeout(60000); p.on("pageerror", lambda e: ok(False, f"script error {e}"))
    if never: p.add_init_script(NEVER)
    return p


def press(b, url, broken=False):
    for theme, w in views():
        ms, at, ready = {True: [], False: []}, {}, True
        for _ in range(2):
            for never in (True, False):
                p = page(b, w, never or broken); p.goto(f"{url}/?theme={theme}&grains=keep&loose=0"); p.wait_for_function(WHOLE); p.wait_for_timeout(300 if never else 1600)          # grains=keep: this server has no graphics card
                if not never:
                    try: p.wait_for_function("document.querySelector('.hero').dataset.names", timeout=20000)
                    except Exception: ready = False
                r = p.evaluate(PRESS); ms[never].append(r["ms"]); at[never] = r["at"]; p.context.close()
        a, c = min(ms[False]), min(ms[True])
        ok(ready, f"press {theme} {w}: the places are {'ready' if ready else 'NOT ready'} before the press")
        ok(a <= .6 * c, f"press {theme} {w}: the first press takes {a:.0f} ms, with the search in it {c:.0f} ms")
        ok(at[True] == at[False], f"press {theme} {w}: the same places and ways as with a search at the press")


PART = """(() => { const real = window.requestIdleCallback; let left = %d; window.requestIdleCallback = (fn, o) => !String(fn).includes('.next()') ? real.call(window, fn, o)
  : left-- > 0 ? setTimeout(() => fn({ didTimeout: true, timeRemaining: () => 0 }), 20) : (window.__stopped = true, 0) })()"""


def midway(b, url, broken=False):
    for theme, w in views():
        full, count, mid = None, 0, 0
        for steps in (0, 1, 3, 7):
            p = page(b, w, not steps)
            if steps: p.add_init_script(PART % steps)
            p.goto(f"{url}/?theme={theme}&grains=keep&loose=0"); p.wait_for_function(WHOLE); p.wait_for_timeout(300)
            if steps: p.wait_for_function("window.__stopped || document.querySelector('.hero').dataset.names", timeout=30000)
            half = p.evaluate("!document.querySelector('.hero').dataset.names"); c = p.context.new_cdp_session(p); c.send("Profiler.enable"); c.send("Profiler.startPreciseCoverage", {"callCount": True, "detailed": False}); c.send("Profiler.takePreciseCoverage")
            at = p.evaluate(PRESS)["at"]; n = sum(f["ranges"][0]["count"] for s in c.send("Profiler.takePreciseCoverage")["result"] for f in s["functions"] if f["functionName"] in ("strain", "cross", "hits")); p.context.close()
            if not steps: full, count = at, n; ok(n > 100, f"midway {theme} {w}: a whole search makes {n} calls"); continue
            if broken: at[3][1] = "none"
            if not half: continue
            mid += 1; ok(at == full, f"midway {theme} {w}: stopped after {steps} steps, the places and ways are {'the same' if at == full else 'OTHER ones'}"); ok(n < count if steps == 7 else n <= count, f"midway {theme} {w}: stopped after {steps} steps, the press makes {n} of {count} calls")      # the first steps only measure
        ok(mid > 0, f"midway {theme} {w}: pressed {mid} times in the middle of the search")


def quiet(b, url, broken=False):
    for theme, w in views():
        p = page(b, w, True, reduced_motion="reduce"); p.goto(f"{url}/?theme={theme}"); p.wait_for_load_state("load"); p.wait_for_timeout(2500); p.add_style_tag(content=".local, .read, .lang, .lang *, .ask, [class*=ask-] { visibility: hidden !important; }")          # the clock, the question about the language, the switch in the header that offers the other language for some seconds (29.12.2026: 1432 px of it were taken for the search) and the assistant come and go by themselves
        grab = lambda: np.asarray(Image.open(io.BytesIO(p.screenshot())).convert("RGB"), int); one = grab()
        p.evaluate("document.querySelector('.meet button').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }))"); p.wait_for_timeout(400)
        if broken: p.add_style_tag(content=".js .agents { visibility: visible !important; } .js .agents li { opacity: 1 !important; }")
        n = int((np.abs(grab() - one).max(2) > 8).sum()); ok(p.evaluate("!!document.querySelector('.hero').dataset.names"), f"quiet {theme} {w}: the pointer on the button starts the search")
        ok(n == 0, f"quiet {theme} {w}: {n} px of the closed first screen change"); p.context.close()


WIDE = "window.__w = 0; const look = () => { const d = document.documentElement; if (d) __w = Math.max(__w, d.scrollWidth); if (performance.now() < 3000) requestAnimationFrame(look) }; requestAnimationFrame(look)"
FADE = "window.__f = 'no fade at all'; addEventListener('pagereveal', e => { window.__at = performance.timeOrigin + performance.now(); if (e.viewTransition) { __f = 'waits'; e.viewTransition.ready.then(() => { __f = 'ready' }, x => { __f = x.name + ': ' + x.message }) } })"
HANGS = "new MutationObserver((l, o) => { if (document.head) { o.disconnect(); const s = document.createElement('style'); s.textContent = '.tip { left: 62% !important; } main { overflow-x: visible !important; }'; document.head.append(s) } }).observe(document, { childList: true, subtree: true })"      # planted: the page as it was before the two repairs


def phone(b, w, *scripts):
    c = b.new_context(viewport={"width": w, "height": 844}, is_mobile=True, has_touch=True)
    for x in scripts: c.add_init_script(x)
    p = c.new_page(); p.set_default_timeout(30000); return p


def narrow(b, url, broken=False):
    for w in ((390,) if broken else [int(x) for x in arg("--widths", "360,390,430,700,900").split(",")]):
        p, most, t = phone(b, w, WIDE, *([HANGS] if broken else [])), {}, time.time()
        for path in ("/", "/cs/", "/", "/work/nick/", "/cs/privacy/"):
            p.goto(url + path); p.wait_for_timeout(1300); most[path] = max(most.get(path, 0), p.evaluate("Math.max(__w, document.documentElement.scrollWidth)"))
        for path in ("/",) if broken else ("/", "/cs/"):
            p.goto(url + path); p.wait_for_timeout(700)
            most[path + " scrolled"] = p.evaluate("async () => { let m = 0; for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo({ top: y, behavior: 'instant' }); await new Promise(r => setTimeout(r, 90)); m = Math.max(m, document.documentElement.scrollWidth) } return m }")
        over = {k: v for k, v in most.items() if v > w}; ok(not over, f"narrow {w}: {'wider than the window: ' + str(over) if over else 'never wider than the window'} ({time.time() - t:.0f} s)"); p.context.close()


def fade(b, url, broken=False):
    p, seen, slow = phone(b, 390, FADE, *([HANGS] if broken else [])), [], []; p.goto(url + "/")
    while len(seen) < 6 and len(slow) < 8:
        p.wait_for_timeout(1300); p.locator(".burger").tap(); p.wait_for_timeout(600); t = time.time()      # like a thumb: a click by script before the page has loaded replaces it without any fade
        with p.expect_navigation(): p.locator("#menu .lang a").first.tap()
        p.wait_for_timeout(1000); how, at = p.evaluate("[__f, window.__at || performance.timeOrigin + performance.now()]"); took = at / 1000 - t; print(f"      {took:4.1f} s  {how}", flush=True)
        (slow if how == "no fade at all" and took > 3.5 else seen).append(how)
    red = [v for v in seen if v != "ready"]; ok(not red and len(seen) == 6, f"fade 390: whole {seen.count('ready')} of {len(seen)} times{', broken off: ' + red[0] if red else ''}{f', {len(slow)} changes took too long to be measured' if slow else ''}"); p.context.close()


views = lambda: [(t, int(w)) for t, w in (v.split() for v in arg("--at", "dark 1440,light 390").split(","))]
PARTS, WANT = {"press": press, "midway": midway, "quiet": quiet, "narrow": narrow, "fade": fade}, {"press": "NOT ready", "midway": "OTHER ones", "quiet": "px of the closed", "narrow": "'/': 422&'/ scrolled': 450", "fade": "broken off"}
if __name__ == "__main__":
    with sync_playwright() as pw:
        b, url = pw.chromium.launch(args=ARGS), serve(sys.argv[1])
        for name in arg("--only", ",".join(PARTS)).split(","):
            if "--selftest" not in sys.argv: PARTS[name](b, url); continue
            before = len(bad); PARTS[name](b, url, True); found = [x for x in bad[before:] if x.startswith(name) and all(t in x for t in WANT[name].split("&"))]; del bad[before:]
            print("  broken on purpose:", name, "found" if found else "NOT FOUND", flush=True)
            if not found: bad.append(f"missed {name}")
        b.close()
    print(f"M12 PROBLEMS {len(bad)}" if bad else f"M12 OK {done} checks"); sys.exit(bool(bad))
