/* core.js - shared by every page, no libraries. window.YK is the only global.
   The inline script in <head> has already set the classes js / has-motion / motion-off and data-theme before the first paint.
   YK.theme()               "dark" or "light"; YK.setTheme(name) changes and keeps it; "themechange" on window tells the others
   YK.motionOn()            may something move right now (setting, pause button, hidden tab)
   YK.onMotion(fn)          called when that answer changes
   YK.Loop(el, draw, fps)   canvas loop: frame cap, off-screen and hidden-tab pause, quality governor
   YK.canvas(c, max)        size a canvas to its box (pixel ratio up to max, 2 by default), returns {ctx, w, h, dpr}
   YK.inView(el, on, off, opt)  enter / leave callbacks
   YK.quality.level         0 full, 1 pixel ratio 1, 2 half the points and 20 fps, 3 still
   YK.later(el, fn)         lay out a [data-later] block when it is needed, then call fn
   YK.vt(el, name)          mark an element for the page-to-page transition
   YK.picOf(slug, leaving, was)  every page with pictures of projects says which of them goes along to the next page or comes from the last one: {el, mix, low, place, after} or nothing
   YK.comes                 a picture is on its way to this page: everything has to stand before the first frame
   YK.sight(r, top, low)    the part of a box that is seen in the window, under the header (or between top and low)
   YK.arrive(root)          the classes mv-h, mv-line, mv-down, mv-pic, mv-up inside root (base.css says what they do); the page itself is done, call it for what a script adds later
   YK.arrived(el, fn)       fn runs once when el is seen for the first time (at once when it lies in the window already); true is given to it when it came from below and something may move */
(function () {
  "use strict";
  var d = document.documentElement, KEY = "yk-motion";
  var YK = window.YK = {}, subs = [];
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  YK.reduce = reduce;
  YK.lang = d.lang === "cs" ? "cs" : "en";
  YK.params = new URLSearchParams(location.search);
  YK.motionOn = function () { return !reduce.matches && !d.classList.contains("motion-off") && !document.hidden; };
  YK.onMotion = function (fn) { subs.push(fn); };
  function changed() { subs.forEach(function (fn) { fn(YK.motionOn()); }); }
  document.addEventListener("visibilitychange", changed);
  if (reduce.addEventListener) reduce.addEventListener("change", function () { d.classList.toggle("has-motion", !reduce.matches); changed(); });
  /* the sign in the tab turns with the tab (icon.svg asks for the scheme itself); a browser that keeps the picture it drew first is asked to draw it again when the scheme changes */
  var sign = document.querySelector('link[rel="icon"][type="image/svg+xml"]'), dark = window.matchMedia("(prefers-color-scheme: dark)");
  if (sign && dark.addEventListener) dark.addEventListener("change", function () { sign.href = sign.href.split("#")[0] + "#" + (dark.matches ? "dark" : "light"); });

  /* ---------- theme: dark at the first visit, the choice is kept; ?theme= in the address wins without being kept ---------- */
  var THEME = "yk-theme", fading = 0, goal = "";      // goal: chosen, but the page is not painted yet
  YK.theme = function () { return d.getAttribute("data-theme") === "light" ? "light" : "dark"; };
  function paint(name) {
    if (name === YK.theme()) { goal = ""; return; }
    goal = ""; d.setAttribute("data-theme", name);
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute("content", m.getAttribute("data-" + name));
    window.dispatchEvent(new CustomEvent("themechange", { detail: name }));
  }
  YK.setTheme = function (name) {
    name = name === "light" ? "light" : "dark";
    try { localStorage.setItem(THEME, name); } catch (e) {}
    if (YK.params.has("theme")) {                             // the choice is newer than the address
      YK.params.delete("theme"); var q = YK.params.toString();
      history.replaceState(history.state, "", location.pathname + (q ? "?" + q : "") + location.hash);
    }
    if (name === (goal || YK.theme())) return;
    goal = name;
    if (reduce.matches || document.hidden) { paint(name); return; }
    var id = ++fading, cls = document.startViewTransition ? "theme-fade" : "theme-colours", end = function () { if (id === fading) d.classList.remove(cls); };
    d.classList.add(cls);
    if (document.startViewTransition) {
      var vt = document.startViewTransition(function () { paint(name); });
      vt.ready.catch(quiet); vt.updateCallbackDone.catch(quiet); vt.finished.then(end, end);             // a second press skips the first fade: not an error
      setTimeout(function () { if (id === fading && goal === name) { vt.skipTransition(); paint(name); } }, 500);      // a busy computer is slow to take the picture of the old page: the press still has to answer
      setTimeout(function () { if (id === fading && d.classList.contains(cls)) vt.skipTransition(); }, 1600);      // and to draw the new one: the page is never held in the change
    } else { d.getBoundingClientRect(); paint(name); setTimeout(end, 300); }
  };
  function quiet() {}
  window.addEventListener("storage", function (e) { if (e.key === THEME && e.newValue && !YK.params.has("theme")) paint(e.newValue === "light" ? "light" : "dark"); });
  window.addEventListener("pageshow", function (e) {          // back to a page kept in memory: another page may have changed the theme
    var kept = null; try { kept = localStorage.getItem(THEME); } catch (x) {}
    if (e.persisted && kept && !YK.params.has("theme") && kept !== YK.theme()) paint(kept === "light" ? "light" : "dark");
  });

  YK.debounce = function (fn, ms) { var id; return function () { clearTimeout(id); id = setTimeout(fn, ms); }; };
  YK.rnd = function (seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; };

  /* ---------- quality governor: five slow seconds in a row lower the level by one ---------- */
  var q = YK.quality = { level: 0, onChange: [] };
  function lower() { if (q.level >= 3) return; q.level++; q.onChange.forEach(function (fn) { fn(q.level); }); }

  YK.canvas = function (c, max) {
    var dpr = q.level ? 1 : Math.min(window.devicePixelRatio || 1, max || 2), r = c.getBoundingClientRect();
    c.width = Math.max(1, Math.round(r.width * dpr)); c.height = Math.max(1, Math.round(r.height * dpr));
    var ctx = c.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: r.width, h: r.height, dpr: dpr };
  };

  YK.Loop = function (el, draw, fps) {
    var self = this, visible = true, raf = 0, last = 0, n = 0, cost = 0, t1 = 0, slow = 0, was = 0, asked = 0, lag = 0;      // fps may be a function: less at rest, more in a movement, 0 = sleeps until the next kick
    this.t0 = performance.now();
    function frame(now) {
      raf = 0;
      if (!visible || !YK.motionOn() || q.level >= 3) return;
      if (document.readyState === "complete" && asked) lag = performance.now() - asked > 100 ? lag + 1 : 0; if (lag >= 3) self.heavy = true;      // three times in a row over a tenth of a second for one picture: no graphics card behind this window
      var cap = Math.min(q.level >= 2 ? 20 : 60, typeof fps === "function" ? fps() : fps || 30); if (!cap) { asked = 0; self.asleep = true; return; } if (cap !== was) { was = cap; t1 = n = cost = 0; }
      if (now - last >= 1000 / cap - 1) {
        last = now;
        var a = performance.now(); draw(now); cost += performance.now() - a; n++;
        if (!t1) t1 = now;
        if (now - t1 >= 1000) {             // one second: average draw cost, and frames that really came
          slow = (cost / n > 14 || n < cap * .6) ? slow + 1 : 0;
          if (slow >= 5) { slow = 0; lower(); }
          n = 0; cost = 0; t1 = now;
        }
      }
      function next() { asked = performance.now(); raf = requestAnimationFrame(frame); }
      if (cap < 20) raf = setTimeout(next, 1000 / cap - 25); else next();      // a slow loop sleeps in between
    }
    this.kick = function () { t1 = 0; n = 0; cost = 0; asked = 0; self.asleep = false; if (!raf && visible && YK.motionOn() && q.level < 3) raf = requestAnimationFrame(frame); };
    this.still = function () { draw(performance.now()); };
    this.visible = function () { return visible; };
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[es.length - 1].isIntersecting; self.kick(); }, { rootMargin: "80px" }).observe(el);
    YK.onMotion(self.kick);
  };

  YK.inView = function (el, on, off, opt) {
    if (!("IntersectionObserver" in window)) { on && on(el); return; }
    var was = false;
    new IntersectionObserver(function (es) {
      var v = es[es.length - 1].isIntersecting;
      if (v && !was) { was = true; on && on(el); } else if (!v && was) { was = false; off && off(el); }
    }, opt || { threshold: .3 }).observe(el);
  };

  /* Safari draws the ring of the keyboard round everything a script gives the focus to, after a finger too: the ring waits for the first key (base.css) */
  ["pointerdown", "touchstart"].forEach(function (n) { document.addEventListener(n, function () { d.classList.add("by-hand"); }, { capture: true, passive: true }); });
  document.addEventListener("keydown", function (e) { if (!e.metaKey && !e.ctrlKey && !e.altKey) d.classList.remove("by-hand"); }, true);

  YK.comes = take(); if (YK.comes) d.classList.add("pic-comes");
  /* the parts of home.js start one after another, each in a task of its own (tools/build.py), so the page answers between them; what a part puts here itself comes right after it. The first one waits until the blocks under the first screen are laid out
     (window.ykLay, home.html): every part measures them. All at once when a picture has to land on the page */
  var jobs = [], more = null; YK.done = !!YK.comes;                       // YK.done: every part stands. The window is loaded before that
  function next() {
    if (window.ykLay && window.ykLay()) { setTimeout(next, 10); return; }
    var fn = jobs.shift(); more = [];
    try { fn(); } finally { jobs = more.concat(jobs); more = null; if (jobs.length) setTimeout(next, 0); else settle(); }
  }
  /* a place further down that was asked for while the blocks above it still changed their height (the address, a press on the menu in the first second): there once more when everything stands, unless the visitor has moved on */
  var asked = !!location.hash && (performance.getEntriesByType("navigation")[0] || {}).type === "navigate", moves = ["wheel", "touchmove", "keydown"];
  function onMove() { asked = false; } function onPlace() { asked = !!location.hash; }
  moves.forEach(function (n) { window.addEventListener(n, onMove, { passive: true }); }); window.addEventListener("hashchange", onPlace);
  function settle() {
    var y = -1, same = 0; YK.done = true;
    (function look() {                                                                             // the glide to that place is over: it was aimed at where the place was when it began
      if (asked) { same = window.scrollY === y ? same + 1 : 0; y = window.scrollY; if (same < 3) { setTimeout(look, 60); return; } }
      moves.forEach(function (n) { window.removeEventListener(n, onMove); }); window.removeEventListener("hashchange", onPlace);
      var to = asked && document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (to && Math.abs(to.getBoundingClientRect().top) < window.innerHeight) to.scrollIntoView();
    })();
  }
  YK.task = function (fn) { if (YK.comes) fn(); else if (more) more.push(fn); else if (jobs.push(fn) === 1) setTimeout(next, 0); };

  /* a heavy block far down the page: [data-later] is not laid out until YK.later() brings it back (near, or at the first touch, key or scroll) */
  var held = [].slice.call(document.querySelectorAll("[data-later]"));
  held.forEach(function (el) { el.classList.add("later"); });
  YK.later = function (el, fn) {
    var ev = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart", "scroll"], done = false;
    function go() { if (done) return; done = true; ev.forEach(function (n) { window.removeEventListener(n, go); }); if (io) io.disconnect(); el.classList.remove("later"); fn(); }
    var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) { if (es[es.length - 1].isIntersecting) go(); }, { rootMargin: "100% 0px" }) : null;
    if (!io) { go(); return; }
    ev.forEach(function (n) { window.addEventListener(n, go, { passive: true }); }); io.observe(el.parentElement);
  };

  /* ---------- arriving: what lies below the window waits there and comes in once; what is on the screen already is left alone, so nothing ever flashes or comes late ---------- */
  var EASE = "cubic-bezier(.23,1,.32,1)", WAY = ".mv-h, .mv-line, .mv-down, .mv-pic, .mv-up, [data-words]", waits = [], turn = 0, turnAt = 0;
  var gate = "IntersectionObserver" in window && Element.prototype.animate ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) waits.filter(function (w) { return w.el === e.target; }).forEach(function (w) { w.come(YK.motionOn() && e.boundingClientRect.bottom > 0); }); });
  }, { rootMargin: "100000px 0px 12% 0px" }) : null;                                           // above the window counts as seen: a jump past it leaves nothing behind
  function below(el) { return el.getBoundingClientRect().top >= window.innerHeight; }
  function wait(el, fn, under) {                                                                // under: looked up beforehand for a whole list. One look per line, with writing between them, lays the page out anew every time: half a second on a slow phone
    if (!gate || !YK.motionOn() || !(under === undefined ? below(el) : under)) return false;
    var w = { el: el, come: function (moves) { waits.splice(waits.indexOf(w), 1); if (!waits.some(function (o) { return o.el === el; })) gate.unobserve(el); fn(moves); } };
    waits.push(w); gate.observe(el); return true;
  }
  function all() { waits.slice().forEach(function (w) { w.come(false); }); }                        // the movement is switched off, or the page is printed: everything stands
  function still() {                                                                             // and what is on its way already is there at once: «Pause motion» stops the page, it does not let it run out
    all(); if (document.getAnimations) document.getAnimations().forEach(function (a) { if (a.playState === "running" && a.effect && a.effect.getComputedTiming().endTime < Infinity) a.finish(); });
  }
  YK.onMotion(function () { if (!document.hidden && !YK.motionOn()) { still(); setTimeout(still, 0); } }); window.addEventListener("beforeprint", still);      // once more after all the others have heard it: what they set back does not glide there
  YK.arrived = function (el, fn) { if (!wait(el, fn)) fn(false); };
  function late(step) { var now = performance.now(); turn = now - turnAt < 60 ? Math.min(turn + 1, 4) : 0; turnAt = now; return turn * step; }      // what comes together comes one after the other, the last one no later than a quarter of a second

  /* a heading is cut into words for the way in only, afterwards its own text stands there again */
  function heading(h, under) {
    var cuts = [];
    if (!wait(h, function (moves) {
      var end = function () { cuts.forEach(function (c) { c.spans[0].parentNode.insertBefore(c.text, c.spans[0]); c.spans.forEach(function (s) { s.remove(); }); }); cuts = []; h.classList.remove("mv-go"); };
      if (!moves) { end(); return; }
      var words = [].slice.call(h.querySelectorAll(".wd")), line = -1, top = -1e9, run;
      words.map(function (w) { return w.offsetTop; }).forEach(function (y, i) {
        if (y > top + 4) { top = y; line++; } words[i].classList.remove("dim");
        run = words[i].firstChild.animate([{ transform: "translateY(112%)" }, { transform: "none" }], { duration: 500, delay: line * 60, easing: EASE, fill: "backwards" });
      });
      if (run) run.onfinish = run.oncancel = end; else end();
    }, under)) return;
    h.classList.add("mv-go");
    (function cut(node) {
      [].slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 1) { cut(n); return; } if (n.nodeType !== 3 || !n.data.trim()) return;
        var spans = [];
        n.data.split(/([ \n]+)/).forEach(function (w) {
          if (!w) return; var s = document.createElement("span"); if (w.trim()) { s.className = "wd dim"; s.appendChild(document.createElement("i")).textContent = w; } else s.textContent = " ";
          spans.push(s); node.insertBefore(s, n);
        });
        cuts.push({ text: n, spans: spans }); n.remove();
      });
    })(h);
  }
  var FROM = { "mv-line": { transform: "scaleX(0)" }, "mv-down": { transform: "scaleY(0)" }, "mv-pic": { transform: "scale(1.04)" }, "mv-up": { transform: "translateY(14px)" } };
  YK.arrive = function (root) {
    var list = [].filter.call((root || document).querySelectorAll(WAY), function (el) { return !el.mvSet; }), under = list.map(below);
    list.forEach(function (el, i) {
      el.mvSet = true;
      if (el.hasAttribute("data-words") || el.classList.contains("mv-h")) { el.removeAttribute("data-words"); heading(el, under[i]); return; }
      var kind = Object.keys(FROM).filter(function (k) { return el.classList.contains(k); })[0], line = kind === "mv-line" || kind === "mv-down";
      if (!wait(el, function (moves) {
        el.classList.remove("mv-wait"); if (!moves) return;
        var way = { duration: line ? 500 : 450, delay: late(45), easing: line ? "cubic-bezier(.5,0,.1,1)" : EASE, fill: "backwards" };
        if (kind !== "mv-pic") { el.animate([FROM[kind], {}], way); if (kind === "mv-up") el.animate([{ opacity: 0 }, {}], { duration: 240, delay: way.delay, easing: "linear", fill: "backwards" }); return; }      // readable within half a second, the way itself runs out softly
        [].forEach.call(el.children, function (c) { c.animate([FROM[kind], {}], { duration: 500, easing: EASE }); c.animate([{ opacity: 0 }, {}], { duration: 260, easing: "linear" }); });
      }, under[i])) return;
      el.classList.add("mv-wait");
    });
  };
  if (!window.ykLay) YK.arrive();

  YK.vt = function (el, name) { if (el) el.style.viewTransitionName = name || "none"; };

  /* ---------- page to page: the picture of a project goes along. The names p-pic and p-head are there for the moment of the change only.
     The page that is left keeps in the session what flies, the next one takes it from there (base.html holds its first frame until the scripts have run) ---------- */
  function get(key) { try { return JSON.parse(sessionStorage.getItem(key)); } catch (e) { return null; } }
  function put(key, v) { try { if (v) sessionStorage.setItem(key, JSON.stringify(v)); else sessionStorage.removeItem(key); } catch (e) {} }
  function take() { var f = get("yk-pic"); put("yk-pic"); return f && f.to === location.pathname && Date.now() - f.at < 8000 && !reduce.matches && !d.classList.contains("motion-off") ? f : null; }
  function slugOf(path) { var m = /\/work\/([\w-]+)\/$/.exec(path); return m && m[1]; }
  YK.sight = function (r, top, low) {
    if (top === undefined) { top = document.querySelector(".site-header"); top = top ? Math.max(0, top.getBoundingClientRect().bottom) : 0; }
    var l = Math.max(0, r.left), t = Math.max(top, r.top); return { l: l, t: t, w: Math.max(0, Math.min(d.clientWidth, r.right) - l), h: Math.max(0, Math.min(window.innerHeight, low === undefined ? 1e9 : low, r.bottom) - t) };
  };
  var pressed = "", named = [];
  function name(p, open) { named = [p.el]; YK.vt(p.el, "p-pic"); if (!open) { named.push(document.querySelector(".site-header")); YK.vt(named[1], "p-head"); } }
  function unname() { named.forEach(function (el) { YK.vt(el); }); named = []; }
  function look(slug, leaving, was) {                         // the picture of this page, if it is on the screen: its corners, and how much of it lies under the lower edge of the window that shows it
    var p = YK.picOf && YK.picOf(slug, leaving, was); if (!p) return null;
    var r = p.el.getBoundingClientRect(), v = YK.sight(r, p.low === undefined ? undefined : 0); if (!r.height || v.h < r.height * .3 || v.w < r.width * .3) return null;
    p.r = parseFloat(getComputedStyle(p.el).borderTopLeftRadius) || 0; p.w = r.width; p.cut = p.low === undefined ? 0 : Math.max(0, Math.round((r.bottom - p.low) / r.height * 1000) / 10); return p;
  }
  document.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest("a[href]"); if (a) pressed = a.href; }, true);
  window.addEventListener("pageswap", function (e) {
    var here = slugOf(location.pathname), was = get("yk-place"), to = e.activation && e.activation.entry ? e.activation.entry.url : pressed || (here && was ? location.origin + was.page : "");
    if (!e.viewTransition || !to || reduce.matches || d.classList.contains("motion-off")) return;
    to = new URL(to).pathname; var there = slugOf(to), slug = here || there;
    var on = here && there && there === YK.onward; if (on) slug = there;      // from a project to the next one, whose picture ends the page (case.js)
    if (!slug || here && !on && !/^(\/cs)?\/(projects\/)?$/.test(to)) return;
    var p = look(slug, true); if (!p) return;
    name(p, p.low !== undefined);
    put("yk-pic", { slug: slug, to: to, at: Date.now(), r: p.r, w: p.w, cut: p.cut, mix: p.mix });
    if (!here) put("yk-place", { page: location.pathname, slug: slug, y: window.scrollY, place: p.place });
  });
  window.addEventListener("pagehide", unname);
  window.addEventListener("pagereveal", function (e) {
    var f = YK.comes || take(), was = get("yk-place"), vt = e.viewTransition; YK.comes = null; unname(); if (!f || !vt) return;
    var p = look(f.slug, false, was && was.slug === f.slug && was.page === location.pathname ? was : null); if (!p) return;
    var img = p.el.querySelector("img"), c = d.classList, mix = p.mix || f.mix, small = p.w < f.w;
    name(p, p.low !== undefined); c.add("pic-goes"); if (mix) c.add("pic-mix"); else if (small || !img || !img.complete || !img.naturalWidth) c.add("pic-old");      // of the two the larger one is seen, and the new one not before it is there
    if (!mix && !small && img && c.contains("pic-old")) img.decode().then(function () { c.remove("pic-old"); }, quiet);
    vt.ready.then(function () {                               // the corners stay round on the whole way
      d.animate({ clipPath: [[f.cut, f.r], [p.cut, p.r]].map(function (k) { return "inset(0 0 " + k[0] + "% 0 round " + k[1] + "px)"; }) }, { duration: 480, easing: EASE, fill: "both", pseudoElement: "::view-transition-group(p-pic)" });
    }).catch(quiet);
    function end() { unname(); c.remove("pic-goes", "pic-mix", "pic-old"); if (p.after) p.after(); }
    vt.finished.then(end, end);
  });

  function init() {
    /* pause motion (kept between pages) */
    document.querySelectorAll(".pause").forEach(function (b) {
      var t = b.querySelector("span");
      function sync() { var off = d.classList.contains("motion-off"); b.setAttribute("aria-pressed", off ? "true" : "false"); t.textContent = b.getAttribute(off ? "data-play" : "data-pause"); }
      sync();
      b.addEventListener("click", function () {
        var off = d.classList.toggle("motion-off");
        try { localStorage.setItem(KEY, off ? "off" : "on"); } catch (e) {}
        sync(); changed();
      });
    });

    /* theme switch: the label says where the press leads */
    document.querySelectorAll(".theme").forEach(function (b) {
      var sync = function () { b.setAttribute("aria-label", b.getAttribute(YK.theme() === "light" ? "data-dark" : "data-light")); };
      sync(); window.addEventListener("themechange", sync);
      b.addEventListener("click", function () { YK.setTheme((goal || YK.theme()) === "light" ? "dark" : "light"); });
    });
    if (YK.params.has("theme")) document.addEventListener("click", function (e) {      // a link opened with ?theme= stays in that theme while it is in the address
      var a = e.target.closest && e.target.closest("a[href]"), th = YK.params.get("theme");
      if (!th || !a || a.origin !== location.origin || a.pathname === location.pathname || !/\/$/.test(a.pathname)) return;
      var u = new URL(a.href); u.searchParams.set("theme", th); a.href = u.href;
    }, true);

    /* menu: closes by its button, a link, Esc, a tap outside and by itself when the page is scrolled away */
    var burger = document.querySelector(".burger"), menu = document.getElementById("menu"), bar = document.querySelector(".site-header");
    if (burger && menu) {
      var from = 0, pressed = 0;
      var place = function () { return Math.max(0, Math.min(window.scrollY, d.scrollHeight - window.innerHeight)); };      // the rubber band of iOS does not count
      var set = function (open, focus) {
        if (open === !menu.hidden) return;
        var inside = menu.contains(document.activeElement);
        document.body.classList.toggle("menu-open", open); menu.hidden = !open;
        burger.setAttribute("aria-expanded", open ? "true" : "false"); burger.setAttribute("aria-label", burger.getAttribute(open ? "data-close" : "data-open"));
        if (open) from = place(); else if (focus || inside) burger.focus({ preventScroll: true });
        if (open && menu.animate && YK.motionOn()) menu.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], { duration: 180, easing: "cubic-bezier(.23,1,.32,1)" });
      };
      burger.addEventListener("click", function () { set(menu.hidden, true); });
      menu.addEventListener("click", function (e) { if (e.target.closest("a")) set(false); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !menu.hidden) set(false, true); });
      document.addEventListener("pointerdown", function (e) { if (!menu.hidden && !bar.contains(e.target)) { set(false, true); pressed = e.timeStamp; } });
      document.addEventListener("click", function (e) {        // the tap that closed the menu does nothing else
        if (pressed && e.timeStamp - pressed < 600 && !bar.contains(e.target)) { e.preventDefault(); e.stopPropagation(); burger.focus({ preventScroll: true }); }      // the press itself has taken the focus away
        pressed = 0;
      }, true);
      window.addEventListener("scroll", function () { if (!menu.hidden && Math.abs(place() - from) > 12) set(false); }, { passive: true });
      window.addEventListener("resize", function () { if (!menu.hidden && !burger.offsetWidth) set(false); });
    }

    /* copy buttons */
    document.querySelectorAll("[data-copy]").forEach(function (b) {
      var label = b.textContent, id;
      if (b.getAttribute("aria-live") === null) b.setAttribute("aria-live", "polite");
      b.addEventListener("click", function () {
        var done = function () { b.textContent = b.getAttribute("data-done"); b.classList.add("done"); clearTimeout(id); id = setTimeout(function () { b.textContent = label; b.classList.remove("done"); }, 1600); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(b.getAttribute("data-copy")).then(done, function () {});
      });
    });

    /* local time in Czechia; the HTML holds the plain zone name, so nothing is empty without JS */
    var clocks = document.querySelectorAll("time.cet");
    if (clocks.length && window.Intl) (window.requestIdleCallback || function (fn) { setTimeout(fn, 300); })(function () {      // loading the time zones is slow on a phone, so it waits for a quiet moment
      var f = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Prague", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
      var z = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Prague", timeZoneName: "shortOffset" });
      var tick = function () {
        var now = new Date(), t = f.format(now), summer = /\+2/.test(z.format(now)), zone = YK.lang === "cs" ? (summer ? "SELČ" : "SEČ") : (summer ? "CEST" : "CET");
        clocks.forEach(function (e) { e.textContent = t + " " + zone; e.setAttribute("datetime", t); });
      };
      tick(); setInterval(tick, 20000);
    });

    var onScroll = function () { bar.classList.toggle("is-scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true }); requestAnimationFrame(onScroll);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else if (window.ykLay) { var way = document.querySelector(".route"); if (way) way.classList.add("goes"); YK.task(YK.arrive); YK.task(init); }      // the class of route.js already here: as long as the scenes are not laid out it costs nothing
  else init();
})();
