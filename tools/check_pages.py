#!/usr/bin/env python3
"""check_pages.py <base-url> [widths=1440,360] [only-pages-containing]: visit every page (home EN/CS, 26 case pages, 404) with Playwright.
Per page and width: HTTP status, console errors, failed requests, horizontal overflow, broken local links/srcs
(HEAD each once), images without alt, img/video without width/height, duplicate ids, number of <h1>.
A page that does not load (timeout, network error) gets one more try on a fresh page; failing twice is a problem
and the run goes on. CHECK_NAV_MS = navigation timeout (default 30000), CHECK_SHARD=i/n = every n-th page from i.
Last line: PAGES OK n/n  or  PAGES PROBLEMS <list>. Exit 1 on problems."""
import json
import os
import sys
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright, Error as PWError

base = sys.argv[1].rstrip("/")
widths = [int(w) for w in (sys.argv[2] if len(sys.argv) > 2 else "1440,360").split(",")]
C = json.loads((Path(__file__).resolve().parent.parent / "content" / "content.json").read_text())
pages = ["/", "/cs/"] + [f"/work/{p['slug']}/" for p in C["projects"]] + [f"/cs/work/{p['slug']}/" for p in C["projects"]] + ["/404.html"]
if len(sys.argv) > 3:  # optional: only pages containing this string
    pages = [p for p in pages if sys.argv[3] in p]
if os.environ.get("CHECK_SHARD"):  # "i/n": every n-th page from i, to run n copies side by side
    si, sn = map(int, os.environ["CHECK_SHARD"].split("/"))
    pages = pages[si::sn]
NAV_MS = int(os.environ.get("CHECK_NAV_MS", "30000"))

head_cache = {}


def head(url):
    if url not in head_cache:
        try:
            req = urllib.request.Request(url, method="HEAD")
            head_cache[url] = urllib.request.urlopen(req, timeout=10).status
        except urllib.error.HTTPError as e:
            head_cache[url] = e.code
        except Exception as e:  # noqa
            head_cache[url] = str(e)
    return head_cache[url]


JS = """() => {
  const out = {};
  out.overflow = document.documentElement.scrollWidth > innerWidth;
  out.h1 = document.querySelectorAll('h1').length;
  out.noalt = [...document.querySelectorAll('img')].filter(i => !i.hasAttribute('alt')).map(i => i.getAttribute('src'));
  out.nosize = [...document.querySelectorAll('img,video')].filter(i => !i.getAttribute('width') || !i.getAttribute('height')).map(i => i.getAttribute('src') || i.currentSrc || i.outerHTML.slice(0, 60));
  const ids = [...document.querySelectorAll('[id]')].map(e => e.id); out.dupids = ids.filter((x, i) => ids.indexOf(x) !== i);
  const refs = new Set();
  document.querySelectorAll('a[href],link[href]').forEach(a => refs.add(a.getAttribute('href')));
  document.querySelectorAll('[src]').forEach(a => refs.add(a.getAttribute('src')));
  document.querySelectorAll('[srcset]').forEach(a => a.getAttribute('srcset').split(',').forEach(s => refs.add(s.trim().split(' ')[0])));
  document.querySelectorAll('video[poster]').forEach(v => refs.add(v.getAttribute('poster')));
  out.refs = [...refs];
  out.anchors = [...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute('href')).filter(h => h.length > 1 && !document.getElementById(h.slice(1)));
  return out;
}"""

problems, ok = [], 0
with sync_playwright() as pw:
    br = pw.chromium.launch()
    for w in widths:
        ctx = br.new_context(viewport={"width": w, "height": 900 if w > 800 else 780})
        ctx.set_default_navigation_timeout(NAV_MS)
        for path in pages:
            load_err = ""
            for attempt in (1, 2):
                pg = ctx.new_page()
                errs, failed = [], []
                pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
                pg.on("pageerror", lambda e: errs.append(str(e)))
                pg.on("requestfailed", lambda r: failed.append(r.url))
                pg.on("response", lambda r: failed.append(f"{r.status} {r.url}") if r.status >= 400 and not r.url.endswith("/404.html") else None)
                try:
                    resp = pg.goto(base + path, wait_until="load")
                    break
                except PWError as e:
                    load_err = str(e).splitlines()[0]
                    pg.close()
            else:
                print(f"{w:5d} {path:42s} PROBLEM not loaded twice: {load_err}")
                problems.append(f"{w}{path}")
                continue
            status = resp.status if resp else 0
            # scroll through so lazy media and observers fire
            h = pg.evaluate("document.documentElement.scrollHeight")
            for y in range(0, h, 700):
                pg.evaluate(f"window.scrollTo(0,{y})")
                pg.wait_for_timeout(40)
            pg.wait_for_timeout(300)
            r = pg.evaluate(JS)
            broken = []
            for ref in r["refs"]:
                if not ref or ref.startswith(("http", "mailto:", "#", "data:", "tel:")):
                    continue
                u = base + ref.split("#")[0] if ref.startswith("/") else base + path + ref
                s = head(u)
                if s != 200:
                    broken.append(f"{ref}={s}")
            want = 404 if path == "/404.html" and False else 200
            pr = []
            if status != want:
                pr.append(f"status {status}")
            if errs:
                pr.append(f"console {errs[:3]}")
            if failed:
                pr.append(f"failed {failed[:3]}")
            if r["overflow"]:
                pr.append("overflow-x")
            if broken:
                pr.append(f"broken {broken[:5]}")
            if r["noalt"]:
                pr.append(f"no alt {r['noalt'][:3]}")
            if r["nosize"]:
                pr.append(f"no size {r['nosize'][:3]}")
            if r["dupids"]:
                pr.append(f"dup ids {r['dupids'][:3]}")
            if r["h1"] != 1:
                pr.append(f"h1={r['h1']}")
            if r["anchors"]:
                pr.append(f"dead anchors {r['anchors'][:3]}")
            print(f"{w:5d} {path:42s} {status} err={len(errs)} fail={len(failed)} h1={r['h1']} {'OK' if not pr else 'PROBLEM ' + '; '.join(pr)}" + (f" retry after: {load_err}" if attempt == 2 else ""))
            if pr:
                problems.append(f"{w}{path}")
            else:
                ok += 1
            pg.close()
        ctx.close()
    br.close()
total = len(pages) * len(widths)
if problems:
    print("PAGES PROBLEMS", " ".join(problems))
    sys.exit(1)
print(f"PAGES OK {ok}/{total}")
