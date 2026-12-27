"""check_pages.py <base-url> [widths=1440,390] [--no-external]: opens every page of sitemap.xml and /404.html in a browser.

Per page and width: status, console errors, failed requests, horizontal overflow, broken local links, sources and #anchors, pictures
that did not load, images without alt or size, duplicate ids, the number of <h1>, a page that stays without content, form fields without
a label, links and buttons without a name (a picture taken away from the reader and from the keyboard may have none, if a link with a name leads to the same page: the wall of AI agents and automation, 26.12.2026), something hidden from the reader that the keyboard still reaches, text under 14 px (in the header 12: language, theme and button are smaller there on purpose), a page without a theme, ?list=<slug> links that name no row of the list.
Every external link is asked once with a browser user agent; 403, 429 and 999 (big sites that refuse scripts) are «not checkable».
4 workers side by side; a page that does not load gets one more try.   CHECK_NAV_MS = navigation timeout (default 30000).
check_pages.py --selftest: serves a small site with one fault of every kind and must find all of them.
Last line: PAGES OK n/n or PAGES PROBLEMS n of m. Exit 1 on problems."""
import asyncio, http.server, os, re, sys, tempfile, threading, time, urllib.error, urllib.request
from functools import partial
from urllib.parse import unquote, urljoin, urlparse
from playwright.async_api import async_playwright, Error as PWError

WORKERS = 4
NAV_MS = int(os.environ.get("CHECK_NAV_MS", "30000"))
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36"
REFUSED = {403, 429, 999}

JS = r"""() => {
  const q = s => Array.from(document.querySelectorAll(s)), refs = [], src = e => e.getAttribute('src') || '';
  q('a[href],link[href]').forEach(e => { if (!/preconnect|dns-prefetch/.test(e.rel)) refs.push(e.getAttribute('href')); });
  q('img[src],source[src],video[src],script[src]').forEach(e => refs.push(src(e)));
  q('[data-src]').forEach(e => refs.push(e.dataset.src));
  q('[data-wide],[data-tall]').forEach(e => refs.push(...`${e.dataset.wide || ''} ${e.dataset.tall || ''}`.trim().split(/\s+/)));
  q('video[poster]').forEach(e => refs.push(e.getAttribute('poster')));
  q('source[srcset],img[srcset]').forEach(e => e.getAttribute('srcset').split(',').forEach(p => refs.push(p.trim().split(' ')[0])));
  q('meta[property="og:image"]').forEach(e => refs.push(e.content));
  const words = () => { const out = new Set(), w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (n.data.trim() && !n.parentElement.closest('.vh,script,style,template,noscript,svg')) out.add(n.parentElement); return [...out]; };
  const spared = e => !!e.closest('[aria-hidden="true"]') && e.tabIndex < 0, named = e => !e.closest('[aria-hidden="true"]') && e.textContent.trim(), twin = e => q('a[href]').some(o => o !== e && o.href === e.href && named(o));
  const ids = {}; q('[id]').forEach(e => ids[e.id] = (ids[e.id] || 0) + 1);
  return { refs, ids: Object.keys(ids),
    noalt: q('img').filter(i => !i.hasAttribute('alt')).map(src),
    nosize: q('img,video').filter(i => !i.getAttribute('width') || !i.getAttribute('height')).map(src),
    dead: q('img').filter(i => i.complete && !i.naturalWidth && i.offsetParent).map(src),
    dup: Object.keys(ids).filter(k => ids[k] > 1), h1: q('h1').length,
    text: (document.querySelector('main') || document.body).innerText.trim().length,
    label: q('input:not([type=hidden]),textarea,select').filter(e => !(e.getAttribute('aria-label') || '').trim()).filter(e => !e.labels || !e.labels.length || !e.labels[0].innerText.trim() && e.offsetParent).map(e => e.name || e.tagName),
    names: q('a,button').filter(e => !(e.getAttribute('aria-label') || e.textContent).trim() && ![...e.querySelectorAll('img')].some(i => i.alt) && !(spared(e) && twin(e))).map(e => e.outerHTML.slice(0, 60)),
    trap: q('[aria-hidden="true"]').flatMap(h => [h, ...h.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')]).filter(e => e.matches('a[href],button,input,select,textarea,[tabindex]') && e.tabIndex >= 0 && !e.disabled && e.getClientRects().length).map(e => e.outerHTML.slice(0, 60)),
    small: [...new Set(words().filter(e => e.offsetParent && e.getClientRects().length && parseFloat(getComputedStyle(e).fontSize) < (e.closest('.site-header') ? 11.95 : 13.95)).map(e => `${e.className || e.tagName} ${parseFloat(getComputedStyle(e).fontSize)}px`))],
    slugs: q('[data-slug]').map(e => e.dataset.slug), theme: document.documentElement.dataset.theme || '',
    sw: document.documentElement.scrollWidth, iw: document.documentElement.clientWidth };
}"""
SCROLL = """async () => { const w = ms => new Promise(r => setTimeout(r, ms)); let y = 0;
  while (y < document.documentElement.scrollHeight) { y += Math.round(innerHeight * .8); scrollTo({ top: y, behavior: 'instant' }); await w(45); }
  await Promise.race([Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))), w(4000)]); }"""


def ask(url, method="GET"):
    """HTTP status of one address; 0 = no answer"""
    for _ in range(2):
        try:
            req = urllib.request.Request(url, method=method, headers={"User-Agent": UA, "Accept": "text/html,*/*;q=0.8", "Accept-Language": "en,cs;q=0.8"})
            with urllib.request.urlopen(req, timeout=20) as r:
                return r.status
        except urllib.error.HTTPError as e:
            return e.code
        except Exception:
            time.sleep(.5)
    return 0


async def run(base, widths, external=True, paths=None, quiet=False):
    """{(width, path): [issues]}, the number of visits, {external url: status}"""
    own = base  # the address of the finished site, used in canonical links and the share picture: checked on this server
    if paths is None:
        locs = re.findall(r"<loc>([^<]+)</loc>", urllib.request.urlopen(base + "/sitemap.xml").read().decode())
        paths, own = sorted({urlparse(u).path for u in locs}) + ["/404.html"], "{0.scheme}://{0.netloc}".format(urlparse(locs[0]))
    jobs, found, seen, ids, slugs, ext, anchors, lists = asyncio.Queue(), {}, {}, {}, {}, {}, [], []
    for w in widths:
        for p in paths:
            jobs.put_nowait((w, p))
    total = jobs.qsize()

    def local(url):  # one request per address, shared by all workers
        if url not in seen:
            seen[url] = asyncio.create_task(asyncio.to_thread(ask, url, "HEAD"))
        return seen[url]

    async def visit(ctx, w, path):
        issues, err = [], ""
        for attempt in (1, 2):
            pg, errs, failed = await ctx.new_page(), [], []
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
            pg.on("pageerror", lambda e: errs.append(str(e)))
            # a video that is stopped on the way out of the screen aborts its request: not a fault
            pg.on("requestfailed", lambda r: failed.append(f"{r.url} {r.failure}") if not (r.resource_type == "media" and "ABORTED" in (r.failure or "")) else None)
            pg.on("response", lambda r: failed.append(f"{r.url} {r.status}") if r.status >= 400 and not r.url.endswith("/404.html") else None)
            try:
                resp = await pg.goto(base + path, wait_until="load")
                await pg.evaluate("document.fonts.ready.then(() => 1)")
                await pg.evaluate(SCROLL)
                r = await pg.evaluate(JS)
                break
            except PWError as e:
                err = str(e).splitlines()[0]
                await pg.close()
        else:
            return [f"not loaded twice: {err}"]
        if resp.status != 200 and not (path == "/404.html" and resp.status == 404):
            issues.append(f"status {resp.status}")
        broken = []
        ids[path], slugs[path] = set(r["ids"]), set(r["slugs"])
        for ref in sorted(set(r["refs"])):
            if not ref or ref.startswith(("mailto:", "tel:", "javascript:", "data:")):
                continue
            full, _, tag = urljoin(base + path, base + ref[len(own):] if ref.startswith(own + "/") else ref).partition("#")
            if not full.startswith(base + "/"):
                ext.setdefault(full, path)
                continue
            if tag and tag != "top":       # every browser knows #top
                anchors.append((w, path, urlparse(full).path, unquote(tag)))
            if "?list=" in full:
                lists.append((w, path, urlparse(full).path, full.split("?list=")[1]))
            code = await local(full)
            if code != 200:
                broken.append(f"{ref} {code}")
        own_look = path.startswith("/subtitle-translator/")  # the pages of the extension: one theme and sizes of their own
        for name, bad in (("console", errs[:2]), ("failed", failed[:3]), ("overflow", f"{r['sw']}>{r['iw']}" if r["sw"] > r["iw"] else ""), ("broken", broken[:4]), ("not drawn", r["dead"][:3]),
                          ("noalt", r["noalt"][:3]), ("nosize", r["nosize"][:3]), ("dup-ids", r["dup"][:5]), ("h1", str(r["h1"]) if r["h1"] != 1 else ""), ("empty", "main has no text" if r["text"] < 20 else ""),
                          ("label", r["label"][:3]), ("unnamed", r["names"][:3]), ("hidden but in the way of the keyboard", r["trap"][:3]), ("small text", [] if own_look else r["small"][:4]), ("theme", "no data-theme" if r["theme"] not in ("dark", "light") and not own_look else "")):
            if bad:
                issues.append(f"{name} {bad}")
        await pg.close()
        return issues

    async def worker(b):
        ctxs = {}
        while not jobs.empty():
            w, path = jobs.get_nowait()
            if w not in ctxs:
                m = w < 700
                ctxs[w] = await b.new_context(viewport={"width": w, "height": 844 if m else 900}, is_mobile=m, has_touch=m)
                ctxs[w].set_default_navigation_timeout(NAV_MS)
            found[w, path] = await visit(ctxs[w], w, path)
            if not quiet:
                print(f"{w:>5} {path:<52} {'ok' if not found[w, path] else '<- ' + '; '.join(found[w, path])}", flush=True)

    async with async_playwright() as p:
        b = await p.chromium.launch()
        await asyncio.gather(*(worker(b) for _ in range(WORKERS)))
        await b.close()
    for w, path, target, tag in sorted(set(anchors)):
        if target in ids and tag not in ids[target]:
            found[w, path].append(f"anchor {target}#{tag} does not exist")
    for w, path, target, slug in sorted(set(lists)):
        if target in slugs and slug not in slugs[target]:
            found[w, path].append(f"list {target}?list={slug} names no row")
    status = {}
    if external:
        gate = asyncio.Semaphore(6)

        async def one(u):
            async with gate:
                status[u] = await asyncio.to_thread(ask, u)
        await asyncio.gather(*(one(u) for u in ext))
        for u, code in sorted(status.items()):
            if code != 200 and code not in REFUSED:
                found[widths[0], ext[u]].append(f"external {u} {code or 'no answer'}")
    return found, total, status


def selftest():
    """a small site where every page but the first has one fault"""
    ok = '<!doctype html><html lang="en" data-theme="dark"><head><title>x</title><link rel="icon" href="data:,"></head><body><main id="main"><h1>A page with one fault</h1>{}</main></body></html>'
    cases = {"clean": "", "console": "<script>console.error('x')</script>", "failed": "<script>fetch('/none.json')</script>", "overflow": '<div style="width:4000px;height:9px"></div>', "broken": '<a href="/none/">x</a>',
             "not drawn": '<img src="/clean/" alt="" width="9" height="9">', "noalt": '<img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="9" height="9">', "nosize": '<video data-src="/clean/"></video>',
             "dup-ids": '<i id="a"></i><i id="a"></i>', "h1": "<h1>x</h1>", "anchor": '<a href="/clean/#none">x</a>', "external": '<a href="http://127.0.0.1:9/none">x</a>', "empty": None, "status": None,
             "label": '<input name="q">', "unnamed": '<button><svg width="9" height="9"></svg></button>', "unnamed ": '<p aria-hidden="true"><a href="/clean/" tabindex="-1"><svg width="9" height="9"></svg></a></p>', "clean ": '<p aria-hidden="true"><a href="/clean/" tabindex="-1"><svg width="9" height="9"></svg></a></p><a href="/clean/">The same page</a>',
             "hidden but": '<p aria-hidden="true"><a href="/clean/">x</a></p>', "small text": '<p style="font-size:12px">x</p>', "theme": "<script>document.documentElement.removeAttribute('data-theme')</script>",
             "list": '<i data-slug="a"></i><a href="/list/?list=b">x</a>', "broken ": '<video width="9" height="9" data-wide="/clean/ /none.webm"></video>'}
    with tempfile.TemporaryDirectory() as d:
        for name, body in cases.items():
            if name == "status":
                continue
            os.makedirs(f"{d}/{name.replace(' ', '-')}")
            with open(f"{d}/{name.replace(' ', '-')}/index.html", "w") as f:
                f.write(ok.format(body) if body is not None else ok.format("").replace("A page with one fault", "x"))
        class Quiet(http.server.SimpleHTTPRequestHandler):
            def log_message(self, *a):
                pass
        srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=d))
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        paths = {n: f"/{n.replace(' ', '-')}/" for n in cases}
        found, _, _ = asyncio.run(run(f"http://127.0.0.1:{srv.server_port}", [1440], True, list(paths.values()), quiet=True))
        srv.shutdown()
    bad = 0
    for n, path in paths.items():
        got = found[1440, path]
        good = got == [] if n.strip() == "clean" else any(g.startswith(n.strip()) for g in got)
        bad += not good
        print(f"  {'found' if good and n.strip() != 'clean' else 'ok' if good else 'MISSED'}  {n:<10} {got}")
    print(f"SELFTEST {'OK' if not bad else 'FAILED'} {len(cases) - bad}/{len(cases)}")
    return bad


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if "--selftest" in sys.argv:
        sys.exit(1 if selftest() else 0)
    if not args:
        sys.exit(__doc__)
    t0, widths = time.time(), [int(w) for w in (args[1] if len(args) > 1 else "1440,390").split(",")]
    found, total, status = asyncio.run(run(args[0].rstrip("/"), widths, "--no-external" not in sys.argv))
    refused = sorted(u for u, c in status.items() if c in REFUSED)
    print(f"external links: {sum(c == 200 for c in status.values())} ok, {len(refused)} not checkable, {len(status) - len(refused) - sum(c == 200 for c in status.values())} broken; {time.time() - t0:.0f} s")
    for u in refused:
        print(f"  not checkable ({status[u]}) {u}")
    bad = {k: v for k, v in found.items() if v}
    if bad:
        print("PAGES PROBLEMS", len(bad), "of", total)
        same = {}  # one line per fault, with the pages that have it
        for (w, path), v in sorted(bad.items()):
            for x in v:
                same.setdefault(x, []).append(f"{w}{path}")
        for x, where in sorted(same.items(), key=lambda i: -len(i[1])):
            print(f"  {x}  <- {len(where)} visits: {', '.join(where[:3])}{' ...' if len(where) > 3 else ''}")
        sys.exit(1)
    print(f"PAGES OK {total}/{total}")


if __name__ == "__main__":
    main()
