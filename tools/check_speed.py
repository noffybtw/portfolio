#!/usr/bin/env python3
"""check_speed.py <folder with a build> [--pages /,/cs/]: how the home page comes on a slow phone (1.6 Mbit/s, 150 ms, a processor four times slower), measured so that a busy machine does not change the answer:
what goes over the line is counted in bytes and in order, the work of the page in processor time, never by the clock.

  words    the page and its style, everything the first words need, are at most 60 KB
  photo    the largest picture of the first screen is an AVIF of at most 100 KB, and everything on the line until it is there is at most 270 KB
  script   home.js is asked for only when the photo is there
  work     what holds the page after the first words (every task over 50 ms, the part above 50) is at most 650 ms together, the better one of two openings
  still    nothing jumps while the page opens (layout shift at most .02)
  him      the grains have gathered him within 12 s after the page is loaded, and the page says no error (30.12.2026: a function and a variable of one name, the whole first screen stood without him)
  away     somebody who chose Czech earlier is sent on from / to /cs/, which answers 1.5 s late: the page he leaves starts no script (30.12.2026: it ran on a page without a body)
Every browser is opened by this file itself. Last line: SPEED OK n checks or SPEED PROBLEMS n. Exit 1 on problems."""
import argparse, functools, gzip, http.server, json, os, sys, threading, time
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser(); ap.add_argument("folder"); ap.add_argument("--pages", default="/,/cs/"); a = ap.parse_args(); bad, done, late = [], 0, {}      # late: an address and the seconds its answer takes
CATS = ["devtools.timeline", "toplevel", "loading", "disabled-by-default-devtools.timeline", "__metadata"]
SEEN = """() => { window.__big = null; window.__shift = 0; new PerformanceObserver(l => l.getEntries().forEach(e => { window.__big = { src: e.url, tag: e.element && e.element.className, w: e.size }; })).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) window.__shift += e.value; })).observe({ type: 'layout-shift', buffered: true }); }"""


def ok(good, what):
    global done
    done += 1; print(f"  {'ok ' if good else 'BAD'} {what}", flush=True)
    if not good: bad.append(what)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *x): pass
    def do_GET(self):                                                     # text goes packed, as on the real site: the page alone has 200 KB and more unpacked
        time.sleep(late.get(self.path, 0)); p = self.translate_path(self.path); p = os.path.join(p, "index.html") if os.path.isdir(p) else p
        if not p.endswith((".html", ".css", ".js", ".json", ".svg")) or not os.path.isfile(p): super().do_GET(); return
        raw = gzip.compress(open(p, "rb").read(), 9); self.send_response(200); self.send_header("Content-Type", self.guess_type(p)); self.send_header("Content-Encoding", "gzip"); self.send_header("Content-Length", str(len(raw))); self.end_headers(); self.wfile.write(raw)


def weight(path):                                                         # what the line carries: text is packed on the way, pictures and fonts are packed already
    p = os.path.join(a.folder, path.lstrip("/")); p = os.path.join(p, "index.html") if os.path.isdir(p) else p
    if not os.path.isfile(p): return 0
    raw = open(p, "rb").read(); return len(gzip.compress(raw, 9)) if p.endswith((".html", ".css", ".js", ".json", ".svg")) else len(raw)


def opening(b, url):
    c = b.new_context(viewport={"width": 412, "height": 823}, is_mobile=True, has_touch=True, device_scale_factor=1.75); p = c.new_page(); errors = []; p.on("pageerror", lambda e: errors.append(str(e)[:120])); p.add_init_script(f"({SEEN})()"); k = c.new_cdp_session(p); asked, there, order = {}, {}, []
    k.on("Network.requestWillBeSent", lambda e: (asked.setdefault(e["requestId"], (e["request"]["url"], e["timestamp"])), order.append(e["requestId"]))); k.on("Network.loadingFinished", lambda e: there.setdefault(e["requestId"], e["timestamp"]))
    k.send("Network.enable"); k.send("Network.emulateNetworkConditions", {"offline": False, "latency": 150, "downloadThroughput": 1.6e6 / 8, "uploadThroughput": 750e3 / 8})
    b.start_tracing(page=p, categories=CATS); p.goto(url, wait_until="load"); p.wait_for_timeout(4000); ev = json.loads(b.stop_tracing())["traceEvents"]; big, shift = p.evaluate("[window.__big, window.__shift]")
    try: p.wait_for_function("document.querySelector('.hero').classList.contains('him')", timeout=12000); him = True
    except Exception: him = False
    c.close()
    main = {(e["pid"], e["tid"]) for e in ev if e.get("name") == "thread_name" and e["args"].get("name") == "CrRendererMain"}; first = {e["pid"]: e["ts"] for e in ev if e.get("name") == "firstContentfulPaint"}; pid = next(iter(first))
    work = sum(max(0, e["tdur"] / 250 - 50) for e in ev if (e.get("pid"), e.get("tid")) in main and e["pid"] == pid and e.get("ph") == "X" and e["name"] == "RunTask" and "tdur" in e and e["ts"] + e["dur"] > first[pid])
    files = [(asked[i][0].split("?")[0].replace(url.split("/", 3)[0] + "//" + url.split("/", 3)[2], ""), asked[i][1], there.get(i, 9e9)) for i in dict.fromkeys(order) if asked[i][0].startswith("http")]
    return files, big, shift, work, errors, him


def away(b, base):
    late["/cs/"] = 1.5; c = b.new_context(); c.add_init_script("try { localStorage.setItem('yk-lang', 'cs') } catch (e) {}"); p = c.new_page(); errors, asked = [], []
    p.on("pageerror", lambda e: errors.append(str(e)[:120])); p.on("request", lambda r: asked.append(r.url) if r.url.split("?")[0].endswith("home.js") else None); p.goto(base + "/", wait_until="load")
    try: p.wait_for_function("document.documentElement.lang === 'cs' && !!window.YK", timeout=15000); there = True
    except Exception: there = False
    late.clear(); c.close(); ok(there and not errors and len(asked) == 1, f"away: {'sent on to /cs/' if there else 'never came to /cs/'}, home.js asked for {len(asked)} times, errors: {errors[:1] or 'none'}")


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=a.folder)); threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for page in a.pages.split(","):
        runs = [opening(b, f"http://127.0.0.1:{srv.server_port}{page}") for _ in range(2)]; files, big, shift, work, _, _ = min(runs, key=lambda r: r[3]); shift = max(r[2] for r in runs); errors = [e for r in runs for e in r[4]]; print(page)
        first = [f for f, s, e in files if f == page or f.endswith("home.css")]; kb = sum(map(weight, first)) / 1024; ok(kb <= 60, f"words: {kb:.0f} KB before the first words can stand ({', '.join(first)}), at most 60")
        src = (big or {}).get("src", "").split("?")[0]; name = "/" + src.split("/", 3)[-1] if src else "no picture"; end = next((e for f, s, e in files if f == name), 0); size = weight(name) / 1024
        ok("base" in str((big or {}).get("tag")) and name.endswith(".avif") and size <= 100, f"photo: the largest thing of the first screen is {name}, {size:.0f} KB, an AVIF of at most 100")
        with_it = [f for f, s, e in files if s < end]; kb = sum(map(weight, with_it)) / 1024; ok(end and kb <= 270, f"photo: {kb:.0f} KB in {len(with_it)} files on the line until it is there, at most 270")
        js = [s for f, s, e in files if f.endswith("home.js")]; ok(bool(js) and bool(end) and js[0] >= end, f"script: asked for {(js[0] - end) * 1000 if js and end else 0:.0f} ms after the photo")
        ok(work <= 650, f"work: {work:.0f} ms hold the page after the first words, at most 650 (the other opening {max(r[3] for r in runs):.0f})"); ok(shift <= .02, f"still: the page jumps by {shift:.3f}, at most .02")
        ok(all(r[5] for r in runs), "him: the grains have gathered him within 12 s after the page is loaded"); ok(not errors, f"him: errors of the page: {errors[:2] or 'none'}")
    away(b, f"http://127.0.0.1:{srv.server_port}"); b.close()
print(f"SPEED OK {done} checks" if not bad else f"SPEED PROBLEMS {len(bad)}"); sys.exit(bool(bad))
