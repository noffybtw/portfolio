#!/usr/bin/env python3
"""Check of part T of version 11: the smaller scale, the comet of the pointer, the small language card, experience and education, the five signs of the certificates, the points of the languages, the way things arrive.
  check_t11.py <site dir> [--port 8795] [--part scale,comet,card,rows,certs,langs,arrive,mask] [--broken]
As in check_t10.py the home page is served without its first screen and projects (/t/ and /t/cs/). --broken plants one fault for every part: each part it runs has to fail then (exit 0 when it does)."""
import argparse, functools, http.server, json, pathlib, sys, threading, time
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser(); ap.add_argument("site"); ap.add_argument("--port", type=int, default=8795); ap.add_argument("--part", default="scale,comet,card,rows,certs,langs,arrive,mask"); ap.add_argument("--broken", action="store_true"); ap.add_argument("--width", default="")      # --width 1440 | 390 | 768 | tail: only this piece of "arrive", so that one call stays under a minute
A = ap.parse_args(); SITE = pathlib.Path(A.site); PARTS = A.part.split(","); BASE = f"http://127.0.0.1:{A.port}"; S = json.loads((pathlib.Path(__file__).resolve().parent.parent / "content/site.json").read_text())["background"]
bad, good, part = {}, 0, ""

class Seen(Exception): pass          # a broken page: one fault found is enough for a part

def ok(what, cond, more=""):
    global good
    if cond: good += 1
    else: bad.setdefault(part, []).append(what); print(f"FAIL {part}: {what} {more}", flush=True)
    if not cond and A.broken: raise Seen

FAULT = {"css": [("--fs: 16px", "--fs: 14px"), (".wd.dim{opacity:0}", ".wd{opacity:.2}"), (".wd.dim { opacity: 0; }", ".wd { opacity: .2; }"), ("(var(--v) - 1) * 20%", "var(--v) / 6 * 100%"), ("(var(--v) - 1)*20%", "var(--v) / 6 * 100%"), (".mv-line { transform-origin", ".mv-pic { mask-image: linear-gradient(#000 80%, transparent); } .mv-line { transform-origin"), (".mv-line{transform-origin", ".mv-pic{mask-image:linear-gradient(#000 80%,transparent)}.mv-line{transform-origin")],
         "js": [("(speed - 1000) / 2400", "0 * speed"), ("(speed-1000)/2400", "0*speed"), ("else leave(); }, 8000);", "}, 8000);"), ("SIGN[li.dataset.sign]", "SIGN.api")]}
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        path = self.path.split("?")[0]; f = SITE / path.lstrip("/"); kind = path.rsplit(".", 1)[-1]
        if path in ("/t/", "/t/cs/"):
            s = (SITE / path[3:] / "index.html").read_text(); s = s[:s.index('<main id="main">')] + '<main id="main"><section class="shell" style="height:1300px"><h1>Test</h1><p>Running text.</p><button class="pause" type="button" aria-pressed="false" data-pause="Pause motion" data-play="Play motion"><span>Pause motion</span></button></section>' + s[s.index('<div class="about"'):]
            if A.broken:
                s = s.replace("01/2025 - now", "01/2026 - now")
                for a, b in FAULT["css"]: s = s.replace(a, b)                     # 30.12.2026: the style of the home page stands inside the page
        elif A.broken and kind in FAULT and f.is_file():
            s = f.read_text()
            for a, b in FAULT[kind]: s = s.replace(a, b)
        else: return super().do_GET()
        d = s.encode(); self.send_response(200); self.send_header("Content-Type", {"css": "text/css", "js": "text/javascript"}.get(kind, "text/html; charset=utf-8")); self.send_header("Content-Length", str(len(d))); self.end_headers(); self.wfile.write(d)
http.server.ThreadingHTTPServer.allow_reuse_address = True
srv = http.server.ThreadingHTTPServer(("127.0.0.1", A.port), functools.partial(H, directory=str(SITE))); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start()
SEEN = "try{localStorage.setItem('yk-lang-seen','1')}catch(e){}"

def page(b, w=1440, h=900, path="/t/", init=SEEN, **k):
    c = b.new_context(viewport={"width": w, "height": h}, **k); c.set_default_timeout(30000)
    if init: c.add_init_script(init)
    p = c.new_page(); p.goto(BASE + path, wait_until="load"); p.wait_for_function("!!(window.YK&&YK.hint)"); return p

def scale(b):
    p = page(b, reduced_motion="reduce"); home = page(b, path="/", reduced_motion="reduce")
    for w in (360, 768, 1440, 1920):
        for q in (p, home): q.set_viewport_size({"width": w, "height": 900}); q.wait_for_timeout(200)
        m = p.evaluate("()=>{const f=(s)=>parseFloat(getComputedStyle(document.querySelector(s)).fontSize);const small=[...document.querySelectorAll('.about p,.about dd,.about dt,.about h3,.about b,.about li')].filter(e=>e.textContent.trim()&&!e.closest('[aria-hidden=true]')).map(e=>parseFloat(getComputedStyle(e).fontSize));return {h1:f('h1'),h2:f('#h-exp'),low:Math.min(...small),about:document.querySelector('.about').offsetHeight}}")
        m["h1"] = home.evaluate("parseFloat(getComputedStyle(document.querySelector('.hero h1 .w')).fontSize)"); ok(f"no running text under 15 px at {w}", m["low"] >= 15, m); ok(f"a heading of a block is clearly under the first headline at {w}", m["h2"] <= 47 and m["h1"] >= m["h2"] * 1.25, m)
        if w == 1440: ok("the four blocks stay under 2100 px at 1440", m["about"] <= 2100, m)
    p.context.close(); home.context.close()

# 24.12.2026 16:58: the real mouse, not events made inside the page: beside those the resting real mouse kept sending its own place whenever something moved under it, the point jumped back and forth and drew a comet at slow speed (red 4 times on a busy server, green on a quiet one)
WATCH = """()=>{const P=document.querySelector('.ptr'),D=P.querySelector('.ptr-dot'),o=window.cometSeen={longest:0,canvas:false,on:true};const f=()=>{if(!o.on)return;const c=P.querySelector('canvas');o.longest=Math.max(o.longest,D.getBoundingClientRect().width);if(c&&!c.hidden)o.canvas=true;requestAnimationFrame(f)};f()}"""
GONE = """()=>new Promise(r=>{const o=window.cometSeen,P=document.querySelector('.ptr'),t0=performance.now(),f=()=>{const c=P.querySelector('canvas'),t=performance.now()-t0;if(t>60&&(!c||c.hidden)||t>9000){o.on=false;o.gone=t;return r({longest:o.longest,canvas:o.canvas,gone:o.gone})}requestAnimationFrame(f)};f()})"""
def sweep(p, v, far):
    p.mouse.move(100, 500); p.wait_for_function("(c=>!c||c.hidden)(document.querySelector('.ptr canvas'))"); p.wait_for_timeout(250); p.evaluate(WATCH); t0 = time.perf_counter(); n = 0
    while True:
        x = min(100 + (time.perf_counter() - t0) * v, 100 + far); p.mouse.move(x, 500); n += 1
        if x >= 100 + far: break
    return {**p.evaluate(GONE), "moves": n}


def comet(b):
    p = page(b)
    s = sweep(p, 400, 400); ok("slow: the point stays a point, no canvas", s["longest"] < 8.6 and not s["canvas"], s)
    f = sweep(p, 4200, 1250); ok("fast: the point stretches and leaves a trail", f["longest"] > 14 and f["canvas"], f); ok("the trail is gone soon after the stop", f.get("gone", 9e9) < 900, f); print("comet:", s, f)
    p.wait_for_timeout(600); q = p.evaluate("()=>{const r=document.querySelector('.ptr-dot').getBoundingClientRect();return r.width}"); ok("a round point again", abs(q - 8) < .3, q)
    p.evaluate("document.querySelector('.pause').click()"); ok("Pause motion: nothing", sweep(p, 4200, 1250)["canvas"] is False); p.context.close()
    p = page(b, reduced_motion="reduce"); ok("reduced motion: nothing", sweep(p, 4200, 1250)["canvas"] is False); p.context.close()

def card(b):
    say = "window.said=[];document.addEventListener('DOMContentLoaded',()=>setTimeout(()=>YK.hint('ask',done=>{said.push(document.querySelector('.read').classList.contains('on')?'over':'alone');done()},100),50))"
    for w in (1280, 390):
        p = page(b, w, 780, "/t/", say); p.wait_for_function("document.querySelector('.read.on')", timeout=9000); p.wait_for_timeout(600); q = p.locator(".read"); r = q.bounding_box()
        ok(f"one short line, small, at {w}", r["height"] <= 40 and r["width"] <= 160 and " ".join(q.inner_text().split()) == "EN / CZ", (r, q.inner_text())); ok(f"the assistant waits at {w}", p.evaluate("said.length") == 0)
        if w == 1280: s = p.locator(".header-actions .lang").bounding_box(); ok("it hangs under the switch in the header", r["y"] >= s["y"] + s["height"] and r["x"] < s["x"] + s["width"] / 2 < r["x"] + r["width"], (r, s))
        try: p.wait_for_function("!document.querySelector('.read').classList.contains('on')", timeout=11000); gone = True
        except Exception: gone = False
        ok(f"it leaves by itself at {w}", gone)
        try: p.wait_for_function("said.length>0", timeout=26000)
        except Exception: pass
        ok(f"then the assistant, alone, at {w}", p.evaluate("said") == ["alone"], p.evaluate("said")); p.context.close()

def rows(b):
    for path, l, now in (("/t/", "en", "01/2025 - now"), ("/t/cs/", "cs", "01/2025 - dosud")):
        p = page(b, path=path); tx = lambda s: [" ".join(t.split()) for t in p.locator(s).all_text_contents()]
        ok("three jobs, newest beginning first " + l, tx("ul.xp .xp-year") == ["2026", "2025", "2024"], tx("ul.xp .xp-year")); ok("AI Engineer since 2025 " + l, now in tx("ul.xp .when"), tx("ul.xp .when"))
        ok("texts exactly as in site.json " + l, sorted(tx("ul.xp h3")) == sorted(x["what"][l] for x in S["experience"]) and sorted(tx("ul.xp .when")) == sorted(x["when"][l] for x in S["experience"]))
        ok("the sign stands at the two present ones only " + l, p.locator("ul.xp .when i").count() == 2 and p.locator("ul.xp li.is-now").count() == 2)
        a, e = p.locator("ul.xp li > div").first.bounding_box(), p.locator(".edu .xp-row > div").bounding_box(); ok("the school stands in the form of a job " + l, abs(a["x"] - e["x"]) < 1 and ", ".join(tx(".edu .xp-row > div p")).lower() == S["education"][l].lower(), (a, e)); p.context.close()

def certs(b):
    p = page(b); p.evaluate("document.querySelector('.certs').scrollIntoView({block:'center',behavior:'instant'})"); p.wait_for_timeout(2500)
    R = "()=>[...document.querySelectorAll('.certs li')].map(l=>{const c=l.querySelector('canvas'),g=c&&c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0,h=[];if(g){const W=c.width,P=[];let l=1e9,t=1e9,r=0,u=0;for(let i=3;i<g.length;i+=4)if(g[i]>40){n++;const k=(i-3)/4,x=k%W,y=Math.floor(k/W);P.push(x,y);l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);u=Math.max(u,y)}h=Array(144).fill(0);for(let i=0;i<P.length;i+=2)h[Math.min(11,Math.floor((P[i]-l)/(r-l+1)*12))+12*Math.min(11,Math.floor((P[i+1]-t)/(u-t+1)*12))]++}const r=l.getBoundingClientRect();return {n:n,h:h,w:Math.round(r.width),hh:Math.round(r.height)}})"
    m = p.evaluate(R); ok("a sign on every card", all(x["n"] > 300 for x in m), [x["n"] for x in m])
    names = p.evaluate("[...document.querySelectorAll('.certs li')].map(l=>l.dataset.sign)"); ok("five names of signs", len(set(names)) == 5, names); norm = lambda v: sum(x * x for x in v) ** .5 or 1; dif = [round(1 - sum(a * b for a, b in zip(m[i]["h"], m[j]["h"])) / norm(m[i]["h"]) / norm(m[j]["h"]), 2) for i in range(5) for j in range(i)]; print("certs: how far each two signs are apart, 0 = the same:", dif); ok("five different signs", min(dif) >= .15, dif); ok("a rhythm of sizes, not five equal cards", len({(x["w"], x["hh"]) for x in m}) >= 4, [(x["w"], x["hh"]) for x in m])
    ok("each its own light", p.evaluate("new Set([...document.querySelectorAll('.certs li')].map(l=>getComputedStyle(l).getPropertyValue('--tint')+getComputedStyle(l).getPropertyValue('--lean'))).size") == 5)
    PIC = "i=>{const c=document.querySelectorAll('.certs canvas')[i];return c.toDataURL().length+':'+c.toDataURL().slice(-400,-200)}"
    for i in range(5):
        a = p.evaluate(PIC, i); p.wait_for_timeout(150); ok(f"at rest card {i} stands still", p.evaluate(PIC, i) == a); r = p.locator(".certs li").nth(i).bounding_box(); p.mouse.move(r["x"] + 30, r["y"] + 60); p.mouse.move(r["x"] + 60, r["y"] + 70); p.wait_for_timeout(700); x = p.evaluate(PIC, i); p.wait_for_timeout(250); ok(f"card {i} lives under the pointer", x != a and p.evaluate(PIC, i) != x)
        p.mouse.move(5, 300)
        for k in range(20):
            p.wait_for_timeout(250); x = p.evaluate(PIC, i); p.wait_for_timeout(120)
            if p.evaluate(PIC, i) == x: break
        ok(f"card {i} comes to rest again", k < 19)
    p.context.close(); p = page(b, reduced_motion="reduce"); p.evaluate("document.querySelector('.certs').scrollIntoView({behavior:'instant'})"); p.wait_for_timeout(500); a = p.evaluate(R); ok("signs stand complete with reduced motion", all(x["n"] > 300 for x in a)); p.context.close()

def langs(b):
    for w in (360, 768, 1440):
        p = page(b, w, reduced_motion="reduce"); m = p.evaluate("()=>{const mid=e=>{const r=e.getBoundingClientRect();return (r.left+r.right)/2},k=[...document.querySelectorAll('.langs-key span')].map(mid);return {k:k,rows:[...document.querySelectorAll('.langs > li[data-to]')].map(l=>{const i=l.querySelector('.track > i').getBoundingClientRect();return {t:l.querySelector('b').textContent,lv:l.querySelector('span').textContent,s:[...l.querySelectorAll('s')].map(mid),to:mid(l.querySelector('em')),end:i.right}})}}"); k = m["k"]
        for r in m["rows"]:
            want = {"English": k[3], "Czech": (k[2] + k[3]) / 2}.get(r["t"], k[5]); ok(f"{r['t']} ends at its point at {w}", abs(r["to"] - want) < 1 and abs(r["end"] - want) < 1, (r, want)); ok(f"the names stand centred under the points, {r['t']} at {w}", all(abs(a - c) < 1 for a, c in zip(r["s"], k)), (r["s"], k))
        ok("native in words", [r["lv"] for r in m["rows"]][:2] == ["native", "native"]); p.context.close()

def arrive(b):
    """scroll slowly through the blocks: every heading that has been well inside the window for half a second is at full strength (the last audit of version 10 saw 'Experience' at .2)"""
    LOW = "()=>{const o=[];for(const h of document.querySelectorAll('.about h2,.about .xp-year,.about h3')){const r=h.getBoundingClientRect();let a=1;for(let e=h;e;e=e.parentElement)a*=+getComputedStyle(e).opacity;let w=1;h.querySelectorAll('.wd').forEach(x=>{w=Math.min(w,+getComputedStyle(x).opacity)});o.push([h.textContent.trim().slice(0,30),r.top,r.bottom,a*w])}return o}"
    for w, h in ((768, 1024), (1440, 900), (390, 800)):
        if A.width and str(w) != A.width: continue
        for path in ("/t/?theme=dark", "/t/cs/?theme=light") if w != 768 else ("/t/?theme=dark", "/t/?theme=light", "/t/cs/?theme=dark", "/t/cs/?theme=light"):
            p = page(b, w, h, path); y = 0; top = p.evaluate("document.querySelector('.about').offsetTop") - h; end = p.evaluate("document.documentElement.scrollHeight") - h; p.evaluate("y=>scrollTo({top:y,behavior:'instant'})", top); y = top; full = {}; dim = set(); hid = p.evaluate("document.querySelectorAll('.about .dim,.about .mv-wait').length")
            while y < end:
                p.evaluate("y=>scrollTo({top:y,behavior:'instant'})", y); p.wait_for_timeout(60); was = p.evaluate(LOW); p.wait_for_timeout(500); m = p.evaluate(LOW)
                for a, q in zip(was, m):
                    if a[1] > 70 and a[2] < h * .94: full[a[0]] = max(full.get(a[0], 0), q[3]); q[3] < .99 and dim.add(a[0])
                y += h * .3
            ok(f"every heading at full strength within half a second {path} {w}", len(full) >= 10 and not dim, (len(full), dim)); ok(f"something waited below the window {path} {w}", hid > 5, hid); ok(f"nothing is left waiting {path} {w}", p.evaluate("document.querySelectorAll('.about .dim,.about .mv-wait,.about .wd,.about .wait').length") == 0); p.context.close()
    if A.width and A.width != "tail": return
    p = page(b); p.evaluate("scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'})"); p.wait_for_timeout(1500); ok("a jump to the end leaves nothing hidden", p.evaluate("document.querySelectorAll('.about .dim,.about .mv-wait,.about .wait').length") == 0); p.context.close()
    p = page(b, reduced_motion="reduce"); ok("reduced motion hides nothing", p.evaluate("document.querySelectorAll('.dim,.mv-wait,.wait').length") == 0); p.context.close()
    p = page(b); p.evaluate("document.querySelector('.pause').click()"); p.wait_for_timeout(200); ok("Pause motion shows everything", p.evaluate("document.querySelectorAll('.dim,.mv-wait').length") == 0); p.context.close()
    c = b.new_context(java_script_enabled=False, viewport={"width": 1280, "height": 800}); p = c.new_page(); p.goto(BASE + "/t/"); ok("without JS everything stands", p.locator(".about h2:visible").count() == 4 and p.locator(".certs a:visible").count() == 5); c.close()

def mask(b):
    """what arrives never stands on or in a masked frame: Safari's engine lost the whole page when the picture of the band arrived inside its mask (24.12.2026, phone, light theme, 11 of 11 runs; the same picture without the mask 0 of 4, the mask without the arrival 0 of 2)"""
    Q = "()=>[...document.querySelectorAll('.mv-h,.mv-line,.mv-down,.mv-pic,.mv-up,[data-words]')].map(e=>{for(let x=e;x&&x!==document.documentElement;x=x.parentElement){const s=getComputedStyle(x),m=s.maskImage||s.webkitMaskImage;if(m&&m!=='none')return (e.closest('section[id],section[class],footer')||e).className+': '+(e.className||e.tagName)+' in '+(x.className||x.tagName)}return ''})"
    for path in ("/?theme=light", "/?theme=dark", "/work/nick/?theme=light"):
        c = b.new_context(viewport={"width": 390, "height": 800}); p = c.new_page(); p.goto(BASE + path, wait_until="domcontentloaded")
        for w in (390, 820, 1440):
            p.set_viewport_size({"width": w, "height": 800}); r = p.evaluate(Q); print(f"  mask {path} {w}: {len(r)} things arrive", flush=True); ok(f"nothing arrives inside a mask {path} {w}", not any(r) and (len(r) > 20 or "work" in path), [x for x in r if x][:3] or len(r))
        c.close()

with sync_playwright() as pw:
    b = pw.chromium.launch()
    for part in PARTS:
        try: globals()[part](b)
        except Seen: pass
        except Exception as e:
            if A.broken: print(part, str(e).splitlines()[0]); continue
            ok("runs to its end", False, str(e).splitlines()[0])
    b.close()
srv.shutdown()
if A.broken:
    dead = [x for x in PARTS if x not in bad]; print("broken on purpose:", {k: len(v) for k, v in bad.items()}, "- a part that saw nothing: " + ", ".join(dead) if dead else "- every part saw its fault"); sys.exit(1 if dead else 0)
print(f"{'FAILED' if bad else 'OK'}: {good} checks good, {sum(map(len, bad.values()))} bad ({A.part})"); sys.exit(1 if bad else 0)
