#!/usr/bin/env python3
"""check_pill.py <base-url> [--at 360,390] [--selftest]: the language pill (.read) comes once on every page. It may not lie on a word, a link or a button, not on the button of the assistant and not outside the window (26.12.2026: on a phone it covered «All projects» on every page of a project).
One browser, six pages at a time, about half a minute. --selftest: the same with the pill at its old place; exit 0 only when that is noticed."""
import asyncio, sys
from playwright.async_api import async_playwright
U = sys.argv[1].rstrip("/"); SELF = "--selftest" in sys.argv; bad, done = [], 0
AT = [int(x) for x in sys.argv[sys.argv.index("--at") + 1].split(",")] if "--at" in sys.argv else []
SIZES = ((360, 640), (390, 664), (390, 844), (430, 780), (600, 900), (768, 1024), (1024, 768), (1440, 900), (1920, 907))
PAGES = ("/", "/cs/", "/projects/", "/cs/projects/", "/how-i-work/", "/cs/how-i-work/", "/experience/", "/cs/experience/", "/work/nick/", "/cs/work/subtitle-translator/", "/cs/privacy/", "/cs/terms/", "/accessibility/")
OLD = "@media (max-width: 600px) { .read { top: 60px !important; left: 0 !important; right: auto !important; bottom: auto !important; } }"
JS = """() => { const c = document.querySelector('.read').getBoundingClientRect(), hit = [], r = document.createRange(), w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  const on = q => q.width > 3 && q.height > 3 && q.left < c.right - 1 && q.right > c.left + 1 && q.top < c.bottom - 1 && q.bottom > c.top + 1;
  const seen = e => { for (; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity < .05) return false; } return true };
  while (n = w.nextNode()) { const e = n.parentElement; if (!n.data.trim() || e.closest('.read, script, style, noscript, .vh, [hidden]')) continue; r.selectNodeContents(n); if ([...r.getClientRects()].some(on) && seen(e)) hit.push(n.data.trim().slice(0, 28)); }
  for (const e of document.querySelectorAll('main :is(a, button), .ask-btn, header :is(a, button)')) if (!e.closest('.read') && on(e.getBoundingClientRect()) && seen(e)) hit.push(e.tagName.toLowerCase() + '.' + e.className);
  return { box: [c.left, c.top, c.right, c.bottom].map(Math.round), hit: hit.slice(0, 4) } }"""


async def one(b, gate, w, h, q):
    global done
    async with gate:
        phone = w <= 600; c = await b.new_context(viewport={"width": w, "height": h}, has_touch=phone, is_mobile=phone, locale="en-US"); p = await c.new_page()
        try:
            await p.goto(f"{U}{q}?theme={'dark' if (w + len(q)) % 2 else 'light'}", wait_until="domcontentloaded")
            if SELF: await p.add_style_tag(content=OLD)
            await p.wait_for_function("(e => e && e.classList.contains('on'))(document.querySelector('.read'))", timeout=40000); await p.wait_for_timeout(600); r = await p.evaluate(JS)
        except Exception as e: bad.append(f"{w}x{h} {q}: the pill does not come ({str(e).splitlines()[0][:80]})"); return
        finally: await c.close()
        x0, y0, x1, y1 = r["box"]; done += 1
        if r["hit"]: bad.append(f"{w}x{h} {q}: the pill at {r['box']} lies on {r['hit']}")
        elif x0 < 8 or x1 > w - 8 or y0 < 0 or y1 > h: bad.append(f"{w}x{h} {q}: the pill at {r['box']} stands on the edge of the window")


async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--disable-3d-apis"]); gate = asyncio.Semaphore(6)
        await asyncio.gather(*(one(b, gate, w, h, q) for w, h in SIZES if not AT or w in AT for q in PAGES)); await b.close()

asyncio.run(main())
for x in bad[:60]: print("  FAIL", x)
if SELF:
    n = sum("lies on" in x for x in bad); print(f"PILL SELFTEST {'OK' if n else 'PROBLEM'}: at its old place it lies on something {n} times"); sys.exit(not n)
print(f"PILL PROBLEMS {len(bad)}" if bad else f"PILL OK {done} checks"); sys.exit(bool(bad))
