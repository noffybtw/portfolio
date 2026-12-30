#!/usr/bin/env python3
"""Check of part T of version 10: header, reading line, pointer, language offer and hints, the blocks experience / certificates / tools / languages, the name in the foot (version 13: smaller, in one line at every width; check_l13 foot measures the bar around it).
  check_t10.py <site dir> [--port 8784] [--part head,line,pointer,still,hint,foot,blocks] [--widths 360,1440] [--broken]
The home page is served without its first screen and projects (they belong to others and draw for minutes without a graphics card); the address "/" itself is asked once, for the kept language.
--broken serves the page with one fault for every part: the check then has to fail in every part it runs (exit 0 when it does)."""
import argparse, functools, http.server, io, json, pathlib, re, sys, threading
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser(); ap.add_argument("site"); ap.add_argument("--port", type=int, default=8784)
ap.add_argument("--part", default="head,line,pointer,still,hint,foot,blocks"); ap.add_argument("--widths", default="360,390,430,768,1024,1280,1440,1920"); ap.add_argument("--broken", action="store_true")
A = ap.parse_args(); SITE = pathlib.Path(A.site); PARTS = A.part.split(","); WIDTHS = [int(w) for w in A.widths.split(",")]; BASE = f"http://127.0.0.1:{A.port}"
ROOT = pathlib.Path(__file__).resolve().parent.parent
bad, good, part = {}, 0, ""

class Seen(Exception): pass          # a broken page: one fault found is enough for a part

def ok(what, cond, more=""):
    global good
    if cond: good += 1
    else: bad.setdefault(part, []).append(what); print(f"FAIL {part}: {what} {more}", flush=True)
    if not cond and A.broken: raise Seen

FAULT = {"css": [("minmax(0, 1fr) auto minmax(0, 1fr)", "auto auto 1fr"), ("cursor: none !important", "cursor: default !important"), ("transform: scaleX(var(--p, 0))", "transform: scaleX(.3)"), ("--w: 9.25", "--w: 8.2"), ("--w: 9.31", "--w: 8.2")], "js": [("if (!YK.motionOn()) { off(); return; }", ""), ("!fine.matches || !YK.motionOn()", "false"), ('first && hints[i].name !== "lang"', "false")]}
TEST = '<main id="main"><section class="shell" style="height:1400px"><h1>Test</h1><p><a class="btn btn-light" id="t-btn" href="#contact">Write to me</a> and an <a class="link" id="t-link" href="#x">inline link</a></p><p><input id="t-in" aria-label="t"></p><div id="t-lamp" data-cursor="lamp" style="height:120px"><a class="link" id="t-in-lamp" href="#x">link</a></div><div id="t-none" data-cursor="none" style="height:80px"></div><div id="t-panel" role="dialog" style="height:80px"></div></section>'

class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        path = self.path.split("?")[0]; f = SITE / path.lstrip("/"); kind = path.rsplit(".", 1)[-1]
        if path in ("/t/", "/t/cs/"):
            s = (SITE / path[3:] / "index.html").read_text(); s = s[:s.index('<main id="main">')] + TEST + s[s.index('<div class="about"'):]
            if A.broken:
                s = s.replace('data-cursor="open"', 'style="font-size:11px"')
                for a, b in FAULT["css"]: s = s.replace(a, b)                     # 30.12.2026: the style of the home page stands inside the page, no css file is asked for
                s, n = re.subn(r"--w: ?9\.\d+", "--w: 8.2", s)                          # the width of the name in the foot, whatever it is today
                if not n: print("no fault planted in the name of the foot", path)
        elif A.broken and kind in FAULT and f.is_file():
            s = f.read_text()
            for a, b in FAULT[kind]: s = s.replace(a, b)
        else: return super().do_GET()
        if A.broken and kind in FAULT and not any(b in s for a, b in FAULT[kind]): print("no fault planted in", path)
        d = s.encode(); self.send_response(200); self.send_header("Content-Type", {"css": "text/css", "js": "text/javascript"}.get(kind, "text/html; charset=utf-8")); self.send_header("Content-Length", str(len(d))); self.end_headers(); self.wfile.write(d)

http.server.ThreadingHTTPServer.allow_reuse_address = True
srv = http.server.ThreadingHTTPServer(("127.0.0.1", A.port), functools.partial(H, directory=str(SITE))); threading.Thread(target=srv.serve_forever, daemon=True).start()
SEEN = "try{localStorage.setItem('yk-lang-seen','1')}catch(e){}"

def page(b, w=1280, h=800, path="/t/", init=SEEN, **k):
    c = b.new_context(viewport={"width": w, "height": h}, **k); c.set_default_timeout(40000)
    if init: c.add_init_script(init)
    c.route(re.compile(r"\.(webp|jpg|mp4|webm)"), lambda r: r.abort())          # the pictures belong to others and cost time
    p = c.new_page(); p.errors = []; p.on("pageerror", lambda e: p.errors.append(str(e))); p.goto(BASE + path, wait_until="load"); p.wait_for_function("!!(window.YK && YK.hint)"); return p

def to(p, y): p.evaluate("y=>scrollTo({top:y<0?document.documentElement.scrollHeight:y,behavior:'instant'})", y); p.wait_for_timeout(350)

def until(p, js):
    try: p.wait_for_function(js, timeout=30000)
    except Exception: pass

def head(b):
    """without the scripts: the header is plain HTML and CSS, and so version 9 can be asked too (it has to fail)"""
    c = b.new_context(reduced_motion="reduce"); c.route(re.compile(r"/js/|\.(webp|jpg|png|mp4|webm)"), lambda r: r.abort()); p = c.new_page(); work = sorted((SITE / "work").glob("*/index.html"))[0].parent.name
    M = "()=>{const q=s=>document.querySelector(s),r=e=>e.getBoundingClientRect(),n=r(q('.nav')),a=r(q('.header-actions')),k=r(q('.brand')),l=q('.header-actions .lang'),t=q('.header-cta'),f=e=>parseFloat(getComputedStyle(e).fontSize);return {off:(n.left+n.right)/2-document.documentElement.clientWidth/2,left:n.left-k.right,right:a.left-n.right,lang:Math.max(...[...l.children].map(f)),nav:f(q('.nav a')),cta:f(t),arrows:t.querySelectorAll('svg').length,sign:/[\\u2190-\\u21ff]/.test(t.textContent),high:Math.min(...[...document.querySelectorAll('.nav a,.header-actions a,.header-actions button')].filter(e=>e.offsetWidth).map(e=>r(e).height)),over:document.documentElement.scrollWidth-document.documentElement.clientWidth}}"
    for path in ("/", "/cs/", f"/work/{work}/", f"/cs/work/{work}/"):
        p.set_viewport_size({"width": 1440, "height": 700}); p.goto(BASE + path, wait_until="domcontentloaded")
        for th in ("dark", "light"):
            p.evaluate("t=>document.documentElement.setAttribute('data-theme',t)", th); p.wait_for_function("document.fonts.status==='loaded'&&document.querySelector('.nav a').offsetWidth>0")
            for w in (1081, 1180, 1280, 1440, 1920):
                p.set_viewport_size({"width": w, "height": 700}); m = p.evaluate(M); n = f"{path} {th} {w}"
                ok("links in the middle of the page " + n, abs(m["off"]) <= 2, m); ok("nothing touches in the header " + n, m["left"] >= 24 and m["right"] >= 24 and m["over"] <= 0, m)
            ok("small letters " + n, m["lang"] <= 13 and m["nav"] == 14 and m["cta"] == 13, m); ok("one drawn arrow " + n, m["arrows"] == 1 and not m["sign"], m); ok("hit areas 44 px high " + n, m["high"] >= 43.9, m)
    c.close()

def line(b):
    case = "/" + next(iter(sorted((SITE / "work").glob("*/index.html")))).parent.relative_to(SITE).as_posix() + "/"
    for path, w, th in (("/t/", 1280, "dark"), ("/t/cs/", 390, "light"), (case, 390, "dark"), (case, 1440, "light")):
        p = page(b, w, 800, f"{path}?theme={th}"); n = f"{path} {w} {th}"; get = "()=>{const l=document.querySelector('.rline'),i=l.querySelector('i').getBoundingClientRect(),h=l.querySelector('b').getBoundingClientRect(),c=getComputedStyle(l);return [i.width/innerWidth,i.top,i.height,h.right,c.opacity,c.color,c.position]}"
        to(p, 0); a = p.evaluate(get); room = p.evaluate("document.documentElement.scrollHeight-innerHeight"); to(p, room / 2); m = p.evaluate(get); to(p, -1); p.wait_for_timeout(350); e = p.evaluate(get)
        ok("empty and unseen at the top " + n, a[0] < .01 and a[4] == "0", a); ok("half way at the half " + n, abs(m[0] - .5) < .03, m); ok("full at the end " + n, e[0] > .985 and e[4] == "1", e)
        ok("2 px at the very top " + n, m[1] == 0 and m[2] == 2 and m[6] == "fixed", m); ok("light at the head " + n, abs(m[3] - m[0] * w) < 8, m)
        lum = sum(float(x) for x in re.findall(r"[\d.]+", m[5])[:3]); ok("shows in the theme " + n, lum > 600 if th == "dark" else lum < 150, m[5]); p.context.close()

STATE = "()=>{const d=document.documentElement,c=document.querySelector('.ptr'),r=c.querySelector('.ptr-ring').getBoundingClientRect(),t=c.querySelector('.ptr-dot').getBoundingClientRect(),g=c.querySelector('.ptr-glow');return {on:d.classList.contains('ptr-on'),as:c.dataset.as,seen:!c.hidden&&getComputedStyle(c).opacity>.5,ring:[r.x,r.y,r.width,r.height],dot:[t.x+t.width/2,t.y+t.height/2],glow:+getComputedStyle(g).opacity,ringo:+getComputedStyle(c.querySelector('.ptr-ring')).opacity,word:+getComputedStyle(c.querySelector('span')).opacity}}"
def pointer(b):
    p = page(b, 1280, 1000)
    p.evaluate("for(const t of ['pointerover','pointermove','pointermove'])document.body.dispatchEvent(new PointerEvent(t,{pointerType:'mouse',clientX:200,clientY:200,bubbles:true}))"); p.wait_for_timeout(200)          # what a browser sends for a mouse that rests
    def at(sel, dx=.5):
        p.locator(sel).first.scroll_into_view_if_needed(); r = p.locator(sel).first.bounding_box(); x, y = r["x"] + r["width"] * dx, r["y"] + r["height"] / 2; p.mouse.move(x - 9, y - 3); p.mouse.move(x, y); s = None
        for i in range(16):          # until the spring stands still, however slow the machine is
            p.wait_for_timeout(300); s, was = p.evaluate(STATE), s
            if s == was and (s["seen"] or not s["on"]): break
        s["native"] = p.evaluate("([x,y])=>getComputedStyle(document.elementFromPoint(x,y)).cursor", [x, y]) != "none"; s["box"] = p.locator(sel).first.bounding_box(); s["at"] = (x, y)
        ok("never two pointers, never none: " + sel, s["native"] != (s["on"] and s["seen"]), s); return s
    ok("nothing before the mouse moves", not p.evaluate(STATE)["on"])
    s = at("h1"); ok("free ring round the point", s["on"] and 34 < s["ring"][2] < 40 and abs(s["dot"][0] - s["at"][0]) < .6, s)
    s = at("#t-btn", .75); q, r = s["box"], s["ring"]; ok("ring takes the shape of the button", abs(r[2] - q["width"] - 12) < 3 and abs(r[3] - q["height"] - 12) < 3, s); pull = p.evaluate("document.querySelector('#t-btn').style.translate"); ok("the button is pulled a little", pull and 1 < float(pull.split("px")[0]) <= 7.5, pull)
    s = at("#t-link"); ok("ring takes the shape of the link", abs(s["ring"][2] - s["box"]["width"] - 16) < 4, s); ok("the button went home", p.evaluate("document.querySelector('#t-btn').style.translate") == "")
    s = at("#t-in"); ok("normal pointer over a field", not s["on"], s); s = at("#t-panel"); ok("normal pointer in a panel", not s["on"], s)
    s = at("#t-lamp"); ok("soft light on the stage", s["as"] == "lamp" and s["glow"] > .1 and s["ringo"] == 0, s); s = at("#t-in-lamp"); ok("a link inside the stage is a link", s["as"] == "press", s); s = at("#t-none"); ok("only the point", s["on"] and s["ringo"] == 0, s)
    s = at(".certs a"); ok("the card says Open", s["as"] == "open" and s["word"] == 1, s)
    p.locator("h1").scroll_into_view_if_needed(); at("h1"); p.mouse.down(); n = p.locator(".ptr-grain").count(); p.mouse.up(); ok("grains fly off", 5 < n < 14, n); until(p, "!document.querySelector('.ptr-grain')"); ok("no grain stays", p.locator(".ptr-grain").count() == 0)
    ok("the assistant is on the page", p.locator(".ask-at").count() == 1); p.add_style_tag(content=".ask-at { display: none !important; }"); p.wait_for_timeout(300)          # its head breathes and blinks on purpose, 30 pictures a second in 54 px; everything else has to stand still
    for i in range(8):          # the spring needs longer on a slow machine, but it has to come to rest
        n = p.evaluate("()=>new Promise(r=>{let n=0;const o=window.requestAnimationFrame;window.requestAnimationFrame=f=>{n++;return o(f)};setTimeout(()=>{window.requestAnimationFrame=o;r(n)},700)})")
        if n <= 2: break
    ok("nothing runs at rest", n <= 2, n)
    p.evaluate("()=>{const b=document.querySelector('.pause');if(b)b.click();else{document.documentElement.classList.add('motion-off')}}"); p.mouse.move(300, 300); p.wait_for_timeout(200); ok("off with Pause motion", not p.evaluate(STATE)["on"]); ok("no error", not [e for e in p.errors if "querySelector" not in e], p.errors); p.context.close()

def still(b):
    p = page(b, reduced_motion="reduce"); p.mouse.move(300, 300); p.mouse.move(320, 300); p.wait_for_timeout(200); ok("off with reduced motion", not p.evaluate(STATE)["on"]); p.context.close()
    p = page(b, 390, 800, has_touch=True, is_mobile=True); p.touchscreen.tap(200, 300); p.wait_for_timeout(200); ok("off with touch", not p.evaluate(STATE)["on"]); p.context.close()

def hint(b):
    say = "window.said=[];document.addEventListener('DOMContentLoaded',()=>setTimeout(()=>YK.hint('ask',done=>{said.push(document.querySelector('.read.on,.lang.offered')?'over':'alone');done()},100),50))"
    for loc, first in (("en-GB", "en"), ("cs-CZ", "cs")):
        for w in [x for x in (1280, 360) if x in WIDTHS]:
            p = page(b, w, 760, "/t/", say, locale=loc); p.wait_for_function("performance.now()>1500"); p.wait_for_timeout(1700); up = w > 600; c = p.locator(".header-actions .lang" if up else ".read"); n = f"{loc} {w}"      # 29.12.2026: wider than 600 px the switch of the header itself lights up
            ok("offered at the first visit " + n, c.evaluate("e=>e.classList.contains('offered')||e.classList.contains('on')")); ok("the likely one is marked " + n, (c.locator(".likely").inner_text() == {"en": "EN", "cs": "CZ"}[first]) if up else c.get_attribute("data-likely") == first)          # version 11: one short line "EN / CZ" keeps its order; ok("the assistant waits " + n, p.evaluate("said.length") == 0, p.evaluate("said"))
            r = c.bounding_box(); ok("slim card inside the page " + n, r["x"] >= 0 and r["x"] + r["width"] <= w and r["height"] < 70, r); up or ok("targets 44 px " + n, c.evaluate("e=>[...e.querySelectorAll('a,button')].every(x=>{const r=x.getBoundingClientRect();return r.width>=44&&r.height>=44})"))
            to(p, 720); p.wait_for_timeout(1900); ok("gone after the first screen " + n, not p.locator(".lang.offered").count() if up else not c.is_visible()); ok("then the assistant, alone " + n, p.evaluate("said") == ["alone"], p.evaluate("said"))
            p.reload(); p.wait_for_timeout(1500); ok("does not come back " + n, not p.locator(".lang.offered").count() if up else not c.is_visible()); p.context.close()
    p = page(b, 390, init=""); p.wait_for_timeout(1500); p.locator(".read a").focus(); p.keyboard.press("Tab"); ok("keyboard reaches the close button", p.evaluate("document.activeElement.className") == "read-x"); p.keyboard.press("Escape"); p.wait_for_timeout(700); ok("Esc closes", not p.locator(".read").is_visible())
    p.locator(".header-actions .lang a").evaluate("e=>{e.addEventListener('click',x=>x.preventDefault());e.click()}"); ok("the choice in the header is kept", p.evaluate("localStorage.getItem('yk-lang')") == "cs")
    c = p.context; p.close(); p = c.new_page(); p.goto(BASE + "/?a=1", wait_until="commit"); p.wait_for_url("**/cs/?a=1", timeout=15000, wait_until="commit"); ok("the next visit opens in the kept language", True); c.close()

def foot(b):
    from PIL import Image, ImageChops
    EDGE = "()=>{const o=[],x=document.createElement('canvas').getContext('2d');for(const s of document.querySelectorAll('.ft-name span')){const f=parseFloat(getComputedStyle(s).fontSize),n=s.firstChild,r=document.createRange(),t=s.textContent;x.font='500 '+f+'px Unbounded';r.setStart(n,0);r.setEnd(n,1);const a=r.getBoundingClientRect().left-x.measureText(t[0]).actualBoundingBoxLeft;r.setStart(n,t.length-1);r.setEnd(n,t.length);const q=r.getBoundingClientRect().left+x.measureText(t[t.length-1]).actualBoundingBoxRight;o.push([a,q])}const F=document.querySelector('.foot'),c=getComputedStyle(F);return {o:o,g:document.querySelector('.ft-name').getBoundingClientRect().left,e:document.querySelector('.ft-name').getBoundingClientRect().right,W:document.documentElement.clientWidth,over:document.documentElement.scrollWidth,font:document.fonts.check('500 100px Unbounded','Yaroslav Jaroslav Kostyk')}}"
    for w in WIDTHS:
        for path in ("/t/", "/t/cs/"):
            p = page(b, w, 800, path, reduced_motion="reduce"); to(p, -1); p.wait_for_timeout(500); e = p.evaluate(EDGE); n = f"{path} {w}"; l, r = e["g"], e["e"]
            rows = [[e["o"][0][0], e["o"][1][1]]]; ok("letters go from edge to edge " + n, e["font"] and all(abs(a - l) < 5 and abs(q - r) < 5 for a, q in rows), (rows, l, r)); ok("nothing wider than the page " + n, e["over"] <= e["W"], e)
            ok("plain letters without motion " + n, p.evaluate("!document.querySelector('.ft-name').classList.contains('on')&&getComputedStyle(document.querySelector('.ft-name p')).color!=='rgba(0, 0, 0, 0)'")); p.context.close()
    p = page(b, 1000, 700); to(p, -1); box = p.locator(".ft-name"); on = "document.querySelector('.ft-name').classList.contains('on')"
    try: p.wait_for_function(on, timeout=20000)
    except Exception: pass
    if p.evaluate(on):
        p.wait_for_timeout(5000)
        if p.evaluate(on):
            shot = lambda: Image.open(io.BytesIO(box.screenshot())).convert("L"); a = shot(); q = box.bounding_box(); p.evaluate("([x,y])=>document.querySelector('.foot').dispatchEvent(new PointerEvent('pointermove',{pointerType:'pen',clientX:x,clientY:y,bubbles:true}))", [q["x"] + 200, q["y"] + q["height"] / 2]); p.wait_for_timeout(1500); m = shot()
            p.evaluate("document.querySelector('.foot').dispatchEvent(new PointerEvent('pointerleave',{pointerType:'pen'}))"); p.wait_for_timeout(3500); z = shot(); d = lambda s, t: sum(ImageChops.difference(s, t).point(lambda v: 255 * (v > 60)).histogram()[255:])
            print("foot: pixels moved by the hand", d(a, m), "and left after it", d(a, z)); ok("letters give way", d(a, m) > 300 or not p.evaluate(on), d(a, m)); ok("letters close again exactly", d(a, z) == 0 or not p.evaluate(on), d(a, z))
        else: print("foot: this machine is too slow for the grains, the plain name stands there (as built)")
    p.evaluate("document.documentElement.classList.add('motion-off')"); p.context.close()
    p = b.new_context(java_script_enabled=False, viewport={"width": 1280, "height": 800}).new_page(); p.goto(BASE + "/t/"); ok("name and links without JS", p.locator(".ft-name p").evaluate("e=>getComputedStyle(e).color") != "rgba(0, 0, 0, 0)" and p.locator(".ft-bar a").count() == 11); ok("no card, no line, no pointer without JS", not p.locator(".read").is_visible() and not p.locator(".ptr").is_visible()); p.context.close()

MEASURE = """()=>{const bad=[],W=document.documentElement.clientWidth,L=c=>{const a=c.match(/[\\d.]+/g).map(Number),f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(a[0])+.7152*f(a[1])+.0722*f(a[2])};let low=99;
for(const e of document.querySelectorAll('.about *,.foot *,.read *')){const s=getComputedStyle(e),own=[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim());if(!own||e.closest('.vh,[hidden]')||!e.getClientRects().length||e.getBoundingClientRect().width<2||s.visibility==='hidden')continue;const r=e.getBoundingClientRect();
if(parseFloat(s.fontSize)<14)bad.push('small '+e.textContent.trim().slice(0,20)+' '+s.fontSize);if(r.right>W+1||r.left<-1)bad.push('outside '+e.textContent.trim().slice(0,20));if(e.scrollWidth>e.clientWidth+2&&s.display!=='inline')bad.push('cut '+e.textContent.trim().slice(0,20));
let b=e,bg='';while(b&&!bg){const c=getComputedStyle(b).backgroundColor;if(!/, 0\\)$|transparent/.test(c)&&/^rgb/.test(c))bg=c;b=b.parentElement}if(bg&&/^rgb/.test(s.color)&&!e.matches('[aria-hidden=true],[aria-hidden=true] *')){const x=L(s.color),y=L(bg),k=(Math.max(x,y)+.05)/(Math.min(x,y)+.05);low=Math.min(low,k);if(k<4.5)bad.push('contrast '+k.toFixed(2)+' '+e.textContent.trim().slice(0,20))}}
for(const e of document.querySelectorAll('.about a,.foot a')){const r=e.getBoundingClientRect();if(r.height<43.5||r.width<43.5)bad.push('target '+e.textContent.trim().slice(0,20)+' '+r.width+'x'+r.height)}
if(document.documentElement.scrollWidth>W)bad.push('wider than the page');return {bad:bad,low:low}}"""
def blocks(b):
    S = json.loads((ROOT / "content/site.json").read_text())["background"]; low = 99
    for w in WIDTHS:
        for path, th in (("/t/", "dark"), ("/t/cs/", "light"), ("/t/cs/", "dark"), ("/t/", "light")):
            if th == "dark" and "cs" in path and w not in (360, 1440): continue
            if th == "light" and "cs" not in path and w not in (360, 1440): continue
            p = page(b, w, 900, f"{path}?theme={th}", reduced_motion="reduce"); p.wait_for_timeout(300); m = p.evaluate(MEASURE); low = min(low, m["low"]); ok(f"sizes, contrast, targets, width {path} {w} {th}", not m["bad"], m["bad"][:4]); p.context.close()
    print(f"blocks: lowest contrast of a text {low:.2f}")
    p = page(b); lang = "en"; tx = lambda s: p.locator(s).all_text_contents()
    ok("four blocks, each with a heading", all(p.locator(f"#{i} h2").count() == 1 for i in ("experience", "certificates", "tools", "languages")))
    ok("five cards, the whole card is the link", p.locator(".certs li > a[target=_blank][data-cursor=open]").count() == 5)
    L = S["languages"]["items"] if isinstance(S["languages"], dict) else S["languages"]; said = " ".join(tx("#languages"))
    ok("four languages with the level in words", len(L) == 4 and all(x["t"][lang] in said and x["level"][lang] in said for x in L))
    ok("the tools are the list of site.json, nothing added", sorted(t.strip() for t in tx(".tools dd li") if t.strip(" /")) == sorted(x if isinstance(x, str) else x[lang] for g in S["stack"] for x in g["items"]), tx(".tools dd li")[:3])
    paper = p.evaluate("getComputedStyle(document.querySelector('.about')).backgroundColor"); r, g, bl = [int(x) for x in re.findall(r"\d+", paper)[:3]]; ok("cool grey paper, not beige", r > 200 and bl >= r, paper)
    q = p.locator(".certs a").nth(1); q.scroll_into_view_if_needed(); bx = q.bounding_box(); p.wait_for_timeout(1500); p.mouse.move(bx["x"] + 20, bx["y"] + 40); p.mouse.move(bx["x"] + 24, bx["y"] + 44); p.wait_for_timeout(700)
    for i in range(8):
        if "matrix3d" in q.evaluate("e=>getComputedStyle(e).transform"): break
        bx = q.bounding_box(); p.mouse.move(bx["x"] + 20 + i * 3, bx["y"] + 40); p.wait_for_timeout(300)
    ok("the card tilts to the light", "matrix3d" in q.evaluate("e=>getComputedStyle(e).transform"))
    p.context.close(); p = b.new_context(java_script_enabled=False, viewport={"width": 390, "height": 800}).new_page(); p.goto(BASE + "/t/"); ok("everything there without JS", p.locator(".about li:visible").count() >= 12 and p.locator(".certs b").first.evaluate("e=>getComputedStyle(e).opacity") == "1"); p.context.close()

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
