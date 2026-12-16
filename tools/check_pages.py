"""check_pages.py <base-url> [widths=1440,360]: visits every page (from sitemap.xml + /404.html) with Playwright.

Per page and width: HTTP status, console errors, failed requests, horizontal overflow, broken local links and srcs
(HEAD each once), images without alt, images without width/height, duplicate ids, number of <h1>.
A page that does not load (timeout, network error) gets one more try on a fresh page; failing twice is a problem
and the run goes on. CHECK_NAV_MS = navigation timeout (default 30000), CHECK_SHARD=i/n = every n-th page from i.
Last line: PAGES OK n/n or PAGES PROBLEMS <list>. Exit 1 on problems."""
import os, re, sys, urllib.request, urllib.error
from urllib.parse import urljoin, urlparse
from playwright.sync_api import sync_playwright, Error as PWError

base = sys.argv[1].rstrip("/")
widths = [int(w) for w in (sys.argv[2] if len(sys.argv) > 2 else "1440,360").split(",")]
sm = urllib.request.urlopen(base + "/sitemap.xml").read().decode()
paths = sorted(set(urlparse(u).path for u in re.findall(r"<loc>([^<]+)</loc>", sm))) + ["/404.html"]
if os.environ.get("CHECK_SHARD"):  # "i/n": every n-th page from i, to run n copies side by side
    si, sn = map(int, os.environ["CHECK_SHARD"].split("/"))
    paths = paths[si::sn]
NAV_MS = int(os.environ.get("CHECK_NAV_MS", "30000"))
head_cache = {}


def head(url):
    if url not in head_cache:
        try:
            req = urllib.request.Request(url, method="HEAD")
            head_cache[url] = urllib.request.urlopen(req).status
        except urllib.error.HTTPError as e:
            head_cache[url] = e.code
        except Exception:
            head_cache[url] = 0
    return head_cache[url]


JS = """() => {
  const q = s => Array.from(document.querySelectorAll(s));
  const refs = [];
  q('a[href]').forEach(a => refs.push(a.getAttribute('href')));
  q('img[src],source[src],video[poster],link[href],script[src]').forEach(e => refs.push(e.getAttribute('src') || e.getAttribute('poster') || e.getAttribute('href')));
  q('video[poster]').forEach(e => refs.push(e.getAttribute('poster')));
  q('source[srcset],img[srcset]').forEach(e => e.getAttribute('srcset').split(',').forEach(p => refs.push(p.trim().split(' ')[0])));
  const ids = {}; q('[id]').forEach(e => ids[e.id] = (ids[e.id] || 0) + 1);
  return {
    refs,
    noalt: q('img').filter(i => !i.hasAttribute('alt')).map(i => i.getAttribute('src')),
    nosize: q('img').filter(i => !i.getAttribute('width') || !i.getAttribute('height')).map(i => i.getAttribute('src')),
    dup: Object.keys(ids).filter(k => ids[k] > 1),
    h1: q('h1').length,
    sw: document.documentElement.scrollWidth, iw: window.innerWidth,
  };
}"""

problems, ok, total = [], 0, 0
with sync_playwright() as p:
    b = p.chromium.launch()
    for w in widths:
        m = w < 700
        ctx = b.new_context(viewport={"width": w, "height": 844 if m else 900}, is_mobile=m, has_touch=m)
        ctx.set_default_navigation_timeout(NAV_MS)
        for path in paths:
            total += 1
            load_err = ""
            for attempt in (1, 2):
                pg = ctx.new_page()
                errs, failed = [], []
                pg.on("console", lambda x: errs.append(x.text) if x.type == "error" else None)
                pg.on("pageerror", lambda e: errs.append(str(e)))
                pg.on("requestfailed", lambda r: failed.append(r.url + " " + (r.failure or "")))
                pg.on("response", lambda r: failed.append(f"{r.url} {r.status}") if r.status >= 400 and not r.url.endswith("/404.html") else None)
                try:
                    resp = pg.goto(base + path, wait_until="networkidle")
                    break
                except PWError as e:
                    load_err = str(e).splitlines()[0]
                    pg.close()
            else:
                print(f"{w:>5} {path:<38} not loaded twice  <- {load_err}")
                problems.append(f"{w}{path}: not loaded twice: {load_err}")
                continue
            status = resp.status if resp else 0
            # scroll through so lazy media and observers run
            H = pg.evaluate("document.documentElement.scrollHeight")
            y = 0
            while y < H:
                y += 700
                pg.evaluate(f"window.scrollTo(0,{y})")
                pg.wait_for_timeout(60)
            pg.wait_for_timeout(300)
            r = pg.evaluate(JS)
            broken = []
            for ref in set(r["refs"]):
                if not ref or ref.startswith(("mailto:", "tel:", "#", "javascript:", "data:")):
                    continue
                full = urljoin(base + path, ref)
                if not full.startswith(base):
                    continue
                full = full.split("#")[0]
                if head(full) != 200:
                    broken.append(f"{ref} {head(full)}")
            want = 404 if path == "/404.html" else 200
            issues = []
            if status != 200 and not (path == "/404.html" and status in (200, 404)):
                issues.append(f"status {status}")
            if errs: issues.append(f"console {errs[:2]}")
            if failed: issues.append(f"failed {failed[:3]}")
            if r["sw"] > r["iw"]: issues.append(f"overflow {r['sw']}>{r['iw']}")
            if broken: issues.append(f"broken {broken[:4]}")
            if r["noalt"]: issues.append(f"noalt {r['noalt'][:3]}")
            if r["nosize"]: issues.append(f"nosize {r['nosize'][:3]}")
            if r["dup"]: issues.append(f"dup-ids {r['dup'][:5]}")
            if r["h1"] != 1: issues.append(f"h1={r['h1']}")
            line = f"{w:>5} {path:<38} {status} err={len(errs)} fail={len(failed)} overflow={'yes' if r['sw'] > r['iw'] else 'no'} broken={len(broken)} noalt={len(r['noalt'])} nosize={len(r['nosize'])} dup={len(r['dup'])} h1={r['h1']}"
            if attempt == 2: line += f" retry after: {load_err}"
            print(line + ("  <- " + "; ".join(issues) if issues else ""))
            if issues: problems.append(f"{w}{path}: " + "; ".join(issues))
            else: ok += 1
            pg.close()
        ctx.close()
    b.close()
if problems:
    print("PAGES PROBLEMS", len(problems), "of", total)
    for x in problems: print("  ", x)
    sys.exit(1)
print(f"PAGES OK {ok}/{total}")
