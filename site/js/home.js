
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
var sign = document.querySelector('link[rel="icon"][type="image/svg+xml"]'), dark = window.matchMedia("(prefers-color-scheme: dark)");
if (sign && dark.addEventListener) dark.addEventListener("change", function () { sign.href = sign.href.split("#")[0] + "#" + (dark.matches ? "dark" : "light"); });
var THEME = "yk-theme", fading = 0, goal = "";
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
if (YK.params.has("theme")) {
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
vt.ready.catch(quiet); vt.updateCallbackDone.catch(quiet); vt.finished.then(end, end);
setTimeout(function () { if (id === fading && goal === name) { vt.skipTransition(); paint(name); } }, 500);
setTimeout(function () { if (id === fading && d.classList.contains(cls)) vt.skipTransition(); }, 1600);
} else { d.getBoundingClientRect(); paint(name); setTimeout(end, 300); }
};
function quiet() {}
window.addEventListener("storage", function (e) { if (e.key === THEME && e.newValue && !YK.params.has("theme")) paint(e.newValue === "light" ? "light" : "dark"); });
window.addEventListener("pageshow", function (e) {
var kept = null; try { kept = localStorage.getItem(THEME); } catch (x) {}
if (e.persisted && kept && !YK.params.has("theme") && kept !== YK.theme()) paint(kept === "light" ? "light" : "dark");
});
YK.debounce = function (fn, ms) { var id; return function () { clearTimeout(id); id = setTimeout(fn, ms); }; };
YK.rnd = function (seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; };
var q = YK.quality = { level: 0, onChange: [] };
function lower() { if (q.level >= 3) return; q.level++; q.onChange.forEach(function (fn) { fn(q.level); }); }
YK.canvas = function (c, max) {
var dpr = q.level ? 1 : Math.min(window.devicePixelRatio || 1, max || 2), r = c.getBoundingClientRect();
c.width = Math.max(1, Math.round(r.width * dpr)); c.height = Math.max(1, Math.round(r.height * dpr));
var ctx = c.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
return { ctx: ctx, w: r.width, h: r.height, dpr: dpr };
};
YK.Loop = function (el, draw, fps) {
var self = this, visible = true, raf = 0, last = 0, n = 0, cost = 0, t1 = 0, slow = 0, was = 0, asked = 0, lag = 0;
this.t0 = performance.now();
function frame(now) {
raf = 0;
if (!visible || !YK.motionOn() || q.level >= 3) return;
if (document.readyState === "complete" && asked) lag = performance.now() - asked > 100 ? lag + 1 : 0; if (lag >= 3) self.heavy = true;
var cap = Math.min(q.level >= 2 ? 20 : 60, typeof fps === "function" ? fps() : fps || 30); if (!cap) { asked = 0; self.asleep = true; return; } if (cap !== was) { was = cap; t1 = n = cost = 0; }
if (now - last >= 1000 / cap - 1) {
last = now;
var a = performance.now(); draw(now); cost += performance.now() - a; n++;
if (!t1) t1 = now;
if (now - t1 >= 1000) {
slow = (cost / n > 14 || n < cap * .6) ? slow + 1 : 0;
if (slow >= 5) { slow = 0; lower(); }
n = 0; cost = 0; t1 = now;
}
}
function next() { asked = performance.now(); raf = requestAnimationFrame(frame); }
if (cap < 20) raf = setTimeout(next, 1000 / cap - 25); else next();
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
["pointerdown", "touchstart"].forEach(function (n) { document.addEventListener(n, function () { d.classList.add("by-hand"); }, { capture: true, passive: true }); });
document.addEventListener("keydown", function (e) { if (!e.metaKey && !e.ctrlKey && !e.altKey) d.classList.remove("by-hand"); }, true);
YK.comes = take(); if (YK.comes) d.classList.add("pic-comes");
var jobs = [], more = null; YK.done = !!YK.comes;
function next() {
if (window.ykLay && window.ykLay()) { setTimeout(next, 10); return; }
var fn = jobs.shift(); more = [];
try { fn(); } finally { jobs = more.concat(jobs); more = null; if (jobs.length) setTimeout(next, 0); else settle(); }
}
var asked = !!location.hash && (performance.getEntriesByType("navigation")[0] || {}).type === "navigate", moves = ["wheel", "touchmove", "keydown"];
function onMove() { asked = false; } function onPlace() { asked = !!location.hash; }
moves.forEach(function (n) { window.addEventListener(n, onMove, { passive: true }); }); window.addEventListener("hashchange", onPlace);
function settle() {
var y = -1, same = 0; YK.done = true;
(function look() {
if (asked) { same = window.scrollY === y ? same + 1 : 0; y = window.scrollY; if (same < 3) { setTimeout(look, 60); return; } }
moves.forEach(function (n) { window.removeEventListener(n, onMove); }); window.removeEventListener("hashchange", onPlace);
var to = asked && document.getElementById(decodeURIComponent(location.hash.slice(1)));
if (to && Math.abs(to.getBoundingClientRect().top) < window.innerHeight) to.scrollIntoView();
})();
}
YK.task = function (fn) { if (YK.comes) fn(); else if (more) more.push(fn); else if (jobs.push(fn) === 1) setTimeout(next, 0); };
var held = [].slice.call(document.querySelectorAll("[data-later]"));
held.forEach(function (el) { el.classList.add("later"); });
YK.later = function (el, fn) {
var ev = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart", "scroll"], done = false;
function go() { if (done) return; done = true; ev.forEach(function (n) { window.removeEventListener(n, go); }); if (io) io.disconnect(); el.classList.remove("later"); fn(); }
var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) { if (es[es.length - 1].isIntersecting) go(); }, { rootMargin: "100% 0px" }) : null;
if (!io) { go(); return; }
ev.forEach(function (n) { window.addEventListener(n, go, { passive: true }); }); io.observe(el.parentElement);
};
var EASE = "cubic-bezier(.23,1,.32,1)", WAY = ".mv-h, .mv-line, .mv-down, .mv-pic, .mv-up, [data-words]", waits = [], turn = 0, turnAt = 0;
var gate = "IntersectionObserver" in window && Element.prototype.animate ? new IntersectionObserver(function (es) {
es.forEach(function (e) { if (e.isIntersecting) waits.filter(function (w) { return w.el === e.target; }).forEach(function (w) { w.come(YK.motionOn() && e.boundingClientRect.bottom > 0); }); });
}, { rootMargin: "100000px 0px 12% 0px" }) : null;
function below(el) { return el.getBoundingClientRect().top >= window.innerHeight; }
function wait(el, fn, under) {
if (!gate || !YK.motionOn() || !(under === undefined ? below(el) : under)) return false;
var w = { el: el, come: function (moves) { waits.splice(waits.indexOf(w), 1); if (!waits.some(function (o) { return o.el === el; })) gate.unobserve(el); fn(moves); } };
waits.push(w); gate.observe(el); return true;
}
function all() { waits.slice().forEach(function (w) { w.come(false); }); }
function still() {
all(); if (document.getAnimations) document.getAnimations().forEach(function (a) { if (a.playState === "running" && a.effect && a.effect.getComputedTiming().endTime < Infinity) a.finish(); });
}
YK.onMotion(function () { if (!document.hidden && !YK.motionOn()) { still(); setTimeout(still, 0); } }); window.addEventListener("beforeprint", still);
YK.arrived = function (el, fn) { if (!wait(el, fn)) fn(false); };
function late(step) { var now = performance.now(); turn = now - turnAt < 60 ? Math.min(turn + 1, 4) : 0; turnAt = now; return turn * step; }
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
if (kind !== "mv-pic") { el.animate([FROM[kind], {}], way); if (kind === "mv-up") el.animate([{ opacity: 0 }, {}], { duration: 240, delay: way.delay, easing: "linear", fill: "backwards" }); return; }
[].forEach.call(el.children, function (c) { c.animate([FROM[kind], {}], { duration: 500, easing: EASE }); c.animate([{ opacity: 0 }, {}], { duration: 260, easing: "linear" }); });
}, under[i])) return;
el.classList.add("mv-wait");
});
};
if (!window.ykLay) YK.arrive();
YK.vt = function (el, name) { if (el) el.style.viewTransitionName = name || "none"; };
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
function look(slug, leaving, was) {
var p = YK.picOf && YK.picOf(slug, leaving, was); if (!p) return null;
var r = p.el.getBoundingClientRect(), v = YK.sight(r, p.low === undefined ? undefined : 0); if (!r.height || v.h < r.height * .3 || v.w < r.width * .3) return null;
p.r = parseFloat(getComputedStyle(p.el).borderTopLeftRadius) || 0; p.w = r.width; p.cut = p.low === undefined ? 0 : Math.max(0, Math.round((r.bottom - p.low) / r.height * 1000) / 10); return p;
}
document.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest("a[href]"); if (a) pressed = a.href; }, true);
window.addEventListener("pageswap", function (e) {
var here = slugOf(location.pathname), was = get("yk-place"), to = e.activation && e.activation.entry ? e.activation.entry.url : pressed || (here && was ? location.origin + was.page : "");
if (!e.viewTransition || !to || reduce.matches || d.classList.contains("motion-off")) return;
to = new URL(to).pathname; var there = slugOf(to), slug = here || there;
var on = here && there && there === YK.onward; if (on) slug = there;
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
name(p, p.low !== undefined); c.add("pic-goes"); if (mix) c.add("pic-mix"); else if (small || !img || !img.complete || !img.naturalWidth) c.add("pic-old");
if (!mix && !small && img && c.contains("pic-old")) img.decode().then(function () { c.remove("pic-old"); }, quiet);
vt.ready.then(function () {
d.animate({ clipPath: [[f.cut, f.r], [p.cut, p.r]].map(function (k) { return "inset(0 0 " + k[0] + "% 0 round " + k[1] + "px)"; }) }, { duration: 480, easing: EASE, fill: "both", pseudoElement: "::view-transition-group(p-pic)" });
}).catch(quiet);
function end() { unname(); c.remove("pic-goes", "pic-mix", "pic-old"); if (p.after) p.after(); }
vt.finished.then(end, end);
});
function init() {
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
document.querySelectorAll(".theme").forEach(function (b) {
var sync = function () { b.setAttribute("aria-label", b.getAttribute(YK.theme() === "light" ? "data-dark" : "data-light")); };
sync(); window.addEventListener("themechange", sync);
b.addEventListener("click", function () { YK.setTheme((goal || YK.theme()) === "light" ? "dark" : "light"); });
});
if (YK.params.has("theme")) document.addEventListener("click", function (e) {
var a = e.target.closest && e.target.closest("a[href]"), th = YK.params.get("theme");
if (!th || !a || a.origin !== location.origin || a.pathname === location.pathname || !/\/$/.test(a.pathname)) return;
var u = new URL(a.href); u.searchParams.set("theme", th); a.href = u.href;
}, true);
var burger = document.querySelector(".burger"), menu = document.getElementById("menu"), bar = document.querySelector(".site-header");
if (burger && menu) {
var from = 0, pressed = 0;
var place = function () { return Math.max(0, Math.min(window.scrollY, d.scrollHeight - window.innerHeight)); };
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
document.addEventListener("click", function (e) {
if (pressed && e.timeStamp - pressed < 600 && !bar.contains(e.target)) { e.preventDefault(); e.stopPropagation(); burger.focus({ preventScroll: true }); }
pressed = 0;
}, true);
window.addEventListener("scroll", function () { if (!menu.hidden && Math.abs(place() - from) > 12) set(false); }, { passive: true });
window.addEventListener("resize", function () { if (!menu.hidden && !burger.offsetWidth) set(false); });
}
document.querySelectorAll("[data-copy]").forEach(function (b) {
var label = b.textContent, id;
if (b.getAttribute("aria-live") === null) b.setAttribute("aria-live", "polite");
b.addEventListener("click", function () {
var done = function () { b.textContent = b.getAttribute("data-done"); b.classList.add("done"); clearTimeout(id); id = setTimeout(function () { b.textContent = label; b.classList.remove("done"); }, 1600); };
if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(b.getAttribute("data-copy")).then(done, function () {});
});
});
var clocks = document.querySelectorAll("time.cet");
if (clocks.length && window.Intl) (window.requestIdleCallback || function (fn) { setTimeout(fn, 300); })(function () {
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
else if (window.ykLay) { var way = document.querySelector(".route"); if (way) way.classList.add("goes"); YK.task(YK.arrive); YK.task(init); }
else init();
})();
YK.task(function () {
(function () {
"use strict";
var d = document.documentElement;
var hints = [], speaks = false, first = false, timer = 0;
function next() {
clearTimeout(timer); if (speaks) return;
var now = performance.now(), i, h = null, soon = 0;
for (i = 0; i < hints.length; i++) { if (first && hints[i].name !== "lang") continue; if (hints[i].at <= now) { h = hints.splice(i, 1)[0]; break; } soon = soon ? Math.min(soon, hints[i].at) : hints[i].at; }
if (!h) { if (soon) timer = setTimeout(next, soon - now + 5); return; }
speaks = true; if (h.name === "lang") first = false;
var over = false, done = function () { if (over) return; over = true; setTimeout(function () { speaks = false; next(); }, 900); };
if (!h.show.length) setTimeout(done, 8000);
try { h.show(done); } catch (e) { done(); throw e; }
}
YK.hint = function (name, show, ms) {
var h = { name: name, show: show, at: performance.now() + (ms || 0) }; if (name === "lang") { first = true; hints.unshift(h); } else hints.push(h);
next(); return function () { var i = hints.indexOf(h); if (i > -1) hints.splice(i, 1); if (name === "lang") first = false; next(); };
};
var line = document.querySelector(".rline"), room = 1, asked = 0;
function read() { asked = 0; var p = Math.max(0, Math.min(1, window.scrollY / room)); line.style.setProperty("--p", p.toFixed(4)); line.classList.toggle("on", room > 40 && p > .001); }
function ask() { if (!asked) asked = requestAnimationFrame(read); }
function size() { room = Math.max(1, d.scrollHeight - window.innerHeight); ask(); }
window.addEventListener("scroll", ask, { passive: true }); window.addEventListener("resize", size); window.addEventListener("load", size);
if (window.ResizeObserver) new ResizeObserver(size).observe(document.body); size();
var card = document.querySelector(".read"), KEEP = "yk-lang", SEEN = "yk-lang-seen";
function keep(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
document.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest("a[hreflang]"); if (a) { keep(KEEP, a.getAttribute("hreflang")); keep(SEEN, "1"); } });
var known = true; try { known = !!(localStorage.getItem(KEEP) || localStorage.getItem(SEEN)); } catch (e) {}
if (card && !known) YK.hint("lang", function (done) {
if (window.scrollY > window.innerHeight * .5) { done(); return; }
var likely = "en", all = navigator.languages || [navigator.language || ""], i, id = 0, gone = false;
for (i = 0; i < all.length; i++) { if (/^(cs|sk)/i.test(all[i])) { likely = "cs"; break; } if (/^en/i.test(all[i])) break; }
var box = card.querySelector("div"), sw = document.querySelector(".header-actions .lang"), seen = function () { return !!sw && sw.offsetWidth > 0; }, up = seen(), el = up ? sw : card, lit = up ? "offered" : "on";
card.setAttribute("data-likely", likely);
function hang() {
if (seen()) { leave(); return; }
card.style.bottom = ""; var x = card.offsetLeft, y = card.offsetTop, W = card.offsetWidth, H = card.offsetHeight, under = [].map.call(document.querySelectorAll(".hero :is(h1 .w, .hero-lead, .hero-live, .btn, .hero-bottom > *)"), function (e) { return e.getBoundingClientRect(); }).filter(function (q) { return q.width && q.left < x + W + 10 && q.right > x - 10 && q.top - 10 < y + H && q.bottom + 4 > y; });
if (under.length) card.style.bottom = Math.round(window.innerHeight - Math.min.apply(0, under.map(function (q) { return q.top; })) + 12) + "px";
}
if (up) sw.querySelector(likely === YK.lang ? "b" : "a").classList.add("likely"); else { card.hidden = false; hang(); window.addEventListener("resize", hang); }
el.classList.add(lit);
function leave() {
if (gone) return; gone = true; clearTimeout(id); keep(SEEN, "1"); window.removeEventListener("scroll", past); window.removeEventListener("resize", hang); document.removeEventListener("click", busy);
if (card.contains(document.activeElement)) { var b = document.querySelector(".brand"); if (b) b.focus({ preventScroll: true }); }
el.classList.remove(lit); setTimeout(function () { card.hidden = true; }, 500); done();
}
function past() { if (window.scrollY > window.innerHeight * .5) leave(); }
function busy(e) { if (e.target.closest && e.target.closest(".meet-btn")) leave(); }
function wait() { clearTimeout(id); id = setTimeout(function () { if (el.matches(":hover") || el.contains(document.activeElement)) wait(); else leave(); }, 8000); }
wait(); setTimeout(function () { keep(SEEN, "1"); }, 1500); window.addEventListener("scroll", past, { passive: true }); document.addEventListener("click", busy);
box.querySelector("button").addEventListener("click", function () { keep(KEEP, YK.lang); leave(); });
card.querySelector(".read-x").addEventListener("click", leave);
card.addEventListener("keydown", function (e) { if (e.key === "Escape") leave(); });
}, d.classList.contains("intro") ? 1500 : 700);
var cur = document.querySelector(".ptr"), fine = window.matchMedia("(hover: hover) and (pointer: fine)");
if (!cur || !cur.animate) return;
var dot = cur.querySelector(".ptr-dot"), ring = cur.querySelector(".ptr-ring"), glow = cur.querySelector(".ptr-glow"), word = ring.firstElementChild;
var NATIVE = 'input:not([type="submit"]):not([type="button"]):not([type="checkbox"]):not([type="radio"]), textarea, select, dialog, iframe, video[controls], audio, [contenteditable], [role="dialog"], .pv, [data-cursor="native"]';
var PRESS = 'a[href], button, summary, label, [role="button"], [role="tab"], input';
var on = false, met = false, x = 0, y = 0, at = null, as = "", hit = null, big = false, raf = 0, last = 0, stale = false, toned = 0, pulls = [];
var S = [0, 0, 36, 36, 18], V = [0, 0, 0, 0, 0], GOAL = [0, 0, 36, 36, 18];
function look(el) {
at = el; hit = null; big = false; toned = performance.now(); var mode = "";
if (el.closest(NATIVE)) mode = "native";
else for (var e = el; e && e !== d; e = e.parentElement) {
if (e.hasAttribute("data-cursor")) { mode = e.getAttribute("data-cursor"); break; }
if (e.matches(PRESS)) { var r = e.getBoundingClientRect(); if (r.width <= 380 && r.height <= 110) hit = e; else big = true; mode = "press"; break; }
}
if (mode !== as) { as = mode; cur.setAttribute("data-as", as); }
show(as !== "native");
}
function show(v) { if (v === on) return; on = v; d.classList.toggle("ptr-on", v); if (v) { S[0] = px = x; S[1] = py = y; V = [0, 0, 0, 0, 0]; wipe(); } else { hit = null; } kick(); }
function light(el) { var m = getComputedStyle(el).color.match(/[\d.]+/g); return !m || m.length < 3 || (m[0] * .3 + m[1] * .59 + m[2] * .11) * (/^color/.test(getComputedStyle(el).color) ? 255 : 1) > 118; }
function tone() { if (!at || !at.isConnected) return; cur.classList.toggle("dark", !light(at)); ring.classList.toggle("dark", !light(hit && hit.parentElement || at)); }
var heat = 0, speed = 0, when = 0, was = 0, way = [1, 0], px = 0, py = 0, tail = [], dust = [], cv = null, cx = null, drawn = null, D = 1;
function head() { var a = heat ? Math.atan2(way[1], way[0]) : 0; dot.style.transform = "translate(" + x + "px," + y + "px)" + (heat ? " rotate(" + a.toFixed(3) + "rad) translateX(" + (-12 * heat).toFixed(2) + "px) scale(" + (1 + 3 * heat).toFixed(3) + "," + (1 - .22 * heat).toFixed(3) + ")" : ""); }
function sow(X, Y) {
var l = tail[tail.length - 1]; if (!l || !heat) return; var dx = X - l.x, dy = Y - l.y, len = Math.hypot(dx, dy), n = Math.min(60, len / 1.9 * heat), i, k, off, v; if (len < 1) return;
n = Math.floor(n + Math.random()); if (dust.length > 420) return;
for (i = 0; i < n; i++) { k = Math.random(); off = (Math.random() + Math.random() - 1) * 8; v = Math.random() * 150 * heat; dust.push({ x: l.x + dx * k - dy / len * off, y: l.y + dy * k + dx / len * off, vx: dx / len * v - dy / len * off * 5, vy: dy / len * v + dx / len * off * 5, t: 0, life: .18 + Math.random() * Math.random() * .32, s: 1 + Math.random() * 1.7, ink: cur.classList.contains("dark") }); }
}
function wipe() { heat = speed = 0; tail = []; dust = []; if (cv) { cv.hidden = true; if (drawn) { cx.clearRect(drawn[0], drawn[1], drawn[2], drawn[3]); drawn = null; } } cur.classList.remove("fast"); }
function comet(now, real, whole) {
var dx = x - px, dy = y - py, took = when > was ? Math.max(.004, (when - was) / 1000) : whole, want, i, p, k; px = x; py = y; was = when;
speed += (Math.hypot(dx, dy) / took - speed) * (1 - Math.exp(-whole / .035)); want = Math.max(0, Math.min(1, (speed - 1000) / 2400));
heat += (want - heat) * (1 - Math.exp(-real / (want > heat ? .03 : .1))); if (heat < .012 && want === 0) heat = 0;
if (dx || dy) { k = Math.hypot(way[0] * 30 + dx, way[1] * 30 + dy) || 1; way = [(way[0] * 30 + dx) / k, (way[1] * 30 + dy) / k]; }
head(); cur.classList.toggle("fast", heat > .12);
while (tail.length && now - tail[0].t > 190) tail.shift();
var worth = dust.length || tail.some(function (q) { return q.h > 0; });
if (!worth) { if (cv && !cv.hidden) { if (drawn) cx.clearRect(drawn[0], drawn[1], drawn[2], drawn[3]); drawn = null; cv.hidden = true; } return heat > 0 || speed > 20; }
if (!cv) { cv = document.createElement("canvas"); cur.insertBefore(cv, dot); cx = cv.getContext("2d"); }
var W = window.innerWidth, H = window.innerHeight; D = Math.min(window.devicePixelRatio || 1, 1.5);
if (cv.width !== Math.round(W * D) || cv.height !== Math.round(H * D)) { cv.width = Math.round(W * D); cv.height = Math.round(H * D); cv.style.width = W + "px"; cv.style.height = H + "px"; drawn = null; }
cv.hidden = false; cx.setTransform(D, 0, 0, D, 0, 0); if (drawn) cx.clearRect(drawn[0], drawn[1], drawn[2], drawn[3]);
var l = 1e9, t = 1e9, r = -1e9, b = -1e9, ink = cur.classList.contains("dark"), rgb = ink ? "6,7,9" : "244,246,248";
function at(X, Y) { if (X < l) l = X; if (X > r) r = X; if (Y < t) t = Y; if (Y > b) b = Y; }
if (tail.length > 2) {
var A = [], B = [], n = tail.length, first = tail[0], fade = cx.createLinearGradient(x, y, first.x, first.y);
if (Math.hypot(x - first.x, y - first.y) > 6) {
fade.addColorStop(0, "rgba(" + rgb + ",.8)"); fade.addColorStop(.35, "rgba(" + rgb + ",.4)"); fade.addColorStop(1, "rgba(" + rgb + ",0)");
for (i = 0; i < n; i++) { p = tail[i]; var o = tail[Math.max(0, i - 1)], q = tail[Math.min(n - 1, i + 1)], ex = q.x - o.x, ey = q.y - o.y, e = Math.hypot(ex, ey) || 1, w = 3.8 * p.h * (1 - (now - p.t) / 190) * (i / (n - 1)); A.push(p.x - ey / e * w, p.y + ex / e * w); B.unshift(p.x + ey / e * w, p.y - ex / e * w); at(p.x, p.y); }
cx.beginPath(); for (i = 0; i < A.length; i += 2) cx[i ? "lineTo" : "moveTo"](A[i], A[i + 1]); for (i = 0; i < B.length; i += 2) cx.lineTo(B[i], B[i + 1]); cx.closePath(); cx.fillStyle = fade; cx.fill();
}
}
for (i = dust.length; i--;) {
p = dust[i]; p.t += real; k = 1 - p.t / p.life; if (k <= 0) { dust.splice(i, 1); continue; }
p.vx *= 1 - 3.2 * real; p.vy = p.vy * (1 - 3.2 * real) + 60 * real; p.x += p.vx * real; p.y += p.vy * real; at(p.x, p.y);
cx.globalAlpha = Math.min(1, k * 1.5) * .85; cx.fillStyle = p.ink ? "#060709" : "#f4f6f8"; var z = p.s * (.55 + .45 * k); cx.fillRect(p.x - z / 2, p.y - z / 2, z, z);
}
cx.globalAlpha = 1; drawn = r < l ? null : [l - 8, t - 8, r - l + 16, b - t + 16];
return true;
}
function goal() {
var g = GOAL; g[0] = x; g[1] = y; g[2] = g[3] = big ? 52 : 36; g[4] = g[2] / 2;
if (as === "open") { var w = word.offsetWidth + 36; g[2] = w; g[3] = 42; g[4] = 21; g[0] = Math.max(w / 2 + 6, Math.min(d.clientWidth - w / 2 - 6, x)); g[1] = y + (y > window.innerHeight - 70 ? -40 : 40); }
if (!hit) return;
var rs = hit.getClientRects(), r = null, i, p = pulled(hit), px = p ? p.x : 0, py = p ? p.y : 0;
for (i = 0; i < rs.length; i++) if (!r || (y >= rs[i].top - 4 && y <= rs[i].bottom + 4 && x >= rs[i].left - 4 && x <= rs[i].right + 4)) r = rs[i];
if (!r || !r.width || !hit.isConnected) { hit = null; return; }
var btn = parseFloat(getComputedStyle(hit).borderTopLeftRadius) || 0, mx = r.left - px + r.width / 2, my = r.top - py + r.height / 2, dx = x - mx, dy = y - my, out = btn ? 6 : 8;
if (btn && getComputedStyle(hit).position !== "fixed") { if (!p && getComputedStyle(hit).translate === "none") pulls.push(p = { el: hit, x: 0, y: 0, vx: 0, vy: 0 }); if (p) { p.gx = Math.max(-7, Math.min(7, dx * .12)); p.gy = Math.max(-6, Math.min(6, dy * .2)); mx += p.x; my += p.y; } }
g[0] = mx + dx * .04; g[1] = my + dy * .06; g[2] = r.width + out * 2; g[3] = r.height + (btn ? out * 2 : 4); g[4] = btn ? Math.min(btn + out, g[3] / 2) : 10;
}
function pulled(el) { for (var i = 0; i < pulls.length; i++) if (pulls[i].el === el) return pulls[i]; return null; }
function free() { pulls.forEach(function (p) { p.el.style.translate = ""; }); pulls = []; }
function frame(now) {
raf = 0; if (!YK.motionOn()) { off(); return; }
var whole = Math.max(.002, last ? (now - last) / 1000 : .016), real = Math.min(.1, whole), dt = Math.min(.04, last ? (now - last) / 1000 : .008), n = Math.ceil(dt / .006), h = dt / n, i, j, move = false; last = now;
if (stale) { stale = false; var e = on && document.elementFromPoint(x, y); if (e && e !== at) look(e); }
if (on) {
goal(); if (now - toned < 450) { tone(); move = true; }
for (i = 0; i < 5; i++) {
for (j = 0; j < n; j++) { V[i] += ((GOAL[i] - S[i]) * (i < 2 ? 330 : 300) - V[i] * (i < 2 ? 27 : 25)) * h; S[i] += V[i] * h; }
if (Math.abs(GOAL[i] - S[i]) + Math.abs(V[i]) * .05 > .15) move = true; else { S[i] = GOAL[i]; V[i] = 0; }
}
var fast = hit || as === "open" ? 0 : Math.min(.28, Math.hypot(V[0], V[1]) / 5200), turn = fast > .01 ? Math.atan2(V[1], V[0]) : 0, w = Math.max(8, S[2]), t = Math.max(8, S[3]);
ring.style.width = w.toFixed(1) + "px"; ring.style.height = t.toFixed(1) + "px"; ring.style.borderRadius = Math.max(0, S[4]).toFixed(1) + "px";
ring.style.transform = "translate(" + (S[0] - w / 2).toFixed(2) + "px," + (S[1] - t / 2).toFixed(2) + "px) rotate(" + turn.toFixed(3) + "rad) scale(" + ((1 + fast) * (1 - heat * .3)).toFixed(3) + "," + ((1 - fast * .6) * (1 - heat * .5)).toFixed(3) + ")";
ring.style.opacity = heat && !hit && (!as || as === "press") ? Math.max(0, .8 - heat * 1.7).toFixed(2) : "";
if (comet(now, real, whole)) move = true;
glow.style.transform = "translate(" + S[0].toFixed(1) + "px," + S[1].toFixed(1) + "px)";
}
for (i = pulls.length; i--;) {
var p = pulls[i], home = p.el !== hit || !on, gx = home ? 0 : p.gx, gy = home ? 0 : p.gy;
for (j = 0; j < n; j++) { p.vx += ((gx - p.x) * 240 - p.vx * 22) * h; p.vy += ((gy - p.y) * 240 - p.vy * 22) * h; p.x += p.vx * h; p.y += p.vy * h; }
if (Math.abs(gx - p.x) + Math.abs(gy - p.y) + (Math.abs(p.vx) + Math.abs(p.vy)) * .05 > .1) move = true; else if (home) { p.el.style.translate = ""; pulls.splice(i, 1); continue; }
p.el.style.translate = p.x.toFixed(2) + "px " + p.y.toFixed(2) + "px";
}
if (!on && cv && !cv.hidden) wipe();
if (move) kick(); else last = 0;
}
function kick() { if (!raf) raf = requestAnimationFrame(frame); }
function off() { on = false; at = hit = null; as = ""; d.classList.remove("ptr-on"); free(); wipe(); last = 0; }
function moved(e) {
if (e.pointerType !== "mouse" || !fine.matches || !YK.motionOn()) { if (at) off(); return; }
var rests = !at && (!met || e.type === "pointerover" || e.clientX === x && e.clientY === y); met = true; x = e.clientX; y = e.clientY; when = e.timeStamp; if (rests) return;
cur.hidden = false;
if (x >= d.clientWidth || y >= window.innerHeight) { show(false); at = null; return; }
if (on && e.type === "pointermove") (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(function (c) { sow(c.clientX, c.clientY); tail.push({ x: c.clientX, y: c.clientY, t: performance.now(), h: heat }); });
head(); if (e.target !== at && e.target.closest) look(e.target); kick();
}
window.addEventListener("pointermove", moved, { passive: true }); window.addEventListener("pointerover", moved, { passive: true });
window.addEventListener("scroll", function () { if (on) { stale = true; kick(); } }, { passive: true, capture: true });
d.addEventListener("pointerleave", function () { show(false); at = null; });
window.addEventListener("blur", function () { if (document.activeElement && document.activeElement.tagName === "IFRAME") { show(false); at = null; } });
window.addEventListener("themechange", function () { toned = performance.now(); if (on) kick(); });
YK.onMotion(function (m) { if (!m) off(); });
window.addEventListener("pagehide", off);
window.addEventListener("pointerdown", function (e) {
if (e.pointerType !== "mouse") { off(); return; } if (!on || e.button) return;
for (var i = 0; i < 9; i++) {
var g = document.createElement("i"), a = (i + Math.random()) * .698, r = 22 + Math.random() * 36, s = .5 + Math.random() * .8, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; g.className = "ptr-grain"; cur.appendChild(g);
var run = g.animate([{ transform: "translate(" + x + "px," + y + "px) scale(" + s + ")", opacity: 1 }, { transform: "translate(" + X + "px," + Y + "px) scale(" + s + ")", opacity: .9, offset: .55 }, { transform: "translate(" + (X + Math.cos(a) * 5) + "px," + (Y + 16) + "px) scale(" + s * .4 + ")", opacity: 0 }], { duration: 480 + Math.random() * 260, easing: "cubic-bezier(.16,.8,.4,1)", fill: "both" });
run.onfinish = run.oncancel = g.remove.bind(g);
}
V[2] -= 260; V[3] -= hit ? 60 : 260; kick();
}, { passive: true });
})();
});
YK.task(function () {
(function () {
"use strict";
var LAND = 1.98, QUICK = .88, MELT = .78, SLOTS = 8, STEP = 24, SIGN = 700, STREAM = [900, 4600], TILE = 112, HOLD = [.4, 7, 1 / 30, 1.1], EDGE = .72;
var LOOSE = [
"uniform vec4 P[8];uniform vec4 W;uniform vec4 F;uniform vec4 K;uniform vec4 C;uniform vec4 Y;uniform vec4 D[3];uniform vec4 D2[3];",
"float ha(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}",
"float cloud(vec2 p){p=mat2(.8,.6,-.6,.8)*p;vec2 i=floor(p),f=p-i;f*=f*(3.-2.*f);return mix(mix(ha(i),ha(i+vec2(1.,0.)),f.x),mix(ha(i+vec2(0.,1.)),ha(i+1.),f.x),f.y)-.5;}",
"vec3 drawn(vec2 p){vec3 r=vec3(0.);for(int i=0;i<3;i++){vec4 k=D[i];if(k.z<=0.)continue;vec2 q=p-k.xy;q.y*=.82;float l=length(q)/k.z;if(l>1.5)continue;",
"l+=cloud(p/(k.w*.36)+D2[i].z)*.7+cloud(p/3.7)*.4;float f=1.-smoothstep(.08,1.,l);if(f>r.x)r=vec3(f,D2[i].xy);}return r;}",
"float gone(vec2 p,float f){return f<=0.?0.:smoothstep(.04,.96,f*1.3+(cloud(p/1.3)+.7*cloud(p/2.8+9.))*.55*smoothstep(0.,.2,f));}",
"float melt(float y,float d){return smoothstep(0.,.3,C.y-K.w-d-.1*(1.-y));}",
"float bare(float y){return 1.-smoothstep(0.,.25,C.y-K.x-K.y*(1.-y)-K.z);}",
"float front(vec2 p){return clamp((F.x-p.y+(sin(p.x*.07+1.3)+sin(p.x*.031+p.y*.05))*F.y*.16)/F.y,0.,1.6);}",
"vec3 push(vec2 p){float R=C.z,c=0.,w=0.;vec2 s=vec2(0.);",
"for(int i=0;i<8;i++){vec4 k=P[i];if(k.w<=0.)continue;vec2 d=p-k.xy;float l=length(d)+.01,f=1.-smoothstep(R*.25,R,l);c=max(c,smoothstep(0.,.5,f)*k.w);s+=d/l*f*k.z*smoothstep(0.,R*.3,l);w+=f*abs(k.z);}",
"s*=R*.56/max(1.,w);",
"if(W.w>0.){vec2 d=p-W.xy;float l=length(d)+.01,q=(l-W.z)/(C.w*.62),f=exp(-q*q)*W.w;c=max(c,smoothstep(.06,.6,f));s+=d/l*f*C.w*.26;}",
"return vec3(c,s);}",
"vec3 loose(vec2 p){vec3 r=push(p);r.x=max(r.x,smoothstep(0.,.4,front(p)));return r;}"].join("");
var GRAIN_V = ["precision highp float;attribute vec4 a;attribute vec2 b;attribute vec2 o;",
"uniform vec4 V;uniform vec4 B;uniform vec4 B0;uniform vec2 Y0;uniform vec4 R[16];uniform vec2 H;uniform vec4 Q;uniform vec4 A0;uniform vec4 A1;uniform vec4 N;", LOOSE,
"varying vec4 v;varying vec4 c;varying vec4 g;",
"vec2 flow(vec2 p,float t){p*=.012;return vec2(sin(p.y*1.7+t*.8+sin(p.x*1.1+t*.5)*1.3),sin(p.x*1.5-t*.6+cos(p.y*1.3+t*.4)*1.4));}",
"vec2 way(vec2 p,vec2 q,vec2 r,float e){return mix(mix(p,q,e),mix(q,r,e),e);}",
"vec2 old(vec2 h,float y){float k=clamp(y*16.-.5,0.,15.),f=floor(k);vec4 r=mix(R[int(f)],R[int(min(f+1.,15.))],k-f);return vec2(mix(r.z,r.w,clamp((h.x-r.x)/max(r.y-r.x,1.),0.,1.)),Y0.x+y*Y0.y);}",
"void main(){float al,lit=0.,rim=0.,sz=Q.z*(.76+.48*a.z),e=1.,t=C.x;vec2 h=B.xy+a.xy*B.zw,p=h,uv=a.xy,s=h;",
"if(Q.x<.5){float y=clamp((h.y-Y.x)/Y.y,0.,1.),d=K.x+K.y*(1.-y)+b.x*K.y*.3,dur=K.z*(.8+.4*b.y),u=clamp((C.y-d)/dur,0.,1.),m=melt(y,.34);vec3 L=loose(h);",
"e=u*u*(3.-2.*u);",
"if(u<1.){s=mix(o*H,old(h,y),Q.w);vec2 g=h-s;float k=sin(o.x*41.+o.y*23.),n=sin(3.1416*e);p=way(s,s+g*.5+vec2(-g.y,g.x)*(.34*k+.12*sin(o.y*70.))*(1.-.6*Q.w),h,e);",
"p+=flow(p,t)*n*24.+(vec2(a.w,b.y)-.5)*n*mix(46.,20.,Q.w);}",
"float land=smoothstep(.86,1.,u),since=C.y-d-dur;lit=1.-smoothstep(-.34,0.,since);if(Q.w>0.)lit=min(lit,.75*sin(3.1416*e));",
"al=(1.-m)*mix(smoothstep(0.,.14,u)*(.35+.5*a.w),1.,max(land,Q.w));rim=land*(1.-m)*(1.-smoothstep(0.,.16,since));sz*=mix(.62,1.,max(land,Q.w))*(1.+.5*max(smoothstep(0.,.3,since),Q.w*(1.-smoothstep(0.,.25,u))));",
"if(u>=1.){float g=front(h),w=pow(g,1.5),x=smoothstep(0.,.34,L.x);p+=L.yz*(.06+1.3*a.w*a.w);p+=flow(p,t)*(1.5*x+w*26.);p+=F.zw*w*(.35+1.3*b.x);",
"al=max(al,x*(1.-smoothstep(.62,1.25,g+(b.y-.5)*.5)));lit=max(lit,max(smoothstep(.12,.7,g)*.85,min(1.,length(L.yz)/C.z)*.5*(.3+a.z)));sz*=mix(1.,mix(.38,.6,smoothstep(0.,.3,g)),x);",
"vec3 f=drawn(h);if(f.x>0.){float k=smoothstep(.02,.2,f.x)*(1.-smoothstep(.45,.95,f.x))*step(.66,a.z);al=max(al*(1.-gone(h,f.x)),k*(.45+.55*b.y));p+=(f.yz*(1.+11.*a.w*a.w)*(.7+.3*sin(t*1.3+b.x*44.))+flow(p,t)*1.8)*k;sz*=1.-.45*k;}}}",
"else if(Q.x<1.5){float k=fract(t/(4.5+5.*b.x)+b.y),y=(h.y-Y.x)/Y.y;p+=vec2((a.x-.5)*1.1+.25,-.8)*k*(26.+34.*a.z)+flow(p,t)*k*9.;",
"al=smoothstep(0.,.14,k)*pow(1.-k,1.3)*.62*melt(clamp(y,0.,1.),.34)*(1.-loose(h).x)*(1.-Q.w);lit=.25+.75*k;rim=1.;sz=Q.z*(.6+.3*a.z);}",
"else if(Q.x<2.5){h=A0.xy+a.xy*A0.z;uv=(h-B.xy)/B.zw;p=h;vec3 L=push(h);float g=front(h),x=smoothstep(.05,.5,L.x)*(1.-smoothstep(.1,.7,g+(b.y-.5)*.3));al=uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.?x*(.45+.55*b.y):0.;",
"p+=L.yz*(.02+1.45*a.w*a.w)+flow(p,t)*2.5*x+F.zw*pow(g,1.5)*(.35+1.3*b.x);lit=min(1.,length(L.yz)/C.z)*.6*(.3+a.z);sz*=.56;}",
"else if(Q.x<3.5){float s=A1.z-a.x*A1.w,n=sin(3.1416*clamp(s,0.,1.));p=way(A0.xy,A0.zw,A1.xy,clamp(s,0.,1.));p+=(vec2(a.w,b.y)-.5)*(2.+n*9.)+flow(p,t)*n*3.;al=step(0.,s)*step(s,1.)*pow(1.-a.x,1.4);lit=1.;sz=1.3+1.3*a.z+1.6*step(a.x,.06);}",
"else{float k=Q.x<4.5?clamp((A1.w-.46*a.w)/.54,0.,1.):fract(b.y+Q.z*(.8+.4*b.x));e=Q.x<4.5?k*k*(3.-2.*k):k*(.6+.4*k);float n=sin(3.1416*e),r=fract(b.x*61.)*6.2832,m=1.-min(1.,e/N.w);vec2 q=(o-.5)*A1.z,w=N.xy-A0.xy+vec2(cos(r),sin(r)*1.2)*pow(a.w,.62)*N.z*.8;",
"s=A0.xy+w;p=way(A0.xy,A0.zw+q*.25,A1.xy+q*(Q.x<4.5?1.:.8),e)+flow(A0.xy*.3+q*.6+vec2(k*160.),t)*n*3.*(1.-m)+w*m*m*(1.+.6*(1.-m))+(vec2(a.x,a.y)-.5)*(a.z*a.z*10.*n*(1.-m)+.35);lit=1.;",
"if(Q.x<4.5){al=smoothstep(0.,.1,k)*mix(.55+.45*a.z,1.,smoothstep(.8,1.,k));sz=mix(1.+1.1*a.z,Q.z,smoothstep(.7,1.,k));}",
"else{uv=(s-B.xy)/B.zw;float f=A1.w*1.25;al=smoothstep(0.,.02,k)*(1.-smoothstep(.8,1.,k))*(1.-smoothstep(f-.16,f,k))*(.55+.45*a.z);lit=smoothstep(0.,.045,k);sz=.95+1.15*a.z*a.z+.35*m;}}",
"v=vec4(uv,lit,al);sz*=Q.y;c=vec4(rim,Q.w>0.&&e<1.?e:1.,clamp(1.2/sz,.12,.5),.55+.9*b.x);",
"sz=max(sz,1.5);g=vec4(sz/(Q.y*B.zw),Q.x>.5&&Q.x<1.5?(p-B.xy)/B.zw:(s-B0.xy)/B0.zw);",
"gl_PointSize=al>.004?sz:0.;vec2 q=al>.004?(p-V.xy)/V.zw*2.-1.:vec2(9.);gl_Position=vec4(q.x,-q.y,0.,1.);}"].join("");
var GRAIN_F = ["precision highp float;uniform sampler2D T;uniform sampler2D T0;uniform vec4 Q;uniform vec4 I;uniform vec2 E;varying vec4 v;varying vec4 c;varying vec4 g;",
"void main(){vec2 at=gl_PointCoord-.5;float s=1.-smoothstep(.5-c.z,.5,length(at)),lit=v.z,al=v.w*s;vec3 k=I.rgb;",
"if(Q.x<2.5){vec2 q=v.xy+at*g.xy;vec4 t=texture2D(T,q);float ok=smoothstep(.2,.5,t.a);k=t.rgb/max(t.a,.01);",
"if(c.x>.01){float r=1.-step(.5,min(min(texture2D(T,v.xy+vec2(E.x,0.)).a,texture2D(T,v.xy-vec2(E.x,0.)).a),texture2D(T,v.xy-vec2(0.,E.y)).a));if(Q.x>.5){vec2 w=g.zw+at*g.xy,z=step(vec2(0.),w)*step(w,vec2(1.));ok*=r*(1.-z.x*z.y*smoothstep(.04,.3,texture2D(T,w).a));}else lit=max(lit,r*c.x*I.a*.4);}",
"if(c.y<1.){vec4 f=texture2D(T0,g.zw+at*g.xy);float m=smoothstep(.25,.75,c.y);k=mix(f.rgb/max(f.a,.01),k,m);ok=mix(smoothstep(.2,.5,f.a),ok,m);}",
"al*=ok;}else if(Q.x>4.5){vec4 t=texture2D(T,clamp(v.xy,0.,1.));float o=smoothstep(.2,.5,t.a);k=mix(I.rgb,t.rgb/max(t.a,.01),o);al*=max(o,v.z);}if(al<.004)discard;",
"k=mix(k,I.rgb*mix(c.w,1.,I.a),lit);gl_FragColor=vec4(k*al,al*(1.-I.a*lit));}"].join("");
var PLATE_V = "precision highp float;attribute vec4 a;uniform vec4 V;uniform vec4 B;varying vec2 v;varying vec2 h;void main(){v=a.xy;h=B.xy+a.xy*B.zw;vec2 q=(h-V.xy)/V.zw*2.-1.;gl_Position=vec4(q.x,-q.y,0.,1.);}";
var PLATE_F = ["precision highp float;uniform sampler2D T;uniform vec4 G;varying vec2 v;varying vec2 h;", LOOSE,
"void main(){vec4 t=texture2D(T,v);if(t.a<.004)discard;float k=max(max(bare(clamp((h.y-Y.x)/Y.y,0.,1.)),loose(h).x),gone(h,drawn(h).x));t.rgb=mix(t.rgb,G.rgb*t.a,G.a);gl_FragColor=t*k;}"].join("");
function software(gl) {
var name = gl.getParameter(gl.RENDERER), x = /^WebKit WebGL/.test(name) && gl.getExtension("WEBGL_debug_renderer_info");
return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : name);
}
YK.dust = function (opt) {
var canvas = document.createElement("canvas"), how = { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: "low-power" };
var gl = window.createImageBitmap && (canvas.getContext("webgl2", how) || canvas.getContext("webgl", how)), two = !!(gl && gl.fenceSync);
if (!gl || software(gl) && !opt.fixed && !opt.keep) return null;
canvas.className = "dust"; canvas.setAttribute("aria-hidden", "true");
var ph = null, from = null, grain, plate, corners, cloud, lights, lit = 0, share = 1, raf = 0, last = 0, seen = true, dead = false, warmed = false;
var clock = 0, hold = 0, begun = 0, stopped = null, on = false, gathering = false, told = true, quick = false, rel = 0, relTo = 0, pts = [], cur = null, wave = null, R = 0, speed = 0, flights = [], signs = [], veil = [0, 0, 0, 0], veilTo = 0, slow = 0, n = 0, bad = 0, late = 0;
function program(vs, fs) {
var p = gl.createProgram();
[[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); gl.attachShader(p, s); });
["a", "b", "o"].forEach(function (name, i) { gl.bindAttribLocation(p, i, name); });
gl.linkProgram(p); return { p: p, u: {} };
}
function names(x) {
if (!gl.getProgramParameter(x.p, gl.LINK_STATUS)) return false;
for (var i = gl.getProgramParameter(x.p, gl.ACTIVE_UNIFORMS); i--;) { var q = gl.getActiveUniform(x.p, i).name; x.u[q.replace("[0]", "")] = gl.getUniformLocation(x.p, q); }
return true;
}
function buffer(data) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; }
var jobs = [], working = false;
function work() { var t = performance.now(); if (dead) return; do jobs.shift()(); while (jobs.length && performance.now() - t < 5); working = jobs.length > 0; if (working) requestAnimationFrame(work); }
function job(fn) { return new Promise(function (ok, no) { jobs.push(function () { try { ok(fn()); } catch (e) { no(e); } }); if (!working) { working = true; requestAnimationFrame(work); } }); }
var texs = {}, STRIP = 384, PRE = { premultiplyAlpha: "premultiply" }, HALF = "UklGRh4AAABXRUJQVlA4TBEAAAAvA8AAEAfQ//73v4CBiOh/AAA=";
function cut(im, y, h) { return createImageBitmap(im, 0, y, im.width, h, PRE); }
var whole = createImageBitmap(new Blob([Uint8Array.from(atob(HALF), function (c) { return c.charCodeAt(0); })], { type: "image/webp" }), PRE).then(function (im) { return cut(im, 0, 2); }).then(function (part) {
return job(function () {
var tex = gl.createTexture(), fb = gl.createFramebuffer(), px = new Uint8Array(4); gl.bindTexture(gl.TEXTURE_2D, tex);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 4, 4, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, part); if (part.close) part.close();
gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.readPixels(1, 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
gl.deleteFramebuffer(fb); gl.deleteTexture(tex); return Math.abs(px[0] - 128) > 16;
});
}).catch(function () { return true; });
function texture(url) {
if (texs[url]) return texs[url];
return texs[url] = fetch(url, { cache: "force-cache" }).then(function (r) { if (!r.ok) throw new Error(url); return r.blob(); }).then(function (b) { return Promise.all([createImageBitmap(b, PRE), whole]); }).then(function (r) {
var im = r[0], t = { w: im.width, h: im.height, tex: null, im: im }, rows = [];
for (var y = 0; y < im.height && !r[1]; y += STRIP) rows.push(y);
return Promise.all(r[1] ? rows.push(0) && [im] : rows.map(function (y) { return cut(im, y, Math.min(STRIP, im.height - y)); })).then(function (parts) {
job(function () {
t.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, im.width, im.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
["WRAP_S", "WRAP_T", "MIN_FILTER", "MAG_FILTER"].forEach(function (k, i) { gl.texParameteri(gl.TEXTURE_2D, gl["TEXTURE_" + k], i < 2 ? gl.CLAMP_TO_EDGE : i === 2 && two ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); });
});
parts.forEach(function (part, i) { job(function () { gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, rows[i], gl.RGBA, gl.UNSIGNED_BYTE, part); if (part.close && part !== im) part.close(); }); });
return job(function () { if (two) { gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.generateMipmap(gl.TEXTURE_2D); } return t; });
});
}).catch(function (e) { delete texs[url]; throw e; });
}
function outline(t) {
var c = document.createElement("canvas"), w = c.width = 96, h = c.height = Math.round(96 * t.h / t.w), x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(t.im, 0, 0, w, h);
if (t.im.close) t.im.close(); t.im = null; return { w: w, h: h, a: x.getImageData(0, 0, w, h).data };
}
var rnd = YK.rnd(20261223), sown = {};
function sow(key, total, mask) {
if (sown[key]) return sown[key];
var s = new Uint16Array(total * 6), i = 0, k = 0, out;
function some() {
for (var end = Math.min(total, k + 15000); k < end; i++) {
var x = (.5 + i * .7548776662466927 + rnd() * .003) % 1, y = (.5 + i * .5698402909980532 + rnd() * .002) % 1;
if (mask && mask.a[((y * mask.h | 0) * mask.w + (x * mask.w | 0)) * 4 + 3] < 24) continue;
var q = 6 * k++; s[q] = x * 65535; s[q + 1] = y * 65535; for (var j = 2; j < 6; j++) s[q + j] = rnd() * 65535;
}
return k < total ? job(some) : job(function () { return { b: buffer(s), n: total }; });
}
return out = sown[key] = job(some);
}
function shine(p) {
var L = p.lights, s = new Uint16Array(p.land * 2), m = L.length / 2;
for (var i = 0; i < p.land; i++) { var k = (rnd() * m | 0) * 2; for (var j = 0; j < 2; j++) s[2 * i + j] = Math.min(1, Math.max(0, L[k + j] + (rnd() - .5) * .012)) * 65535; }
if (lights) gl.deleteBuffer(lights); lights = buffer(s); lit = p.land;
}
grain = program(GRAIN_V, GRAIN_F); plate = program(PLATE_V, PLATE_F);
var par = gl.getExtension("KHR_parallel_shader_compile"), tries = 0;
var built = new Promise(function (ok, no) {
(function poll() {
if (dead) return;
if (par ? tries++ < 500 && ![grain, plate].every(function (x) { return gl.getProgramParameter(x.p, par.COMPLETION_STATUS_KHR); }) : !tries++) { setTimeout(poll, 12); return; }
if (!names(grain) || !names(plate)) { fail(); no(new Error("grains")); return; }
corners = buffer(new Uint16Array([0, 0, 65535, 0, 0, 65535, 65535, 65535])); ok();
})();
});
function fail() { if (dead) return; dead = true; if (raf) cancelAnimationFrame(raf); canvas.remove(); opt.fail(); }
canvas.addEventListener("webglcontextlost", fail);
function now() { return performance.now() / 1000; }
function T() { return stopped != null ? stopped : gathering ? clock : 99; }
function timing() { return quick ? [0, .22, .5, QUICK] : [.02, .62, .95, LAND]; }
function common(x, t) {
gl.useProgram(x.p); var u = x.u, k = timing(), arr = new Float32Array(SLOTS * 4), at = now();
pts = pts.filter(function (q) { return q === cur || at - q.t < 1; });
pts.slice(-SLOTS).forEach(function (q, i) {
var on = Math.min(1, (at - q.born) / .17); on = on * on * (3 - 2 * on);
var age = q === cur ? 0 : at - q.t, back = Math.min(1, Math.max(0, (age - .46) / .5));
arr.set([q.x, q.y, on * Math.exp(-4.2 * age) * Math.cos(6 * age), on * (1 - back * back * (3 - 2 * back))], i * 4);
});
gl.uniform4fv(u.P, arr);
if (wave) { var w = (at - wave.t) / wave.d; gl.uniform4f(u.W, wave.x, wave.y, w * wave.r - ph.wave * .5, w >= 1 ? 0 : Math.min(1, (1 - w) * 4)); } else gl.uniform4f(u.W, 0, 0, 0, 0);
var tall = ph.bottom - ph.top, soft = tall * .34;
gl.uniform4f(u.F, rel > .001 ? ph.top - soft * .2 + rel * (tall + soft * 2.1) : ph.top - 1e4, soft, tall * .3, -tall * .17);
gl.uniform4fv(u.K, k); gl.uniform4f(u.C, stopped != null ? stopped + 3 : at % 3600, t, R || ph.reach[0], ph.wave);
gl.uniform4f(u.Y, ph.top, tall, 0, 0); gl.uniform4fv(u.V, ph.view); gl.uniform4fv(u.B, ph.box);
var D = new Float32Array(12), D2 = new Float32Array(12);
signs.filter(function (s) { return s && s.m > 0; }).sort(function (a, b) { return b.m - a.m; }).slice(0, 3).forEach(function (s, i) {
var c = s.c, x = c[2] - c[0], y = c[3] - c[1], l = Math.hypot(x, y) || 1; D.set([spot(s).x, s.at.y, wide(s, s.m), s.at.w], i * 4); D2.set([x / l, y / l, c[1] % 97, 0], i * 4);
});
gl.uniform4fv(u.D, D); gl.uniform4fv(u.D2, D2);
return u;
}
function feed(seeds, places) {
[0, 1, 2].forEach(function (i) { gl.enableVertexAttribArray(i); });
gl.bindBuffer(gl.ARRAY_BUFFER, seeds); gl.vertexAttribPointer(0, 4, gl.UNSIGNED_SHORT, true, 12, 0); gl.vertexAttribPointer(1, 2, gl.UNSIGNED_SHORT, true, 12, 8);
gl.bindBuffer(gl.ARRAY_BUFFER, places); gl.vertexAttribPointer(2, 2, gl.UNSIGNED_SHORT, true, 0, 0);
}
function enough(places) { var s = new Uint16Array(2 * STREAM[1]).fill(32768); s.set(places); return s; }
function solid(x, y) {
var m = ph.mask, u = (x - ph.box[0]) / ph.box[2] * m.w - .5, v = (y - ph.box[1]) / ph.box[3] * m.h - .5, i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j;
function at(x, y) { return x < 0 || y < 0 || x >= m.w || y >= m.h ? 0 : m.a[(y * m.w + x) * 4 + 3] / 255; }
return (at(i, j) * (1 - p) + at(i + 1, j) * p) * (1 - q) + (at(i, j + 1) * (1 - p) + at(i + 1, j + 1) * p) * q;
}
function ha(x, y) { var a = x * .1031, b = y * .1031, c, k; a -= Math.floor(a); b -= Math.floor(b); k = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33); c = (a + b + 2 * k) * (a + k); return c - Math.floor(c); }
function cloudy(x, y) { var u = .8 * x - .6 * y, v = .6 * x + .8 * y, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j; f *= f * (3 - 2 * f); g *= g * (3 - 2 * g); return (ha(i, j) * (1 - f) + ha(i + 1, j) * f) * (1 - g) + (ha(i, j + 1) * (1 - f) + ha(i + 1, j + 1) * f) * g - .5; }
function spot(s) {
if (s.at) return s.at; var c = s.c, r = Math.sqrt(c[7] / Math.PI), x = c[0] - c[6] * r * .42, y = c[1], far = [], seed = c[1] % 97, w = r * 2;
if (ph.mask) for (var i = -r * 2.6; i <= r * 2.6; i += 2) for (var j = -r * 2.6; j <= r * 2.6; j += 2) if (solid(x + i, y + j) >= .5) far.push(Math.hypot(i, j * .82) / Math.max(.1, EDGE - cloudy((x + i) / (w * .36) + seed, (y + j) / (w * .36) + seed) * .7 - cloudy((x + i) / 3.7, (y + j) / 3.7) * .4));
return s.at = { x: x, y: y, far: far.sort(function (a, b) { return a - b; }), r: r, w: w };
}
function wide(s, m) { var f = spot(s).far, n = m * s.c[7] / 4, i = Math.floor(n); return m > 0 ? i + 1 < f.length ? f[i] + (f[i + 1] - f[i]) * (n - i) : s.at.r * Math.sqrt(m) / EDGE : 0; }
function grown(h) { return h < HOLD[0] ? HOLD[2] * h / HOLD[0] : HOLD[2] + (1 - HOLD[2]) * (1 - Math.pow(1 - Math.min(1, (h - HOLD[0]) / (HOLD[1] - HOLD[0])), HOLD[3])); }
function since(m) { return m < HOLD[2] ? HOLD[0] * m / HOLD[2] : HOLD[0] + (HOLD[1] - HOLD[0]) * (1 - Math.pow(1 - (m - HOLD[2]) / (1 - HOLD[2]), 1 / HOLD[3])); }
function alive(s) { return s && (s.g > 0 || s.m > 0); }
function resting() { return T() >= timing()[3] + MELT; }
function left() { return rel === 1 && relTo === 1 && !gathering; }
function draw(all) {
var t = T(), u, at = now(), busy = all || !resting() || pts.length || wave || rel > .001 || signs.some(alive), many = Math.round(ph.land * share);
gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
gl.activeTexture(gl.TEXTURE0);
if (busy) {
u = common(plate, t); gl.bindBuffer(gl.ARRAY_BUFFER, corners); gl.enableVertexAttribArray(0); gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2); gl.vertexAttribPointer(0, 2, gl.UNSIGNED_SHORT, true, 0, 0);
gl.bindTexture(gl.TEXTURE_2D, ph.tPlate); gl.uniform1i(u.T, 0); gl.uniform4fv(u.G, veil); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
if (left() && !all && !signs.some(alive) && !flights.some(function (f) { return f && at - f.t < f.d * 1.5; })) return busy;
u = common(grain, t); feed(ph.seeds, lights);
gl.bindTexture(gl.TEXTURE_2D, ph.tHim); gl.uniform1i(u.T, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, (from || ph).tHim); gl.uniform1i(u.T0, 1); gl.activeTexture(gl.TEXTURE0);
var src = from || ph, dx = src.dx || 0, dy = src.dy || 0, d = canvas.width / ph.view[2], area = ph.fill * ph.box[2] * ph.box[3], size = Math.min(ph.grain[1] / Math.sqrt(share), Math.max(ph.grain[0], Math.sqrt(area / many) * 2.1)), edges = new Float32Array(64), i, q;
for (i = 0; i < 16; i++) edges.set([ph.rows[2 * i], ph.rows[2 * i + 1], src.rows[2 * i] + dx, src.rows[2 * i + 1] + dx], i * 4);
gl.uniform4fv(u.R, edges); gl.uniform2f(u.Y0, src.top + dy, src.bottom - src.top);
gl.uniform4f(u.B0, src.box[0] + dx, src.box[1] + dy, src.box[2], src.box[3]); gl.uniform2fv(u.H, ph.size); gl.uniform2f(u.E, 3.5 / ph.box[2], 3.5 / ph.box[3]);
gl.uniform4fv(u.I, ph.light.concat(ph.glow));
if (busy) { gl.uniform4f(u.Q, 0, d, size, from && t < 90 ? 1 : 0); gl.drawArrays(gl.POINTS, 0, many); }
if (all || t > timing()[3] + .3 && rel < .5) { gl.uniform4f(u.Q, 1, d, Math.min(size, 2.2), all ? 0 : Math.max(0, rel * 2 - .2) / .8); gl.drawArrays(gl.POINTS, 0, Math.round(Math.min(many, 4200))); }
gl.uniform4f(u.Q, 3, d, 1, 0);
flights.forEach(function (f, i) {
var x = f ? stopped != null ? 9 : (at - f.t) / f.d : 9, e; if (x <= 0 || x >= 1.5) return;
gl.uniform4fv(u.A0, f.c.slice(0, 4)); e = Math.min(1, x); e = 1 - Math.pow(1 - e, 2.4) + Math.max(0, x - 1) * .7; if (f.back) e = 1 - e; gl.uniform4f(u.A1, f.c[4], f.c[5], f.back ? e + .22 * (1 - x) : e, .34); gl.drawArrays(gl.POINTS, 300 + i * 48, 48);
});
if (all || pts.length) {
var r = R || ph.reach[0], box = all ? [ph.box[0], ph.box[1], ph.box[0] + 1, ph.box[1] + 1] : [1e5, 1e5, -1e5, -1e5], x, y;
pts.forEach(function (q) { box = [Math.min(box[0], q.x - r), Math.min(box[1], q.y - r), Math.max(box[2], q.x + r), Math.max(box[3], q.y + r)]; });
feed(cloud.b, cloud.b); gl.uniform4f(u.Q, 2, d, size, 0); q = Math.round(Math.min(cloud.n, TILE * TILE * many / area * share));
for (x = Math.floor(Math.max(box[0], ph.box[0]) / TILE); x * TILE < Math.min(box[2], ph.box[0] + ph.box[2]); x++) for (y = Math.floor(Math.max(box[1], ph.top) / TILE); y * TILE < Math.min(box[3], ph.bottom); y++) { gl.uniform4f(u.A0, x * TILE, y * TILE, TILE, 0); gl.drawArrays(gl.POINTS, 0, q); }
}
signs.forEach(function (s) {
if (!s || s.g <= .001 && !all) return;
feed(cloud.b, s.b); gl.uniform4fv(u.A0, s.c.slice(0, 4)); gl.uniform4f(u.A1, s.c[4], s.c[5], s.size, s.g);
var l = Math.hypot(s.c[4] - s.c[0], s.c[5] - s.c[1]), w = wide(s, Math.max(s.m, HOLD[2])); gl.uniform4f(u.N, s.at.x, s.at.y, w, Math.min(.55, (w * 1.3 + 20) / l));
gl.uniform4f(u.Q, 5, d, s.run, 0); gl.drawArrays(gl.POINTS, 0, Math.round(Math.min(STREAM[1], Math.max(STREAM[0], l * 17)) * (.45 + .55 * Math.sqrt(s.m)) * Math.max(.5, share)));
gl.uniform4f(u.Q, 4, d, s.size > 28 ? 1.5 : 1.35, 0); gl.drawArrays(gl.POINTS, 0, SIGN);
});
return busy;
}
function frame(ms) {
raf = 0; if (dead || !on || !seen || !YK.motionOn() && !opt.fixed) return;
var gap = Math.max(0, ms - last), moving = Math.abs(relTo - rel) > .002 || !resting() || pts.length || wave || flights.some(function (f) { return f && now() - f.t < f.d * 1.6; }) || signs.some(alive) || Math.abs(veilTo - veil[3]) > .01;
if (!moving && gap < 31 && !opt.fixed) { raf = requestAnimationFrame(frame); return; }
last = ms; var step = Math.min(1, gap / 1000 * 11), sec = Math.min(gap, 50) / 1000;
if (gathering) { if (hold > 0) hold = gap < STEP ? hold - 1 : ms - begun < 700 ? 2 : 0; else clock += Math.min(gap, STEP) / 1000; if (ms - begun > 9000) clock = 99; }
rel += Math.max(-1.7 * sec, Math.min(1.7 * sec, (relTo - rel) * step)); if (Math.abs(relTo - rel) < .001) rel = relTo; if (left()) { pts = []; cur = wave = null; } veil[3] += (veilTo - veil[3]) * step * .8;
signs.forEach(function (s, i) {
if (!s) return; s.g = opt.fixed ? s.to : Math.min(1, Math.max(0, s.g + (s.to ? sec / 1.05 : -sec / .62))); s.run += sec * (s.to ? .46 : -1.15);
var real = Math.min(gap, 250) / 1000; if (opt.fixed) s.m = s.to && grown(opt.held() == null ? HOLD[1] : opt.held()); else if (s.to) s.m = grown(since(s.m) + real); else s.m = Math.max(0, s.m - real * (.5 + 1.4 * s.m));
if (!alive(s) && !s.to) { gl.deleteBuffer(s.b); signs[i] = null; }
});
speed *= Math.pow(.02, sec); if (ph.reach) R += (ph.reach[0] + (ph.reach[1] - ph.reach[0]) * Math.min(1, speed / 1100) - R) * Math.min(1, sec * 9);
if (wave && now() - wave.t > wave.d) wave = null;
if (gathering && !told && T() >= timing()[3]) { told = true; opt.here(); }
if (gathering && resting()) { gathering = false; from = null; }
if (gap > 100) { late += Math.min(gap, 400); if (++bad > 2 && late > 700 && !opt.fixed && !opt.keep) { fail(); return; } } else bad = late = 0;
if (draw() && moving && !opt.fixed && !opt.keep && gap < 400) {
slow += gap; if (++n >= 24) { if (slow / n > 24) { if (share > .3) share *= slow / n > 70 ? .45 : .72; else if (slow / n > 70) { fail(); return; } } slow = n = 0; }
}
if (!opt.fixed && !(left() && !moving)) raf = requestAnimationFrame(frame);
}
function kick() { if (!raf && !dead && on && seen) { last = performance.now(); raf = requestAnimationFrame(frame); } }
var io = new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; kick(); });
YK.onMotion(function () { kick(); }); document.addEventListener("visibilitychange", function () { kick(); });
function warm() {
if (warmed) return Promise.resolve(); warmed = true;
var best = 1e9, was = stopped, trial = [{ c: [0, 0, 1, 1, 2, 2, 1, 1200], at: { x: 0, y: 0, far: [], r: 20, w: 40 }, g: .5, m: .5, to: 1, size: 40, run: 0, b: cloud.b }];
function round(left) {
return new Promise(function (ok) { requestAnimationFrame(function () {
var t = performance.now(), keep = signs, sync = null, px = new Uint8Array(4); if (dead) return;
signs = trial; stopped = 1.1; draw(left > 2); if (two) sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); else gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
gl.clear(gl.COLOR_BUFFER_BIT); gl.flush(); signs = keep; stopped = was;
(function wait() {
if (dead) return; var ms = performance.now() - t;
if (sync && ms < 1500 && gl.clientWaitSync(sync, 0, 0) === gl.TIMEOUT_EXPIRED) { setTimeout(wait, 0); return; }
if (left < 3) best = Math.min(best, ms); ok(left);
})();
}); }).then(function (k) { return k > 1 ? round(k - 1) : null; });
}
return round(opt.fixed ? 1 : 3).then(function () { if (!opt.fixed && !opt.keep && best > 10) share = Math.max(.3, 10 / best); });
}
var api = {
load: function (plate, him) { return Promise.all([plate && texture(plate), texture(him)]); },
ready: function (p) {
return Promise.all([built, api.load(p.plate, p.him)]).then(function (r) {
p.tPlate = r[1][0].tex; p.tHim = r[1][1].tex; var t = r[1][1], key = p.him + p.land; p.mask = t.mask = t.mask || outline(t); if (r[1][0].im && r[1][0].im.close) { r[1][0].im.close(); r[1][0].im = null; }
return Promise.all([sow(key, p.land, t.mask), cloud || sow("cloud", 14000), job(function () { if (lit !== p.land || p.lights.length) shine(p); })]);
}).then(function (r) { p.seeds = r[0].b; cloud = r[1].b ? r[1] : cloud; if (warmed) return null; api.to(p); return warm(); });
},
to: function (p) {
if (dead) return api;
if (!p.seeds && ph) ["tPlate", "tHim", "seeds", "mask"].forEach(function (k) { p[k] = ph[k]; });
ph = p; ph.light = p.light || (p.glow ? [1, .84, .52] : [.2, .21, .23]); R = R || ph.reach[0];
var d = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / (p.view[2] * p.view[3]))), w = Math.round(p.view[2] * d), h = Math.round(p.view[3] * d), over = p.host.querySelector("[data-over]");
if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
["left", "top", "width", "height"].forEach(function (k, i) { canvas.style[k] = p.view[i] + "px"; });
if (canvas.parentNode !== p.host) { p.host.insertBefore(canvas, over ? over.nextSibling : null); io.disconnect(); io.observe(p.host); }
kick(); return api;
},
gather: function (o) {
from = o.from; quick = !!o.quick; stopped = o.at; on = gathering = true; told = false; clock = 0; hold = quick ? 0 : 2; begun = performance.now(); pts = []; cur = wave = null;
draw(); if (raf) cancelAnimationFrame(raf); raf = 0; kick(); return api;
},
here: function () { on = true; gathering = false; stopped = null; from = null; told = true; opt.here(); draw(); kick(); },
release: function (r) { relTo = Math.min(1, Math.max(0, r)); if (opt.fixed) rel = relTo; kick(); },
point: function (x, y) {
var at = now();
if (x == null) { if (cur) { cur.t = at; cur = null; } return; }
if (T() < timing()[3] + .3 || relTo > .92) return;
if (cur) speed = Math.max(speed, Math.min(1600, Math.hypot(x - cur.x, y - cur.y) / Math.max(.004, at - cur.at)) * .7);
if (cur && Math.hypot(x - cur.dx, y - cur.dy) > R * .42) { pts.splice(-1, 0, { x: cur.x, y: cur.y, born: cur.born, t: at }); cur.dx = x; cur.dy = y; if (pts.length > SLOTS) pts.shift(); }
if (!cur) { cur = { born: at, dx: x, dy: y }; pts.push(cur); }
cur.x = x; cur.y = y; cur.at = at; kick();
},
wave: function (x, y) {
if (T() < timing()[3] + .3 || relTo > .5) return;
var b = ph.box, r = Math.hypot(Math.max(x - b[0], b[0] + b[2] - x), Math.max(y - ph.top, ph.bottom - y)) + ph.wave * 1.6;
wave = { x: x, y: y, t: now(), r: r, d: Math.min(1.25, .5 + r / 900) }; kick(); return true;
},
fly: function (i, c, delay, back) { flights[i] = c && { c: c, t: now() + (delay || 0), d: .72, back: !!back }; kick(); },
sign: function (i, c, size, places) {
signs.forEach(function (s, k) { if (s) s.to = k === i ? 1 : 0; });
if (i == null || dead) { kick(); return; }
var s = signs[i] || (signs[i] = { g: 0, m: 0, to: 1, run: 0, b: buffer(enough(places)) }); s.c = c; s.size = size; s.at = null; kick();
},
edge: function (y, side) {
if (dead || !ph || !ph.mask) return;
for (var x = side < 0 ? ph.box[0] : ph.box[0] + ph.box[2], n = Math.ceil(ph.box[2]); n--; x -= side) if (solid(x, y) >= .5) return x;
},
veil: function (rgb, k) { veil = rgb.concat(opt.fixed ? k : veil[3]); veilTo = k; kick(); },
still: function () { if (dead || !ph) return; on = gathering = false; stopped = null; from = null; pts = []; cur = wave = null; flights = []; signs = []; rel = relTo = 0; gl.clear(gl.COLOR_BUFFER_BIT); if (raf) cancelAnimationFrame(raf); raf = 0; },
destroy: function () { io.disconnect(); fail(); }
};
return api;
};
})();
});
YK.task(function () {
(function () {
"use strict";
var hero = document.querySelector(".hero"); if (!hero) return;
var photo = hero.querySelector(".hero-photo"), shots = [].slice.call(photo.querySelectorAll(".shot")), root = document.documentElement;
var narrow = window.matchMedia("(max-width: 900px)"), small = window.matchMedia("(max-width: 600px)"), bar = document.querySelector(".site-header");
var num = function (k) { return YK.params.has(k) ? parseFloat(YK.params.get(k)) : null; }, freeze = num("t"), loose = num("loose");
function shot() { return shots.filter(function (s) { return s.offsetWidth > 0; })[0]; }
function nums(s, name) { return (small.matches && s.dataset[name + "S"] || s.dataset[name] || "").split(" ").map(parseFloat); }
function inHero(r) { var h = hero.getBoundingClientRect(); return { x0: r.left - h.left, y0: r.top - h.top, x1: r.right - h.left, y1: r.bottom - h.top }; }
function rel(el) { return inHero(el.getBoundingClientRect()); }
function lie(s) {
var c = getComputedStyle(s), h = parseFloat(c.height), w = parseFloat(c.width);
return { x: photo.offsetLeft + s.offsetLeft, y: photo.offsetTop + s.offsetTop, w: w, h: h, fx: function (x) { return x * w; }, fy: function (y) { return y * h; } };
}
function place(s, q) { var f = lie(s); return { x0: f.x + f.fx(q[0]), y0: f.y + f.fy(q[1]), x1: f.x + f.fx(q[2]), y1: f.y + f.fy(q[3]) }; }
function loaded(im) {
return new Promise(function (ok, no) { if (im.complete && im.naturalWidth) ok(); else { im.addEventListener("load", ok, { once: true }); im.addEventListener("error", no, { once: true }); } })
.then(function () { return im.decode ? im.decode() : null; });
}
var E = null, off = false, spec = null, size = "", fig = null, asked = null, greet = false;
function able(s) { return !!(s && s.dataset.grains && YK.dust && !off && !root.classList.contains("no-dust") && !YK.reduce.matches && !root.classList.contains("motion-off")); }
function stands(soft) {
if (!soft) { hero.classList.add("him"); return; }
hero.classList.add("him-late"); setTimeout(function () { hero.classList.add("him"); }, 700);
}
function grains(s) { return small.matches ? s.dataset.grainsS : s.dataset.grains; }
function images(s) {
return Promise.all([".patch", ".base"].map(function (n) { var im = s.querySelector(n); im.loading = "eager"; return loaded(im); }));
}
function describe(s) {
var f = lie(s), q = nums(s, "box"), r = nums(s, "rows"), L = nums(s, "lights"), x0 = Math.max(0, Math.ceil(-s.offsetLeft)), y0 = Math.max(0, Math.ceil(-s.offsetTop)), view = [x0, y0, Math.floor(Math.min(f.w, photo.clientWidth - s.offsetLeft)) - x0, Math.floor(Math.min(f.h, photo.clientHeight - s.offsetTop)) - y0], lights = [], rows = [], i;
for (i = 0; i < L.length; i += 2) { var x = f.fx(L[i]), y = f.fy(L[i + 1]); if (x > 0 && x < f.w && y > view[1] + 10 && y < view[1] + view[3] * .92) lights.push(x / f.w, y / f.h); }
var top = f.fy(r[0]), full = f.fy(r[1]), bottom = Math.min(full, view[1] + view[3]), n = (r.length - 2) / 2;
for (i = 0; i < 16; i++) { var k = 2 + 2 * Math.min(n - 1, Math.floor((i + .5) / 16 * (bottom - top) / (full - top) * n)); rows.push(f.fx(r[k]), f.fx(r[k + 1])); }
return { host: s, size: [f.w, f.h], view: view, box: [f.fx(q[0]), f.fy(q[1]), f.fx(q[2]) - f.fx(q[0]), f.fy(q[3]) - f.fy(q[1])], top: top, bottom: bottom, rows: rows, x: f.x, y: f.y,
plate: s.querySelector(".patch").currentSrc, him: grains(s), lights: lights, fill: nums(s, "fill")[0], land: small.matches ? 36000 : narrow.matches ? 70000 : 120000, grain: [small.matches ? 1.2 : 1.6, 2.6], reach: narrow.matches ? [46, 50] : [44, 70], wave: narrow.matches ? 64 : 90, glow: /^n/.test(s.dataset.set) ? 1 : 0 };
}
function key() { var s = shot(); return s ? [s.dataset.set, s.offsetWidth, s.offsetHeight, photo.clientHeight].join() : ""; }
function engine() {
if (!E && !off) E = YK.dust({ fixed: freeze != null || loose != null, held: function () { return num("held"); }, keep: YK.params.get("grains") === "keep", fail: function () { E = null; off = true; stands(); say(null); }, here: function () { hero.dataset.him = "1"; other(2500); ahead(); } });
if (!E) { off = true; stands(true); }
return E;
}
function begin(from) {
var s = shot(), late = false;
if (!able(s)) { stands(); return; } asked = s;
if (document.hidden && freeze == null) { document.addEventListener("visibilitychange", function () { begin(); }, { once: true }); return; }
if (!engine()) return;
var id = freeze == null ? setTimeout(function () { late = true; stands(true); }, from ? 1500 : 6000) : 0, next;
E.load(null, grains(s)).catch(function () {});
images(s).then(function () { if (E && s === shot()) return E.ready(next = describe(s)).then(function () {
clearTimeout(id); if (!E || s !== shot()) return;
Object.assign(next, describe(s)); E.to(next); spec = next; size = key(); measure();
if (loose != null) { E.here(); E.release(loose); }
else if (late || window.scrollY > fig.top - bar.offsetHeight && freeze == null) { E.here(); greet = late; follow(); }
else { greet = !from && freeze == null && fig.bottom > window.scrollY + window.innerHeight; E.gather({ from: from && Object.assign({}, from, { dx: from.x - next.x, dy: from.y - next.y }), quick: !!from, at: freeze }); }
stands(); lead(); again();
}); }).catch(function () { clearTimeout(id); stands(true); });
}
function measure() {
var s = shot(); if (!s || !s.dataset.rows) return; var f = lie(s), r = nums(s, "rows"), y = hero.getBoundingClientRect().top + window.scrollY + f.y;
fig = { top: y + f.fy(r[0]), bottom: Math.min(y + f.fy(r[1]), y + f.h) };
var b = place(s, nums(s, "him")), at = hero.querySelector(".him-spot").style; at.left = b.x0 - photo.offsetLeft + "px"; at.top = b.y0 - photo.offsetTop + "px"; at.width = b.x1 - b.x0 + "px"; at.height = b.y1 - b.y0 + "px";
}
var calm = 0;
function follow() {
if (!E || !fig || loose != null) return;
var head = bar.offsetHeight, vh = window.innerHeight, a = Math.max(24, fig.top - head - vh * .14), b = Math.max(a + (fig.bottom - fig.top) * .75, fig.bottom - head - vh * .3);
var r = isOpen ? 0 : (window.scrollY - a) / (b - a); E.release(r);
clearTimeout(calm); if (r > 0 && r < 1) calm = setTimeout(function () { if (E) E.release(r > .3 ? 1 : 0); }, 140);
if (greet && spec && !isOpen && window.scrollY < a && fig.bottom < window.scrollY + vh) greet = !E.wave(spec.box[0] + spec.box[2] / 2, spec.bottom);
}
var near = false;
window.addEventListener("scroll", function () { follow(); if (!isOpen || !narrow.matches) return; if (!away()) near = true; else if (near) set(false); }, { passive: true });
function into(x, y) { var r = spec.host.getBoundingClientRect(), k = r.width / spec.size[0]; return [(x - r.left) / k, (y - r.top) / k]; }
function onHim(p, pad) {
var f = lie(spec.host), r = nums(spec.host, "rows"), n = (r.length - 2) / 2, i = Math.floor((p[1] - spec.top) / (f.fy(r[1]) - spec.top) * n); if (i < -1 || i > n || p[1] > spec.bottom + pad) return false;
i = Math.min(n - 1, Math.max(0, i)); return p[0] > f.fx(r[2 + 2 * i]) - pad && p[0] < f.fx(r[3 + 2 * i]) + pad;
}
function touch(x, y) { if (!E || !spec) return; var p = into(x, y); if (onHim(p, 40)) E.point(p[0], p[1]); else E.point(); }
function lift() { if (E) E.point(); }
hero.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") touch(e.clientX, e.clientY); }, { passive: true });
hero.addEventListener("pointerleave", lift);
["touchstart", "touchmove"].forEach(function (n) { hero.addEventListener(n, function (e) { touch(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true }); });
["touchend", "touchcancel"].forEach(function (n) { hero.addEventListener(n, lift, { passive: true }); });
var block = document.getElementById("agents"), items = [].slice.call(block.querySelectorAll("li")), meet = hero.querySelector(".meet"), btn = meet.querySelector("button"), cap = meet.querySelector(".meet-cap");
var isOpen = false, tour = 0, turn = -1, home = 0, curves = [], beams = [], mark = 0, FLY = .72, STEP = .07;
items.forEach(function (li) { var b = document.createElement("button"), t = li.querySelector("b"); b.type = "button"; b.className = "who"; li.insertBefore(b, t); b.appendChild(t); });
function say(li) {
cap.textContent = li ? li.querySelector("span").textContent : cap.dataset.rest;
items.forEach(function (x) { x.classList.toggle("on", x === li); x.firstElementChild.setAttribute("aria-pressed", x === li); });
block.classList.toggle("one", !!li); hero.classList.toggle("job-near", !!(li && li.near)); if (!li) clearTimeout(home);
var i = items.indexOf(li); if (E && li && beams[i]) E.sign(i, beams[i], mark, dots(li)); else if (E) E.sign();
}
function dots(li) {
if (li.dots) return li.dots;
var p = document.createElementNS("http://www.w3.org/2000/svg", "path"), n = 700, rnd = YK.rnd(items.indexOf(li) + 7), out = li.dots = new Uint16Array(2 * n); p.setAttribute("d", li.dataset.sign);
for (var i = 0, all = p.getTotalLength(); i < n; i++) { var q = p.getPointAtLength(all * ((i * .618034) % 1)); out[2 * i] = (q.x + (rnd() + rnd() - 1) * .4) / 24 * 65535; out[2 * i + 1] = (q.y + (rnd() + rnd() - 1) * .4) / 24 * 65535; }
return out;
}
function tourOf(k) { var h = items.length / 2; return k === 0 ? 0 : k <= h ? h + k - 1 : 2 * h - k; }
function seatOf(i) { var h = items.length / 2; return i < h ? h - 1 - i : i; }
function walk() {
clearTimeout(tour); turn = -1;
var next = function () { if (!YK.motionOn()) return; do turn = (turn + 1) % items.length; while (items[tourOf(turn)].hidden); say(items[tourOf(turn)]); };
next(); tour = setInterval(next, 2400);
}
function pick(li) { if (!isOpen || li.classList.contains("on") && cap.getAttribute("aria-live") === "polite") { clearTimeout(home); return; } clearTimeout(tour); clearTimeout(home); cap.setAttribute("aria-live", "polite"); say(li); }
function hits(a, b, m) { return a.x0 < b.x1 + m && a.x1 > b.x0 - m && a.y0 < b.y1 + m && a.y1 > b.y0 - m; }
function lines(el) { var g = document.createRange(); g.selectNodeContents(el); return [].map.call(g.getClientRects(), inHero); }
function body(s) {
var q = nums(s, "him"), b = place(s, q), f = lie(s), cx = f.x + f.fx(q[4]), h = b.y1 - b.y0, day = /^d/.test(s.dataset.set), head = h * (day ? .105 : .055), neck = b.y0 + h * (day ? .25 : .15);
return { all: b, cx: cx, head: { x0: cx - head, x1: cx + head, y0: b.y0, y1: neck }, trunk: { x0: b.x0, x1: b.x1, y0: neck, y1: b.y1 } };
}
function shown(s, z) { var h = body(s).head, f = lie(s), X = function (x) { return f.x + z.x + (x - f.x) * z.k; }, Y = function (y) { return f.y + z.y + (y - f.y) * z.k; }; return { head: { x0: X(h.x0), x1: X(h.x1), y0: Y(h.y0), y1: Y(h.y1) } }; }
function slices(s) { var f = lie(s), r = nums(s, "rows"), n = (r.length - 2) / 2, y = f.y + f.fy(r[0]), h = f.fy(r[1]) - f.fy(r[0]), out = []; for (var i = 0; i < n; i++) out.push({ x0: f.x + f.fx(r[2 + 2 * i]), x1: f.x + f.fx(r[3 + 2 * i]), y0: y + h * i / n, y1: y + h * (i + 1) / n }); return out; }
var TOWER = [[.678, .17, .708, .449], [.656, .448, .733, .673]];
function put(li, x, y, left) { li.classList.toggle("left", left); li.style.transform = "translate(" + Math.round(x) + "px," + Math.round(y) + "px)"; li.at = { x: x, y: y, left: left }; }
var OPEN = 144 * Math.PI / 180;
function oval(a, b, n) {
var first = OPEN / (2 * n - 1), way = [[first, 0]], out = [], i, k;
for (i = 1; i <= 90; i++) { var t = first + (OPEN - first) * i / 90, q = way[i - 1]; way.push([t, q[1] + Math.hypot(a * (Math.sin(t) - Math.sin(q[0])), b * (Math.cos(t) - Math.cos(q[0])))]); }
for (k = i = 0; k < n; k++) { while (i < 90 && way[i][1] < way[90][1] * k / (n - 1) - .01) i++; out.push([a * Math.sin(way[i][0]), -b * Math.cos(way[i][0]), way[i][0]]); }
return out;
}
function* wide(s, care) {
var B = body(s), W = hero.clientWidth, side = parseFloat(getComputedStyle(hero).paddingRight), sizes = items.map(function (li) { return { w: li.offsetWidth, h: li.offsetHeight }; });
var end = W - (W > 2600 ? 96 : side) + 10, spans = items.map(function (li) { var e = li.querySelector("span"); e.style.width = LINE + "px"; return e; }), tall = spans.map(function (e) { return e.scrollHeight; });
seat();
var low = rel(hero.querySelector(".hero-bottom")).y0 - 8, top = bar.offsetHeight + 40, door = rel(meet), M = 32;
var ghost = meet.insertBefore(cap.cloneNode(), cap); ghost.removeAttribute("aria-live"); ghost.style.cssText = "position:absolute;left:0;right:0;visibility:hidden";
door.y0 = rel(cap).y1 - Math.max.apply(0, items.map(function (li) { ghost.textContent = li.querySelector("span").textContent; return ghost.offsetHeight; })); meet.removeChild(ghost);
var words = lines(hero.querySelector("h1")).concat(lines(hero.querySelector(".hero-lead")), [].map.call(hero.querySelectorAll(".hero-live, .hero-actions a, .hero-bottom > *"), rel)).map(function (r) { r.x1 += 22; return r; });
var man = slices(s).map(function (r) { return { x0: r.x0 - 12, y0: r.y0, x1: r.x1 + 12, y1: r.y1 }; });
var fixed = [B.head, door].concat(man, words, s.dataset.set === "n" ? TOWER.map(function (q) { return place(s, q); }) : []);
var half = Math.ceil(items.length / 2), f = lie(s), A = arm(s, { jobs: 1 }), from = [true, false].map(function (left) { return items.slice(0, half).map(function (li, k) { var p = A.at(k, half, left); return { x: p.x + f.x, y: p.y + f.y }; }); });
var over = Math.max(top + 22, B.head.y0 - 42), foot = Math.min(low - 92, door.y0 - 28), best = null;
function type(b, left) { return { x0: b.x0 + (left ? 0 : 13), x1: b.x1 - (left ? 13 : 0), y0: b.y0 + 9, y1: b.y0 + 35 }; }
function sign(b, left) { return { x0: left ? b.x1 - 21 - M : b.x0 + 21, x1: left ? b.x1 - 21 : b.x0 + 21 + M, y0: b.y0 - 6 - M, y1: b.y0 - 6 }; }
function line(b, left, i) { return { x0: left ? b.x1 - 21 - LINE : b.x0 + 21, x1: left ? b.x1 - 21 : b.x0 + 21 + LINE, y0: b.y0 + UNDER, y1: b.y0 + UNDER + tall[i] }; }
for (var lift of [0, 26, 52, 78, 104, 130, 156]) { var crown = over - lift, high = (foot - crown) / (Math.cos(OPEN / (2 * half - 1)) - Math.cos(OPEN)); if (crown < top + 22) continue;
for (var wider of [1.45, 1.35, 1.25, 1.15, 1.05, .95, .86, .78, .7, .62]) { yield; (function (k) {
var ring = oval(k * high, high, half), taken = [], letters = [], signs = [], spots = [], sum = Math.abs(k - 1.1) * 30 + lift * .5;
for (var j = 0; j < half; j++) for (var r = 0; r < 2; r++) {
var i = j + r * half, w = sizes[i].w, h = sizes[i].h, t = ring[j], here = null, out = t[0] - w / 2 * Math.max(0, Math.cos(t[2]));
if (best && sum >= best.sum) return;
var solid = fixed.concat(taken), floor = crown + high * Math.cos(OPEN / (2 * half - 1)) + t[1] - h / 2;
for (var dy = -6; dy <= 14; dy++) {
var y = floor + dy * 8; if (y < top || y + h > low) continue;
var row = solid.filter(function (q) { return y < q.y1 + 4 && y + h > q.y0 - 4; });
var base = Math.abs(dy) * 1.3 + (!j && r && spots[0] ? Math.abs(y - spots[0].b.y0) : 0) + (j && spots[i - 1] && y < spots[i - 1].b.y0 + 10 ? 60 : 0), mid = y + h / 2;
if (here && here.cost <= base) continue;
for (var dx = -7; dx <= 22; dx++) {
var d = out + dx * 8 - 9, x = r ? B.cx + d : B.cx - d - w, cost = base + Math.abs(dx);
if (d < 8 || x + w > end || x < side || here && here.cost <= cost || row.some(function (q) { return x < q.x1 + 4 && x + w > q.x0 - 4; })) continue;
var b = { x0: x, y0: y, x1: x + w, y1: y + h };
var own = type(b, !r), mine = sign(b, !r); if (signs.some(function (q) { return hits(own, q, 3); }) || letters.some(function (q) { return hits(mine, q, 3); })) continue;
cost += 110 * Math.max(0, strain(from[r][j], { x: r ? x + 21 + M / 2 : b.x1 - 21 - M / 2, y: mid - 28 - M / 2 }, r ? x + 6 : b.x1 - 6, mid - 14, !r) - .16);
if (words.some(function (q) { return hits(mine, q, 1); })) cost += 200;
if (here && here.cost <= cost) continue;
var talk = line(b, !r, i); if (talk.x1 > end || talk.x0 < side || talk.y1 > low || fixed.some(function (q) { return hits(talk, q, 1); })) cost += care;
if (j && spots[i - 1] && hits(own, spots[i - 1].talk, AIR)) cost += care; if (here && here.cost <= cost) continue;
here = { cost: cost, b: b, talk: talk };
}
}
spots[i] = here; sum += here ? here.cost : 900; if (!here) continue;
taken.push(here.b); letters.push(type(here.b, !r)); signs.push(sign(here.b, !r)); if (r && spots[j]) sum += Math.abs(spots[j].b.y0 - here.b.y0) * .1;
}
if (!best || sum < best.sum) best = { sum: sum, spots: spots };
})(wider); } }
items.forEach(function (li, i) {
var q = best.spots[i]; li.hidden = !q; if (!q) return; put(li, q.b.x0, q.b.y0, i < half);
});
s.style.removeProperty("--open"); mark = M;
var busy = words.map(function (r) { return { x0: r.x0, y0: r.y0, x1: r.x1 - 12, y1: r.y1 }; }).concat(slices(s), [rel(btn)]);
return { jobs: function () { jobs(busy, side, end); }, k: 1, x: 0, y: 0 };
}
var UNDER = 56, BESIDE = 26, LINE = 240, AIR = 12;
function jobs(busy, side, end) {
var spans = items.map(function (li) { li.near = false; return li.querySelector("span"); });
var rows = items.map(function (li) { return li.hidden || !li.at ? null : { x0: li.at.x, x1: li.at.x + li.offsetWidth, y0: li.at.y + 9, y1: li.at.y + 35 }; });
[LINE, 224, 208, 192, 168].forEach(function (w) {
spans.forEach(function (e, i) { if (!items[i].near) e.style.width = w + "px"; });
var high = spans.map(function (e) { return e.scrollHeight; });
items.forEach(function (li, i) {
if (li.near || li.hidden || !li.at) return;
var own = li.at.left ? li.offsetWidth - 21 - w : 21, mid = (li.offsetWidth - w) / 2, to = li.at.left ? 1 : -1, y = li.at.y + UNDER, others = rows.filter(function (r, k) { return r && k !== i; });
[own, own - 12 * to, own - 24 * to, own + 12 * to, own + 24 * to, mid, li.at.left ? 21 : li.offsetWidth - 21 - w, null].some(function (dx) {
if (dx === null) { dx = own = li.at.left ? -w - BESIDE : li.offsetWidth + BESIDE; y = li.at.y + (li.offsetHeight - high[i]) / 2; }
var b = { x0: li.at.x + dx, y0: y, x1: li.at.x + dx + w, y1: y + high[i] };
if (b.x0 < side || b.x1 > end || busy.some(function (r) { return hits(b, r, 1); }) || others.some(function (r) { return hits(b, r, AIR); }) || li.trail.some(function (q) { return hits(b, q, 1); })) return false;
spans[i].style.top = y - li.at.y + "px"; spans[i].style.left = dx + "px"; spans[i].style.textAlign = dx === mid ? "center" : (Math.abs(dx - own) < 25) === li.at.left ? "right" : "left"; return li.near = true;
});
});
});
}
var FORMS = [[2.5, 3.4, 0], [2.5, 3.4, 14], [2.5, 3.4, 28], [4, 4.6, 0], [4, 4.6, 10], [4, 4.6, 20], [4, 4.6, 30], [4, 4.6, 40], [2.5, 3.4, 42], [2.5, 3.4, 56], [2.5, 3.4, 70], [4, 4.6, 54], [4, 4.6, 70]];
function* round(s, care) {
var f = lie(s), W = photo.clientWidth, H = photo.clientHeight, ox = s.offsetLeft, oy = s.offsetTop, r = nums(s, "rows"), n = (r.length - 2) / 2, half = Math.ceil(items.length / 2), high = 44, edge = W <= 600 ? 10 : 28, clear = 9, best = null;
var wds = items.map(function (li) { return li.offsetWidth; }), top = f.fy(r[0]), tall = f.fy(r[1]) - top, l = [], rr = [], i;
r.slice(2).forEach(function (v, i) { (i % 2 ? rr : l).push(f.fx(v)); });
var axis = (Math.min.apply(0, l) + Math.max.apply(0, rr)) / 2, hair = (l[0] + rr[0]) / 2, foot = H - (cap.offsetHeight + 22), from = [];
for (var k of [1, 1.06, 1.12, 1.18, 1.24, 1.3, 1.36, 1.42]) {
var tx = Math.min(0, Math.max(W - k * f.w, W / 2 - axis * k)) - ox, cx = (axis + hair) / 2 * k + tx + ox;
for (var up = 0; up <= 1.001; up += .125) {
var ty = Math.min(-oy, H - oy - k * f.h) * (1 - up) + -oy * up, hy = oy + ty + top * k;
if (hy < 30 || hy > H * .62) continue;
yield;
var A = arm(s, { x: tx, y: ty, k: k }); for (i = 0; i < 2 * half; i++) { var p = A.at(i % half, half, i < half); from[i] = { x: p.x * k + tx + ox, y: p.y * k + ty + oy }; }
var tight = Math.max(0, A.all * k * .085 - Math.min(Math.hypot(from[1].x - from[0].x, from[1].y - from[0].y), Math.hypot(from[half + 1].x - from[half].x, from[half + 1].y - from[half].y))) * 240;
[46, 50, 54, 58, 62].forEach(function (step) {
var M = Math.min(24, step - 26);
for (var y0 = M + 22; y0 + step * (half - 1) + high / 2 < foot; y0 += 9) {
var need = [];
for (i = 0; i < 2 * half; i++) {
var y = y0 + i % half * step; need[i] = 6;
for (var c = Math.max(0, Math.floor((y - 17 - hy) / tall / k * n)); c < n && hy + tall * k * c / n < y + 17; c++) need[i] = Math.max(need[i], i < half ? cx - l[c] * k - tx - ox : rr[c] * k + tx + ox - cx);
}
FORMS.forEach(function (form) {
var more = form[2] * Math.min(W <= 600 ? 1.8 : 3, Math.max(1, (W - 400) / 90));
var cost = tight + Math.max(0, M + 39 - y0) * care + Math.max(0, y0 + 24 - hy) * 12 + (k - 1) * 190 + Math.abs(axis * k + tx + ox - W / 2) * (W <= 600 ? 1.1 : .25) + (W <= 600 ? 0 : hy * .4) - step * 2 + Math.abs(y0 - (hy - 34)) * (form[0] === 2.5 ? .5 : .12), arc = [0, 0], j, side;
if (best && cost - more * .7 >= best.cost) return;
for (side = 0; side < 2; side++) for (j = 1; j < half; j++) arc[side] = Math.max(arc[side], (need[side * half + j] + clear) / Math.sqrt(1 - Math.pow((j - form[0]) / form[1], 2)));
cost += Math.abs(arc[0] - arc[1]) * .4 + (arc[0] + arc[1]) * .25 - more * (form[0] === 2.5 && W <= 600 ? 0 : .7); arc[0] += more; arc[1] += more;
var spots = [], apart = function (side, j) { return arc[side] * Math.sqrt(1 - Math.pow((j - form[0]) / form[1], 2)); }, crown = [0, half].map(function (q, side) { return Math.max(apart(side, 0), need[q] + clear); }), least = Infinity, wing = 0;
for (var out = 0; out <= 48; out += 4) {
var sum = out + [0, half].reduce(function (sum, q, side) {
var d = crown[side] + out; if (out && d + wds[q] > (side ? W - edge - cx : cx - edge)) return Infinity;
return sum + 600 * Math.max(0, strain(from[q], { x: side ? cx + d + 12 : cx - d - 12, y: y0 - 15 - M / 2 }, side ? cx + d - 6 : cx - d + 6, y0 - 10, !side) - .2);
}, 0);
if (sum < least) { least = sum; wing = out; }
}
crown = crown.map(function (d) { return d + wing; }); cost += least * .1;
for (var q = 0; q < items.length; q++) {
if (best && cost >= best.cost) return;
side = q >= half ? 1 : 0; j = q % half; var d = j ? apart(side, j) : crown[side], bent = -9, held = -9;
var x = side ? cx + d : cx - d - wds[q], over = side ? x + wds[q] - (W - edge) : edge - x;
if (over > 0) cost += 60 + over * 200;
var e = { x: side ? x + 12 : x + wds[q] - 12, y: y0 + j * step - 15 - M / 2 };
for (var m = j; m < half; m++) {
var d2 = m === j ? d - 6 : apart(side, m) - 10;
var by = strain(from[q], e, side ? cx + d2 : cx - d2, y0 + m * step - 10, !side); bent = Math.max(bent, by); cost += 200 * Math.max(0, by - .12);
}
for (m = 0; m < j; m++) held = Math.max(held, strain(from[q], e, from[q - j + m].x, from[q - j + m].y, !!side));
cost += 600 * Math.max(0, bent + held + .04);
spots.push({ x: x, y: y0 + j * step - high / 2, left: !side });
}
if (!best || cost < best.cost) best = { cost: cost, k: k, x: tx, y: ty, step: step, spots: spots };
});
}
});
}
}
mark = Math.min(24, best.step - 26);
items.forEach(function (li, q) { li.hidden = li.near = false; put(li, best.spots[q].x + photo.offsetLeft, best.spots[q].y + photo.offsetTop, best.spots[q].left); });
s.style.setProperty("--open", "translate(" + best.x.toFixed(1) + "px," + best.y.toFixed(1) + "px) scale(" + best.k + ")");
return best;
}
function arm(s, z) {
var f = lie(s), r = nums(s, "rows"), n = (r.length - 2) / 2, top = f.fy(r[0]), row = (f.fy(r[1]) - top) / n, w = [], a = 0, ways = [];
for (var i = 0; i < n; i++) w.push(r[3 + 2 * i] - r[2 + 2 * i]);
var most = Math.max.apply(0, w), b = w.indexOf(most); while (w[a] < .68 * most) a++; while (b + 1 < n && w[b + 1] >= .92 * most) b++;
var y0 = top + row * (a + .5), hand = top + row * (b + .5), low = (photo.clientHeight - s.offsetTop - z.y - 92) / z.k, y1 = z.jobs ? hand : Math.min(hand, low), neck = body(s).head.y1 - f.y + row * .3, all = Math.min(top + row * n, low + 60 / z.k) - top;
function x(y, left) { var q = Math.min(n - 1.001, Math.max(0, (y - top) / row - .5)), i = Math.floor(q), c = left ? 2 : 3; return f.fx(r[c + 2 * i] + (r[c + 2 * i + 2] - r[c + 2 * i]) * (q - i)); }
var part = 0; for (i = Math.round((neck - top) / row); i < n && top + row * i < y1 + all * .05; i++) part += row * f.fx(Math.min(w[i], most / 4));
return { part: part * (/^n/.test(s.dataset.set) ? small.matches ? .069 : .085 : small.matches ? .078 : .071), all: all, at: function (k, m, left) {
var way = ways[left ? 0 : 1];
if (!way) {
way = ways[left ? 0 : 1] = []; var step = row / 6, len = 0, px = x(y1, left);
for (var y = y1; way.length < 2 || y >= neck && (y >= y0 || len < all * .36); y -= step) { var qx = x(y, left); if (y < y1) len += Math.hypot(qx - px, step); way.push([y, len]); px = qx; }
}
var end = way[way.length - 1][1], to = end * (1 - (m > 1 ? k / (m - 1) : .5)), j = 1; while (j < way.length - 1 && way[j][1] < to) j++;
var p = way[j - 1], q = way[j], v = p[0] + (q[0] - p[0]) * Math.min(1, Math.max(0, (to - p[1]) / (q[1] - p[1]))); return { x: x(v, left), y: v };
} };
}
function signAt(li, at, d, desk) { return { x: at.left ? at.x + li.offsetWidth - d : at.x + d, y: at.y + li.offsetHeight / 2 - (desk ? 28 : 15) - mark / 2 }; }
function strain(p, e, inner, low, left) {
var dx = e.x - p.x, dy = e.y - p.y, L = dx * dx + dy * dy, t = Math.min(.95, ((inner - p.x) * dx + (low - p.y) * dy) / L), off = ((inner - p.x) * (left ? -dy : dy) + (low - p.y) * (left ? dx : -dx)) / L;
return t <= .1 ? -9 : off / (4 * t * (1 - t));
}
function cross(a, b) {
function side(p, q, r) { return (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x); }
for (var i = 1; i < a.length; i++) for (var j = 1; j < b.length; j++) if (side(a[i - 1], a[i], b[j - 1]) * side(a[i - 1], a[i], b[j]) < 0 && side(b[j - 1], b[j], a[i - 1]) * side(b[j - 1], b[j], a[i]) < 0) return true;
return false;
}
var known = "", gone = [], cutout = "";
function state(s) {
var at = ["h1", ".hero-lead", ".hero-actions", ".hero-bottom", ".meet"].map(function (q) { var r = rel(hero.querySelector(q)); return [r.x0, r.y0, r.x1, r.y1].map(Math.round); });
return [key(), s.offsetLeft, s.offsetTop, hero.clientWidth, cap.offsetHeight, btn.textContent, !!(E && spec && spec.host === s)].concat(items.map(function (li) { return li.offsetWidth; }), at).join();
}
var ahead = YK.debounce(function () {
if (isOpen || document.hidden || E && !hero.dataset.him) return;
delete hero.dataset.names; var g = hunt = search(), idle = window.requestIdleCallback || function (fn) { setTimeout(fn, 0); };
idle(function step(dl) { if (hunt !== g) return; var t = performance.now(); do { if (g.next().done) { hunt = null; hero.dataset.names = "1"; return; } } while (performance.now() - t < 5 || dl && !dl.didTimeout && dl.timeRemaining() > 3); idle(step, { timeout: 200 }); }, { timeout: 200 });
}, 1500);
var hunt = null;
function ring() { var g = hunt; hunt = null; if (g) while (!g.next().done); g = search(); while (!g.next().done); hero.dataset.names = "1"; }
function* search(again) {
var s = shot(), care = again || 0; if (!s || !s.dataset.rows) return;
items.forEach(function (li) { li.hidden = false; });
var now = state(s); if (now === known) { items.forEach(function (li, i) { li.hidden = gone[i]; }); hole(s); return; }
var z = yield* narrow.matches ? round(s, [30, 14, 4][care]) : wide(s, [16, 5, 0][care]), f = lie(s), r = nums(s, "rows"), n = (r.length - 2) / 2, top = f.fy(r[0]), tall = f.fy(r[1]) - top;
var fx = function (x) { return (x - f.x - z.x) / z.k; }, fy = function (y) { return (y - f.y - z.y) / z.k; };
curves = items.map(function (li, i) {
if (li.hidden || !li.at) return null;
var x = fx(li.at.x + (li.at.left ? li.offsetWidth - 11.5 : 11.5)), y = fy(li.at.y + li.offsetHeight / 2), v = Math.min(.8, Math.max(.2, (y - top) / tall + .1)), j = Math.min(n - 1, Math.floor(v * n)), a = f.fx(r[2 + 2 * j]), b = f.fx(r[3 + 2 * j]);
var px = li.at.left ? a + (b - a) * .3 : b - (b - a) * .3, py = top + tall * v, d = Math.hypot(x - px, y - py);
return [px, py, px + (x - px) * .45, Math.min(py, y) - d * (.16 + .05 * (i % 3)), x, y];
});
var A = arm(s, z), B = shown(s, z), stand = [], keep = function (x0, y0, x1, y1, cost) { stand.push({ x0: x0, y0: y0, x1: x1, y1: y1, cost: cost }); }, H = B.head, w = (H.x1 - H.x0) * .16;
items.forEach(function (o) { if (o.hidden || !o.at) return; var a = o.at.x, b = a + o.offsetWidth, l = o.at.left; o.word = { x0: a + (l ? 3 : 19), y0: o.at.y + 10, x1: b - (l ? 19 : 3), y1: o.at.y + 34 }; keep(a + (l ? 10 : 5), o.at.y + 14, b - (l ? 5 : 10), o.at.y + 30, .5); keep(o.word.x0, o.word.y0, o.word.x1, o.word.y1, 6); });
keep(H.x0 - 6, H.y0 - 6, H.x1 + 6, H.y1, .7); keep(H.x0 + w, H.y0, H.x1 - w, H.y1, 9);
function* ways(d) {
beams = []; var worst = 0;
for (var left of [true, false]) {
var mine = items.filter(function (li) { return !li.hidden && li.at && li.at.left === left; }).sort(function (p, q) { return p.at.y - q.at.y; }), all = [];
for (var k = 0; k < mine.length; k++) { yield; all.push(paths(mine[k], k, mine.length, left, d)); }
for (k = 1; k < all.length; k++) {
yield; var above = all[k - 1].sort(function (a, b) { return a.sum - b.sum; });
all[k].forEach(function (q) {
for (var i = 0, least = Infinity; i < above.length && above[i].sum < least; i++) { var o = above[i], over = cross(o.trail, q.trail) ? 6 : 0; if (o.sum + over < least) { least = o.sum + over; q.up = o; q.over = over; } }
q.sum = q.cost + least;
});
}
var q = all.length && all[all.length - 1].reduce(function (a, b) { return b.sum < a.sum ? b : a; });
for (k = mine.length - 1; k >= 0; k--, q = q.up) { mine[k].trail = q.trail.slice(1).map(function (v) { return { x0: v.x - 10, x1: v.x + 10, y0: v.y - 8, y1: v.y + 8 }; }); beams[items.indexOf(mine[k])] = mine[k].way = q.way; worst = Math.max(worst, q.cost + (q.over || 0)); }
}
return worst;
}
function paths(li, k, m, left, d) {
var p = A.at(k, m, left), e = signAt(li, li.at, d, z.jobs), x = fx(e.x), y = fy(e.y), real = E && E.edge(p.y, left ? -1 : 1), out = []; if (real != null) p.x = real;
var dx = x - p.x, dy = y - p.y, nx = left ? -dy : dy, ny = left ? dx : -dx;
for (var b = -5, fine = z.jobs ? .5 : .25; b <= 8; b += fine) for (var a = .35; a < .96; a += .12) {
var off = b * .06, cost = Math.abs(b - 3.4) * .07 + Math.abs(a - .5) * .3, v = [p.x, p.y, p.x + dx * a + nx * off, p.y + dy * a + ny * off, x, y, left ? -1 : 1, A.part * (k === m - 1 ? 1.1 : 1)], hit = [], trail = [];
for (var i = 0; i <= 25; i++) {
var t = i / 25, u = 1 - t, X = f.x + z.x + z.k * (u * u * v[0] + 2 * t * u * v[2] + t * t * x), Y = f.y + z.y + z.k * (u * u * v[1] + 2 * t * u * v[3] + t * t * y); trail.push({ x: X, y: Y });
for (var n = 0; n < stand.length; n++) { var q = stand[n]; if (!hit[n] && X > q.x0 && X < q.x1 && Y > q.y0 && Y < q.y1) { hit[n] = 1; cost += q.cost; } }
}
trail.unshift({ x: trail[0].x + (left ? 80 : -80), y: trail[0].y + 20 }); out.push({ cost: cost, sum: cost, way: v, trail: trail });
}
return out;
}
var at = [21 + mark / 2, 21, 12], got = [];
do got.push(yield* ways(at[got.length])); while (got[got.length - 1] > 2 && !z.jobs && got.length < 3);
if (got.length === 3 && Math.min(got[0], got[1]) <= got[2]) yield* ways(at[got[0] <= got[1] ? 0 : 1]);
if (care < 2 && (Math.min.apply(0, got) > 2 || z.jobs && (items.some(function (li) { return li.hidden; }) || Math.abs(items[0].at.y - items[items.length / 2].at.y) > 16))) { yield* search(care + 1); return; }
curves.forEach(function (c, i) { if (c && beams[i]) { c[0] = beams[i][0]; c[1] = beams[i][1]; } });
if (z.jobs) z.jobs();
mark /= z.k; known = now; gone = items.map(function (li) { return li.hidden; });
hole(s);
}
function hole(s) { if (cutout === known || !s.dataset.grains || !isOpen && !E) return; cutout = known; shade(s, nums(s, "box"), lie(s)); }
function shade(s, q, f) {
var el = s.querySelector(".veil"), v = el.style, x0 = f.fx(q[0]), y0 = f.fy(q[1]), h = f.fy(q[3]) - y0;
v.setProperty("--him", "url(" + grains(s) + ")"); v.setProperty("--him-at", (x0 - el.offsetLeft).toFixed(1) + "px " + y0.toFixed(1) + "px"); v.setProperty("--him-size", (f.fx(q[2]) - x0).toFixed(1) + "px " + h.toFixed(1) + "px");
}
function lead() { if (E) curves.forEach(function (c, i) { E.fly(i, isOpen ? c : null, -99); }); }
function veil() {
if (!E) return; var c = getComputedStyle(root).getPropertyValue("--bg").trim(), v = parseInt(c.slice(1), 16), k = isOpen ? parseFloat(getComputedStyle(hero).getPropertyValue("--back")) : 0;
E.veil([(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255], k);
}
function away() { var r = photo.getBoundingClientRect(), h = bar.offsetHeight; return r.top < h - r.height * .3 || r.top > window.innerHeight - r.height * .45; }
function set(on) {
if (on === isOpen) return; isOpen = on; clearTimeout(tour); cap.setAttribute("aria-live", "off"); say(null);
var play = !!E && YK.motionOn() && freeze == null;
if (on) { near = !away(); ring(); follow(); }
items.forEach(function (li, i) { li.style.setProperty("--d", (on && play ? .12 + seatOf(i) * STEP + FLY * .72 : 0) + "s"); });
if (play) { lift(); curves.forEach(function (c, i) { if (c) E.fly(i, c, on ? .12 + seatOf(i) * STEP : seatOf(i) * .025, !on); }); }
hero.classList.toggle("is-open", on); veil();
btn.setAttribute("aria-expanded", on); btn.textContent = btn.getAttribute(on ? "data-close" : "data-open");
if (on && YK.motionOn()) tour = setTimeout(walk, 1000 * (play ? .5 + items.length * STEP + FLY : .8));
if (!on) follow();
}
btn.addEventListener("click", function () {
set(!isOpen); if (!isOpen || !narrow.matches) return;
var r = photo.getBoundingClientRect(), h = bar.offsetHeight, over = meet.getBoundingClientRect().bottom + 12 - r.top - (window.innerHeight - h), to = r.top - h + Math.max(0, over);
window.scrollBy({ top: to, behavior: YK.reduce.matches ? "auto" : "smooth" });
});
["pointerenter", "focus"].forEach(function (n) { btn.addEventListener(n, function () { if (!isOpen) ring(); }); });
document.addEventListener("keydown", function (e) { if (e.key !== "Escape" || !isOpen) return; var inside = block.contains(document.activeElement); set(false); if (inside) btn.focus({ preventScroll: true }); });
document.addEventListener("click", function (e) {
if (E && spec && hero.contains(e.target) && !e.target.closest("a, button")) { var p = into(e.clientX, e.clientY); if (onHim(p, 4)) E.wave(p[0], p[1]); }
if (isOpen && !e.target.closest(".meet, .agents li, .site-header, .pv")) set(false);
});
items.forEach(function (li) {
li.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") pick(li); });
li.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse" && isOpen) { clearTimeout(home); home = setTimeout(function () { if (isOpen) say(null); }, 220); } });
li.firstElementChild.addEventListener("click", function () { pick(li); });
li.firstElementChild.addEventListener("focus", function () { if (this.matches(":focus-visible")) pick(li); });
});
var local = hero.querySelector(".local");
function lastSunday(y, m) { var e = new Date(Date.UTC(y, m + 1, 0, 1)); return e.setUTCDate(e.getUTCDate() - e.getUTCDay()); }
function tick() {
var n = Date.now(), y = new Date(n).getUTCFullYear(), summer = n >= lastSunday(y, 2) && n < lastSunday(y, 9);
local.textContent = local.dataset.text.replace("{t}", new Date(n + (summer ? 2 : 1) * 36e5).toISOString().slice(11, 16));
}
tick(); setInterval(tick, 20000);
var once = false;
function fetchOther() {
if (once) return; once = true;
shots.forEach(function (s) {
if (!/^(n|d)$/.test(s.dataset.set) || s === shot()) return;
if (!able(s) || !E) { s.querySelector(".base").loading = "eager"; return; }
images(s).then(function () { if (E) return E.load(s.querySelector(".patch").currentSrc, grains(s)); }).catch(function () { once = false; });
});
}
function other(ms) { if (!(navigator.connection && navigator.connection.saveData)) setTimeout(fetchOther, ms); }
document.querySelectorAll(".theme").forEach(function (b) { ["pointerenter", "focus", "pointerdown"].forEach(function (n) { b.addEventListener(n, fetchOther, { once: true }); }); });
function afterPage() { other(6000); ahead(); }
if (document.readyState === "complete") afterPage(); else window.addEventListener("load", afterPage);
function again() { if (isOpen) { ring(); lead(); veil(); var li = items.filter(function (x) { return x.classList.contains("on"); })[0]; if (li) say(li); } else { hunt = null; seat(); ahead(); } }
function seat() {
var s = shot(); if (!s || !s.dataset.him || narrow.matches) return; var end = hero.clientWidth - parseFloat(getComputedStyle(hero).paddingRight), foot = rel(meet).y1;
var x = Math.min(end - 170, slices(s).reduce(function (x, r) { return r.y1 > foot - 130 && r.y0 < foot ? Math.max(x, r.x1) : x; }, 0) + 28); meet.style.setProperty("--meet-x", Math.round(x) + "px"); meet.style.setProperty("--meet-w", Math.floor(end - x) + "px");
}
function changed() {
measure(); if (key() === size) { again(); return; }
var s = shot();
if (!spec) { if (E && s !== asked) begin(); }
else if (E && able(s) && s === spec.host) { spec = describe(s); E.to(spec); size = key(); E.here(); follow(); } else if (E && s !== spec.host) { E.still(); size = ""; begin(); }
again();
}
window.addEventListener("themechange", function () {
var old = E && spec && window.scrollY < fig.top && !isOpen ? spec : null; if (E && able(shot())) hero.classList.remove("him", "him-late");
size = ""; if (able(shot())) begin(old || undefined); else stands(); measure(); again();
});
window.addEventListener("resize", YK.debounce(changed, 150));
YK.onMotion(function (on) {
if (document.hidden) return;
if (!on) { stands(); if (E) E.still(); clearTimeout(tour); } else if (E && spec) { E.here(); follow(); lead(); } else if (able(shot()) && !off) begin();
});
var intro = root.classList.contains("intro"), pace = root.classList.contains("intro-again") ? .5 : 1;
function open() {
if (!intro) return; var s = shot(), went = false;
function go() { if (went) return; went = true; hero.classList.add("go"); setTimeout(function () { root.classList.remove("intro", "intro-again"); if (isOpen) again(); }, 1300 * pace); }
if (s) loaded(s.querySelector(".base")).then(go, go); setTimeout(go, 900);
}
requestAnimationFrame(function () { setTimeout(function () {
open(); seat(); measure(); var s = shot(); if (able(s)) images(s).catch(function () {});
requestAnimationFrame(function () { setTimeout(begin, intro ? 420 * pace : 0); });
if (YK.params.has("agents")) (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () { set(true); });
}, 0); });
})();
});
YK.task(function () {
(function () {
"use strict";
var p = document.querySelector(".hero-live"); if (!p || !window.fetch) return;
var EASE = "cubic-bezier(.23,1,.32,1)", MIN = 6e4, FRESH = 20 * MIN, NIGHT = 30 * MIN, root = document.documentElement, say = p.dataset;
var data = null, was = null, now = [], open = !root.classList.contains("intro"), asked = 0, pause = MIN;
function whole(v) { return typeof v === "number" && v >= 0 && v < 1e6 && v % 1 === 0 ? v : -1; }
function time(v) { return typeof v === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/.test(v) ? Date.parse(v) : NaN; }
function byHour(a) { return Array.isArray(a) && a.length === 24 && a.every(function (n) { return whole(n) >= 0; }) ? a : null; }
function clean(o) {
var d = !!o && { hours: byHour(o.hours), before: byHour(o.hours_yesterday), day: /^\d{4}-\d\d-\d\d$/.test(o.day) ? String(o.day) : "", runs: whole(o.runs), yesterday: whole(o.yesterday), last: time(o.last), at: time(o.at) };
return d && d.day && d.runs >= 0 && d.at ? d : null;
}
var prague = null;
function dayOf(t) {
prague = prague || new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Prague", year: "numeric", month: "2-digit", day: "2-digit" });
return prague.format(t).split("/").reverse().join("-");
}
function before(day) { return new Date(Date.parse(day + "T12:00:00Z") - 864e5).toISOString().slice(0, 10); }
function ago(ms) { var m = Math.floor(Math.max(0, ms) / MIN); return m < 1 ? say.just : m < 60 ? say.min.replace("{t}", m) : say.hour.replace("{t}", Math.floor(m / 60)); }
function truth() {
if (!data) return null;
var t = Date.now(), today = dayOf(t);
if (data.day === today && data.runs) {
return Math.abs(t - data.at) < FRESH && data.last ? { key: "now", n: data.runs, ago: ago(t - data.last) } : { key: "today", n: data.runs };
}
var n = data.day === today ? data.yesterday : data.day === before(today) && t - data.at < NIGHT ? data.runs : 0;
return n > 0 ? { key: "yesterday", n: n } : null;
}
function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
function figure(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, YK.lang === "cs" ? "\u00a0" : ","); }
function rest() { now.splice(0).forEach(function (a) { a.finish(); }); }
function digits(n, from, delay) {
var box = el("span"), a = figure(n), b = from === null ? a : figure(from);
while (b.length < a.length) b = " " + b;
a.split("").forEach(function (c, i) {
if (c === b[i]) { box.appendChild(document.createTextNode(c)); return; }
var d = el("span", "lv-d"), up = el("b", "", c), old = el("i", "", b[i]), o = { duration: 420, delay: delay, easing: EASE, fill: "both" };
d.appendChild(up); d.appendChild(old); box.appendChild(d);
now.push(old.animate([{ transform: "none" }, { transform: "translateY(-100%)" }], o));
var run = up.animate([{ transform: "translateY(100%)" }, { transform: "none" }], o); now.push(run);
run.onfinish = function () { d.textContent = c; };
});
return box;
}
function words(s) { return say[s.key].replace("{runs}", s.n === 1 ? say.one : say.runs).split("|").map(function (x) { return x.trim().replace("{ago}", s.ago || ""); }); }
function draw(s, from, delay) {
rest(); p.textContent = ""; was = s; if (!s) return;
var parts = words(s), seen = el("span", "lv");
p.appendChild(el("span", "vh", parts.join(" ").replace("{n}", figure(s.n)))); seen.setAttribute("aria-hidden", "true");
parts.forEach(function (x, i) {
var part = el("span", "lv-p"), cut = x.split("{n}"); if (i) seen.appendChild(document.createTextNode(" "));
part.appendChild(document.createTextNode(cut[0])); if (cut.length > 1) { part.appendChild(digits(s.n, from, delay)); part.appendChild(document.createTextNode(cut[1])); }
seen.appendChild(part);
});
p.appendChild(seen);
}
function show() {
if (!open) return;
var s = truth(), moves = YK.motionOn() && !!p.animate;
if (JSON.stringify(s) === JSON.stringify(was)) return;
if (!s || !was) {
var counts = s && s.key !== "yesterday"; draw(s, moves && counts ? s.n - 1 : null, 620);
if (s && moves) { now.push(p.animate([{ transform: "translateY(14px)" }, {}], { duration: 520, easing: EASE })); now.push(p.animate([{ opacity: 0 }, {}], { duration: 240, easing: "linear" })); }
return;
}
if (s.n === was.n && s.key === was.key) {
var last = p.querySelector(".lv-p:last-child"), all = p.querySelector(".vh"); last.textContent = last.textContent.replace(was.ago, s.ago); all.textContent = all.textContent.replace(was.ago, s.ago); was = s; return;
}
draw(s, moves && s.n > was.n && s.key !== "yesterday" && was.key !== "yesterday" ? was.n : null, 0);
}
var fig = document.querySelector(".day"), sky = fig && fig.querySelector("canvas"), today = null, past = null, landed = null, falls = {}, frame = 0, seen = false, box = null, form = null, over = -1, old = false;
var NONE = new Array(24).fill(0);
function hourNow() { return +new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Prague", hour: "2-digit", hourCycle: "h23" }).format(Date.now()); }
function sum(a, from, n) { return a.slice(from, from + n).reduce(function (s, v) { return s + v; }, 0); }
function shape() {
var w = sky.clientWidth, per = w / 24 < 24 ? 2 : 1, col = w * per / 24, small = w < 600, use = col * (small ? .76 : .68), high = sky.clientHeight - 10, most = 1;
for (var k = 0; k < 24; k += per) most = Math.max(most, sum(today, k, per), sum(past, k, per));
var across = Math.max(2, Math.min(3, Math.floor(use / (small ? 6 : 11)))), pitch = 0;
for (var n = across; n < 24; n++) { var fit = Math.min(13, use / n, high / Math.ceil(most / n)); if (fit > pitch * 1.05) { pitch = fit; across = n; } }
if (!form || form.w !== w) box = null;
form = { w: w, per: per, col: col, across: across, pitch: pitch }; fig.querySelector(".day-two").hidden = per < 2;
}
function paint(time) {
frame = 0; if (!today || !sky.clientWidth) return;
shape(); if (!box) box = YK.canvas(sky);
var x = box.ctx, w = box.w, h = box.h, per = form.per, col = form.col, across = form.across, pitch = form.pitch, r = pitch * .39, ground = h - 6, now = hourNow(), busy = false;
x.clearRect(0, 0, w, h); x.fillStyle = getComputedStyle(fig).color;
function at(c, i) { return [col * (c + .5) - across * pitch / 2 + (i % across + .5) * pitch, ground - (Math.floor(i / across) + .5) * pitch]; }
function grain(px, py, alpha) { x.globalAlpha = alpha; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }
for (var c = 0; c < 24 / per; c++) {
var first = c * per, lit = over === c, here = now >= first && now < first + per, before = sum(past, first, per), j = 0;
if (lit) { x.globalAlpha = .08; x.fillRect(col * c + 1, 0, col - 2, h); }
x.globalAlpha = lit || here ? 1 : .3; x.fillRect(col * c + 2, h - (lit || here ? 2 : 1), col - 4, lit || here ? 2 : 1);
for (var i = 0; i < before; i++) { var q = at(c, i); if (i >= sum(today, first, per) || !landed) grain(q[0], q[1], lit ? .55 : .32); }
for (var k = first; k < first + per; k++) for (var n = 0; n < today[k]; n++, j++) {
if (!landed) continue;
var p = at(c, j), f = falls[k + "." + n], t = 1;
if (f !== undefined) { if (!f.from) f.from = time + f.wait; t = Math.max(0, Math.min(1, (time - f.from) / f.ms)); if (t < 1) busy = true; else delete falls[k + "." + n]; }
if (t < 1 && j < before) grain(p[0], p[1], .32);
if (t > 0) grain(p[0], -r + (p[1] + r) * (1 - Math.pow(1 - t, 4)), Math.min(1, t * 3));
}
}
if (busy) frame = requestAnimationFrame(paint);
}
function repaint() { if (!frame) frame = requestAnimationFrame(paint); }
function land() {
if (!today || !seen || !sky.clientWidth) return;
var fresh = [];
today.forEach(function (n, k) { for (var i = landed ? landed[k] : 0; i < n; i++) fresh.push(k + "." + i); });
if (YK.motionOn()) fresh.forEach(function (id, i) { var last = i === fresh.length - 1; falls[id] = { wait: last ? (i ? 800 : 250) : i / fresh.length * 600, ms: last ? 700 : 500 }; });
landed = today.slice(); repaint();
}
function runs(n) { return figure(n) + "\u00a0" + (n === 1 ? fig.dataset.run : fig.dataset.runs); }
function span(from, n) { return fig.dataset.at.replace("{a}", from + ":00").replace("{b}", from + n + ":00"); }
function caption() {
if (!today) return;
var d = fig.dataset, text = "";
if (over >= 0) {
var from = over * form.per, t = sum(today, from, form.per), b = sum(past, from, form.per), says = [];
if (old || sum(past, 0, 24)) says.push(d.onYesterday.replace("{n}", runs(b)));
if (!old && from <= hourNow()) says.push(d.onToday.replace("{n}", says.length ? figure(t) : runs(t)));
text = span(from, form.per) + ": " + (says.join(", ") || d.onToday.replace("{n}", runs(t)));
} else {
var own = !old && today.filter(Boolean).length >= 10, list = own || !sum(past, 0, 24) ? today : past, top = Math.max.apply(null, list);
if (top) text = (list === today ? d.busyToday : d.busyYesterday).replace("{hour}", span(list.indexOf(top), 1)).replace("{n}", runs(top));
}
var line = fig.querySelector(".day-now"); if (line.textContent !== text) line.textContent = text;
}
function room(on) {
if (fig.hidden === !on) return;
if ((fig.hidden ? fig.previousElementSibling.getBoundingClientRect().bottom : fig.getBoundingClientRect().top) >= window.innerHeight) fig.hidden = !on;
}
function day(s) {
if (!fig) return;
var d = data, fits = s && d && d.hours && d.before, same = fits && d.day === dayOf(Date.now());
fig.classList.toggle("waits", !fits); room(!!fits); if (!fits) { today = landed = null; falls = {}; over = -1; return; }
var next = same ? d.hours : NONE;
if (today && next.some(function (n, k) { return n < today[k]; })) landed = null;
today = next; past = same ? d.before : d.day === before(dayOf(Date.now())) ? d.hours : NONE; old = !same;
caption(); land(); repaint();
}
function point(c) { if (c === over) return; over = c; caption(); repaint(); }
if (fig) {
YK.inView(fig, function () { seen = true; land(); }, function () { seen = false; }, { threshold: .4 });
if (window.ResizeObserver) new ResizeObserver(function () { box = null; if (today && sky.clientWidth) { shape(); if (over >= 24 / form.per) over = -1; caption(); } land(); repaint(); }).observe(sky);
var under = function (e) { if (form) point(Math.max(0, Math.min(24 / form.per - 1, Math.floor((e.clientX - sky.getBoundingClientRect().left) / form.col)))); };
sky.addEventListener("pointermove", under); sky.addEventListener("pointerdown", under);
sky.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch") point(-1); });
document.addEventListener("pointerdown", function (e) { if (e.target !== sky) point(-1); });
window.addEventListener("beforeprint", function () { if (today) { landed = today.slice(); falls = {}; point(-1); paint(0); } });
}
function ask() {
if (navigator.onLine === false) return;
asked = Date.now();
fetch("/api/pulse.json", { cache: "no-cache" }).then(function (r) {
if (r.ok) return r.json().then(function (o) { pause = MIN; return o; }, function () { pause *= 2; });
pause = r.status === 404 ? Infinity : pause * 2;
}).then(function (o) { data = clean(o); show(); setTimeout(function () { day(truth()); }); }, function () { pause *= 2; });
}
function tick() { if (document.hidden) return; show(); day(truth()); if (Date.now() - asked > pause - 1000) ask(); }
setInterval(tick, 15000); document.addEventListener("visibilitychange", tick);
YK.onMotion(function (on) { if (!on) { rest(); falls = {}; if (today) { landed = today.slice(); repaint(); } } });
new MutationObserver(function () { if (today) repaint(); }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
if (!open) {
var eye = new MutationObserver(function () { if (root.classList.contains("intro")) return; eye.disconnect(); open = true; show(); });
eye.observe(root, { attributes: true, attributeFilter: ["class"] });
}
ask();
})();
});
YK.task(function () {
(function () {
"use strict";
var EASE = "cubic-bezier(.23,1,.32,1)";
function all(sel, el) { return [].slice.call((el || document).querySelectorAll(sel)); }
YK.scene = function (box, tpl) {
if (!YK.motionOn() || !box.animate || !box.clientWidth || box.closest(".went")) return;
var sc = box.sc, pc;
if (!sc) {
if (!tpl) return;
sc = box.sc = document.createElement("div"); sc.className = "pic-sc"; sc.setAttribute("aria-hidden", "true");
sc.attachShadow({ mode: "open" }).appendChild(document.importNode(tpl.content, true)); box.appendChild(sc);
sc.ready = Promise.all(all("img", sc.shadowRoot).map(function (i) { return i.decode(); }));
}
pc = sc.shadowRoot.querySelector(".pc");
if (sc.runs && !sc.runs.back) return;
var run = sc.runs = {};
sc.ready.then(function () {
if (sc.runs !== run || !YK.motionOn()) return;
pc.style.transform = "scale(" + box.clientWidth / 1280 + ")";
pc.classList.remove("play"); pc.getBoundingClientRect(); sc.classList.add("on"); pc.classList.add("play");
var ends = pc.getAnimations({ subtree: true }).filter(function (a) { return a.effect.getComputedTiming().endTime < Infinity; });
function end() { if (sc.runs === run) YK.sceneEnd(box); }
if (ends.length) Promise.all(ends.map(function (a) { return a.finished; })).then(end, end);
}, function () { if (sc.runs === run) sc.runs = null; });
};
YK.sceneEnd = function (box) {
var sc = box.sc; if (!sc || !sc.runs) return;
var pc = sc.shadowRoot.querySelector(".pc"), page = pc.querySelector(".glide"), back = { back: 1 }; sc.runs = null;
function gone() { sc.classList.remove("on"); setTimeout(function () { if (!sc.runs) pc.classList.remove("play"); }, YK.motionOn() ? 360 : 0); }
if (!page || !YK.motionOn()) { gone(); return; }
sc.runs = back;
page.animate([{ transform: getComputedStyle(page).transform }, { transform: "none" }], { duration: 640, easing: EASE }).onfinish = function () { if (sc.runs === back) { sc.runs = null; gone(); } };
};
var pages = {};
YK.page = function (url) {
return pages[url] = pages[url] || fetch(url).then(function (r) { if (!r.ok) throw r.status; return r.text(); }).catch(function (e) { delete pages[url]; throw e; });
};
function sceneOf(li) {
return li.scene = li.scene || YK.page(li.firstElementChild.href).then(function (html) { return new DOMParser().parseFromString(html, "text/html").querySelector("template[data-scene]"); }).catch(function () { li.scene = null; });
}
var list = document.querySelector(".list"); if (!list) return;
var rows = all(".rows li", list), more = list.querySelector(".more"), live = list.querySelector("[aria-live]"), buttons = all(".filters button", list);
var extra = rows.filter(function (li) { return li.hasAttribute("data-more"); }), mouse = window.matchMedia("(min-width: 1001px) and (hover: hover) and (pointer: fine)");
function shown() { return rows.filter(function (li) { return li.offsetParent; }); }
function enter(items) {
if (!YK.motionOn() || !list.animate) return;
items.forEach(function (li, i) { li.animate([{ opacity: 0, transform: "translateY(28px)" }, { opacity: 1, transform: "none" }], { duration: 560, delay: Math.min(i, 7) * 45, easing: EASE, fill: "backwards" }); });
}
function filter(id) {
var was = shown().map(function (li) { return [li, li.getBoundingClientRect()]; }), stayed = [];
buttons.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.filter === id ? "true" : "false"); });
rows.forEach(function (li) { li.hidden = id !== "all" && li.dataset.group !== id; });
was.forEach(function (w) {
var li = w[0], r; if (li.hidden) return;
stayed.push(li); r = li.getBoundingClientRect();
var x = w[1].left - r.left, y = Math.max(-500, Math.min(500, w[1].top - r.top));
if ((x || y) && YK.motionOn() && li.animate) li.animate([{ transform: "translate(" + x + "px," + y + "px)" }, { transform: "none" }], { duration: 560, easing: EASE });
});
enter(shown().filter(function (li) { return stayed.indexOf(li) < 0; }));
}
function reveal(b) {
var bar = b.parentNode; if (bar.scrollWidth <= bar.clientWidth) return;
var r = b.getBoundingClientRect(), box = bar.getBoundingClientRect(), edge = parseFloat(getComputedStyle(bar).paddingLeft);
var by = r.left < box.left + edge ? r.left - box.left - edge : Math.max(0, r.right - box.right + 48);
if (by) bar.scrollBy({ left: by, behavior: YK.motionOn() ? "smooth" : "auto" });
}
function open(on) {
list.classList.toggle("open", on); more.setAttribute("aria-expanded", on ? "true" : "false");
more.textContent = more.getAttribute(on ? "data-fewer-t" : "data-more-t");
}
more.addEventListener("click", function () {
if (list.classList.contains("open")) {
filter("all"); open(false); live.textContent = "";
list.scrollIntoView({ block: "start", behavior: "instant" }); pick(shown()[0], 1);
return;
}
open(true); enter(extra);
extra[0].firstElementChild.focus({ preventScroll: true });
});
buttons.forEach(function (b) {
b.addEventListener("click", function () { reveal(b); if (b.dataset.filter !== "all") open(true); filter(b.dataset.filter); live.textContent = live.dataset.shown + " " + shown().length; pick(shown()[0], 1); });
});
var queue = 0, last = 0;
if ("IntersectionObserver" in window && !YK.comes) (function () {
var io = new IntersectionObserver(function (es) {
es.forEach(function (e) {
if (!e.isIntersecting) return;
io.unobserve(e.target);
if (!YK.motionOn() || !e.target.animate || e.boundingClientRect.top < window.innerHeight * .6) return;
var t = performance.now(); queue = t - last > 90 ? 0 : queue + 1; last = t;
e.target.animate([{ opacity: 0, transform: "translateY(34px)" }, { opacity: 1, transform: "none" }], { duration: 620, delay: Math.min(queue, 6) * 70, easing: EASE, fill: "backwards" });
});
});
rows.forEach(function (li) { if (!li.hasAttribute("data-more")) io.observe(li); });
})();
var lk = list.querySelector(".lk"), now = null, near = false, rest = 0, turn = 0;
function layer(li) {
if (li.big) return li.big;
var box = li.big = document.createElement("div"), small = li.querySelector("img"), img = small.cloneNode();
img.removeAttribute("loading"); img.sizes = "(min-width: 1001px) 52vw, 1px";
box.style.backgroundImage = "url(" + JSON.stringify(small.currentSrc || small.src) + ")";
box.appendChild(img); return box;
}
function place(li) {
var room = lk.parentElement.getBoundingClientRect(), r = li.getBoundingClientRect(), h = lk.offsetHeight;
var low = Math.min(room.height, window.innerHeight - 88 - room.top) - h;
lk.style.transform = "translateY(" + Math.round(Math.max(0, Math.min(low, r.top + r.height / 2 - room.top - h / 2))) + "px)";
}
function pick(li, side, still) {
if (!li || !mouse.matches) return;
if (still) { lk.style.transition = "none"; place(li); lk.getBoundingClientRect(); lk.style.transition = ""; }
place(li); if (li === now) { play(li); return; }
var old = now, box = layer(li), mine = ++turn; now = li; swapped = performance.now();
if (old && old.big) YK.sceneEnd(old.big);
lk.appendChild(box);
function done() { if (mine === turn) all(".lk > div", list).forEach(function (b) { if (b !== box) b.remove(); }); }
if (still || !old || !near || !YK.motionOn() || !box.animate) { done(); return; }
box.firstElementChild.animate([{ transform: "translateY(" + side * -62 + "%)" }, { transform: "none" }], { duration: 640, easing: EASE });
box.animate([{ transform: "translateY(" + side * 100 + "%)" }, { transform: "none" }], { duration: 640, easing: EASE }).onfinish = done;
play(li);
}
var swapped = 0, later = 0, frame = 0;
function aimed() {
return shown().filter(function (li) { var a = li.firstElementChild, r = a.getBoundingClientRect(); return (a.classList.contains("fill") || a.matches(":focus-visible")) && r.bottom > 0 && r.top < window.innerHeight; })[0];
}
function middle() {
var mid = window.innerHeight / 2, best, least = Infinity;
shown().forEach(function (li) { var r = li.getBoundingClientRect(), off = Math.abs(r.top + r.height / 2 - mid); if (off < least) { least = off; best = li; } });
return best;
}
function follow() {
frame = 0; clearTimeout(later);
if (!near || !mouse.matches || document.querySelector("dialog[open]")) return;
var li = aimed() || middle(); if (!li) return;
var early = now && li !== now ? 140 - (performance.now() - swapped) : 0;
if (early > 0) { place(li); later = setTimeout(follow, early); }
else if (li === now) place(li);
else pick(li, now && rows.indexOf(now) > rows.indexOf(li) ? -1 : 1, !YK.motionOn());
}
window.addEventListener("scroll", function () { if (near && !frame) frame = requestAnimationFrame(follow); }, { passive: true });
function play(li) { sceneOf(li).then(function (tpl) { setTimeout(function () { if (now === li && near && li.at) YK.scene(li.big, tpl); }, 420); }); }
function side(li, e) { var r = li.getBoundingClientRect(); return e.clientY > r.top + r.height / 2 ? 1 : -1; }
function from(a, s) {
if (performance.now() - (a.left || -1e4) < 560) return;
a.classList.add("set"); a.style.setProperty("--from", s * 101 + "%"); a.getBoundingClientRect(); a.classList.remove("set");
}
rows.forEach(function (li) {
var a = li.firstElementChild;
li.addEventListener("pointerenter", function (e) {
if (e.pointerType !== "mouse" || !mouse.matches) return;
var s = side(li, e); from(a, s); a.classList.add("fill"); li.at = true;
clearTimeout(rest); rest = setTimeout(pick, 60, li, s);
});
li.addEventListener("pointerleave", function (e) {
if (!a.classList.contains("fill")) return;
clearTimeout(rest); li.at = false; a.left = performance.now(); a.style.setProperty("--from", side(li, e) * 101 + "%"); a.classList.remove("fill");
if (li.big && li.big.sc && li.big.sc.runs && li.dataset.slug === "etf-landing") YK.sceneEnd(li.big);
});
li.addEventListener("focusin", function () { if (a.matches(":focus-visible")) { li.at = true; pick(li, now && rows.indexOf(now) > rows.indexOf(li) ? -1 : 1); } });
li.addEventListener("focusout", function () { li.at = a.classList.contains("fill"); });
li.addEventListener("touchstart", function () { sceneOf(li); }, { passive: true, once: true });
});
lk.addEventListener("click", function () { if (now) now.firstElementChild.click(); });
lk.addEventListener("pointerenter", function () { if (now) { now.at = true; play(now); } });
lk.addEventListener("pointerleave", function () { if (now) { now.at = false; if (now.dataset.slug === "etf-landing") YK.sceneEnd(now.big); } });
YK.inView(list, function () { near = true; follow(); }, function () { near = false; if (now) YK.sceneEnd(now.big); }, { rootMargin: "300px 0px" });
if (mouse.addEventListener) mouse.addEventListener("change", follow);
window.addEventListener("resize", YK.debounce(function () { if (now && mouse.matches) place(now); }, 120));
if ("IntersectionObserver" in window) (function () {
var wait = new Map(), saves = navigator.connection && navigator.connection.saveData;
var io = new IntersectionObserver(function (es) {
es.forEach(function (e) {
var li = e.target.closest("li"), box = e.target; clearTimeout(wait.get(li));
if (!e.isIntersecting) { YK.sceneEnd(box); return; }
if (mouse.matches || saves || li.once) return;
wait.set(li, setTimeout(function () { sceneOf(li).then(function (tpl) { if (!YK.motionOn()) return; li.once = true; YK.scene(box, tpl); }); }, 500));
});
}, { threshold: 1, rootMargin: "-12% 0px -12% 0px" });
rows.forEach(function (li) { io.observe(li.querySelector(".mini")); });
})();
YK.onMotion(function (yes) { if (!yes) rows.forEach(function (li) { YK.sceneEnd(li.querySelector(".mini")); if (li.big) YK.sceneEnd(li.big); }); });
var want = YK.params.get("list"), row = want && rows.filter(function (li) { return li.dataset.slug === want; })[0];
YK.listRow = function (slug) { var li = rows.filter(function (r) { return r.dataset.slug === slug; })[0]; if (li && li.hasAttribute("data-more")) open(true); return li; };
YK.listPic = function (li) { if (!mouse.matches) return li.querySelector(".mini"); if (now !== li) { clearTimeout(rest); pick(li, 1, true); } return lk; };
YK.picOf = function (slug) { var li = rows.filter(function (r) { return r.dataset.slug === slug && r.offsetParent; })[0]; return li && { el: YK.listPic(li) }; };
if (row) { open(true); row.scrollIntoView({ block: "center", behavior: "instant" }); if (YK.comes) pick(row, 1, true); else setTimeout(pick, 0, row, 1); }
})();
});
YK.task(function () {
(function () {
"use strict";
var film = document.querySelector(".film"); if (!film) return;
var video = film.querySelector("video"), btn = document.querySelector(".film-btn"), subs = film.querySelector(".subs"), line = film.querySelector(".sub");
var tip = film.querySelector(".tip"), note = film.querySelector(".tip-n"), shelf = film.querySelector(".shelf"), kept = shelf.querySelector("i"), cur = film.querySelector(".cur");
var words = [].slice.call(film.querySelectorAll(".sw")), first = words.filter(function (w) { return w.classList.contains("on"); })[0];
var shown = first, mine = false, finger = window.matchMedia("(hover: none)").matches, flyer = null, lit = false, timers = [];
function size() { return film.getBoundingClientRect().width / film.offsetWidth || 1; }
function place() {
var b = subs.getBoundingClientRect(), f = film.getBoundingClientRect(), r = shown.getBoundingClientRect(), k = size(), half = (tip.offsetWidth / 2 + 12) * k;
var x = Math.max(f.left + half, Math.min(r.left + r.width / 2, f.right - half));
tip.style.setProperty("--x", Math.round((x - b.left) / k) + "px");
}
function hide() { tip.classList.remove("on"); if (shown) shown.classList.remove("on"); shown = null; }
function show(w) {
if (shown && shown !== w) shown.classList.remove("on");
shown = w; w.classList.add("on");
tip.children[0].textContent = w.textContent; tip.children[1].textContent = w.getAttribute("data-t");
note.textContent = note.getAttribute("data-" + (w.classList.contains("saved") ? "drop" : "save") + (finger ? "-m" : ""));
place(); tip.classList.add("on");
}
function save(w, yes) { w.classList.toggle("saved", yes); w.setAttribute("aria-pressed", yes ? "true" : "false"); }
function press(w) {
var yes = !w.classList.contains("saved"); save(w, yes); show(w);
keep(yes ? w : null, YK.motionOn());
}
function keep(w, fly) {
if (flyer) { flyer.cancel(); flyer = null; }
if (!w) { shelf.classList.add("none"); return; }
kept.children[0].textContent = w.textContent; kept.children[1].textContent = w.getAttribute("data-t");
if (!fly || !kept.animate) { shelf.classList.remove("none"); return; }
shelf.classList.add("none");
var k = size(), f = film.getBoundingClientRect(), a = w.getBoundingClientRect(), b = kept.getBoundingClientRect(), c = document.createElement("span"), px = parseFloat(getComputedStyle(w).fontSize), x = (a.left - f.left) / k, y = (a.top - f.top) / k, tx = (b.left - f.left) / k + 16, ty = (b.top - f.top) / k + 9;
c.className = "sw-fly"; c.textContent = w.textContent; c.style.fontSize = px + "px"; film.appendChild(c);
flyer = c.animate([{ transform: "translate(" + x + "px," + y + "px)" }, { transform: "translate(" + (x - 6) + "px," + (y - 30) + "px) scale(1.12)", offset: .24 }, { transform: "translate(" + (x + (tx - x) * .55) + "px," + (y + (ty - y) * .8) + "px) scale(" + (1 + 17 / px) / 2 + ") rotate(-4deg)", offset: .68 }, { transform: "translate(" + tx + "px," + ty + "px) scale(" + 17 / px + ")" }], { duration: 820, easing: "cubic-bezier(.4,0,.2,1)" });
flyer.onfinish = function () { shelf.classList.remove("none"); c.remove(); flyer = null; }; flyer.oncancel = function () { c.remove(); };
}
function drop() { timers.forEach(clearTimeout); timers = []; }
function at(ms, fn) { timers.push(setTimeout(fn, ms)); }
function point(x, y) { cur.style.transform = "translate(" + Math.round(x) + "px," + Math.round(y) + "px)"; }
function round() {
drop(); hide(); save(first, false); keep(null);
var k = size(), f = film.getBoundingClientRect(), w = f.width / k, h = f.height / k;
if (!cur.classList.contains("on")) { cur.style.transition = "none"; point(w * .72, h * .56); cur.getBoundingClientRect(); cur.style.transition = ""; }
at(60, function () { cur.classList.add("on"); var g = size(), f = film.getBoundingClientRect(), r = first.getBoundingClientRect(); point((r.left - f.left + r.width * .6) / g, (r.top - f.top + r.height * .62) / g); });
at(860, function () { show(first); });
at(3200, function () { cur.classList.add("down"); });
at(3320, function () { cur.classList.remove("down"); press(first); });
at(5600, function () { point(w * .8, h * .62); });
at(5900, function () { hide(); });
at(6500, function () { cur.classList.remove("on"); });
at(8600, round);
}
function rest() { drop(); cur.classList.remove("on", "down"); if (!mine) { save(first, false); keep(first); show(first); } }
function take() {
if (mine) return;
mine = true; drop(); cur.classList.remove("on", "down"); save(first, false); keep(null); tip.setAttribute("aria-live", "polite");
}
function word(e) { return e.target.closest ? e.target.closest(".sw") : null; }
line.addEventListener("pointermove", function (e) {
if (e.pointerType !== "mouse" || !(mine || e.movementX || e.movementY)) return;
finger = false; take(); var w = word(e); if (w && w !== shown) show(w);
}, { passive: true });
line.addEventListener("pointerleave", function (e) { if (mine && e.pointerType === "mouse") hide(); });
line.addEventListener("click", function (e) {
var w = word(e); if (!w) return;
finger = e.pointerType === "touch";
var ready = shown === w; take();
if (ready || e.pointerType === "mouse") press(w); else show(w);
});
film.addEventListener("click", function (e) { if (mine && !subs.contains(e.target)) hide(); });
line.addEventListener("focusin", function (e) { var w = word(e); if (w && w.matches(":focus-visible")) { finger = false; take(); words.forEach(function (x) { x.tabIndex = x === w ? 0 : -1; }); show(w); } });
line.addEventListener("focusout", function (e) { if (!line.contains(e.relatedTarget) && mine && !finger) hide(); });
line.addEventListener("keydown", function (e) {
var i = words.indexOf(e.target); if (i < 0) return;
var to = e.key === "ArrowRight" ? words[i + 1] : e.key === "ArrowLeft" ? words[i - 1] : null;
if (to) { e.preventDefault(); to.focus(); }
else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); press(e.target); }
else if (e.key === "Escape") hide();
});
var near = false, wish = null, goes = false;
function wanted() { return wish === null ? YK.motionOn() : wish && !document.hidden; }
function load() {
[["src", "webm"], ["mp4", "mp4"]].forEach(function (f) {
var s = document.createElement("source"); s.src = video.getAttribute("data-" + f[0]); s.type = "video/" + f[1]; video.appendChild(s);
});
video.load();
}
function say() { btn.textContent = btn.getAttribute(goes ? "data-pause" : "data-play"); }
function sync() {
var go = near && (lit || wish) && wanted();
if (go) {
if (!video.firstChild) load();
var p = video.play(); if (p) p.catch(function () {});
if (!goes && !mine) at(500, round);
} else { video.pause(); if (goes) rest(); }
goes = go; say();
}
video.muted = true; btn.hidden = false;
video.addEventListener("playing", function () { video.classList.add("on"); });
btn.addEventListener("click", function () { wish = !goes; near = near || wish; sync(); });
function light() { lit = true; sync(); }
if (!film.closest(".route")) lit = true; else film.addEventListener("lit", light, { once: true });
YK.inView(film, function () { near = true; sync(); }, function () { near = false; sync(); }, { threshold: .25 });
YK.onMotion(function () { if (!document.hidden && !YK.motionOn()) wish = null; sync(); });
window.addEventListener("resize", YK.debounce(function () { if (shown) place(); }, 120), { passive: true });
if (finger) note.textContent = note.getAttribute("data-save-m");
place(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (shown) place(); });
})();
});
YK.task(function () {
(function () {
"use strict";
var EASE = "cubic-bezier(.23,1,.32,1)";
function all(sel, el) { return [].slice.call((el || document).querySelectorAll(sel)); }
YK.grains = function (sce) {
if (sce.grains) return sce.grains;
var c = document.createElement("canvas"), cv = null, bits = [], rnd = YK.rnd(7 + sce.offsetHeight), PAD = 60; c.className = "fx"; c.setAttribute("aria-hidden", "true"); c.style.visibility = "hidden"; sce.appendChild(c);
function draw(now) {
if (!cv) return; var x = cv.ctx, live = []; x.clearRect(0, 0, cv.w, cv.h);
bits.forEach(function (b) {
var t = now - b.t0; if (t > b.ms + b.hold) return; live.push(b); if (t < 0) return;
var k = Math.min(1, t / b.ms), e = b.soft ? k * k * (3 - 2 * k) : 1 - Math.pow(1 - k, 3), u = Math.sin(e * Math.PI) * b.curl, dx = b.bx - b.ax, dy = b.by - b.ay;
x.globalAlpha = b.a * Math.min(1, t / 80) * (t > b.ms ? 1 - (t - b.ms) / b.hold : 1);
x.fillRect(b.ax + dx * e - dy * u + PAD, b.ay + dy * e + dx * u + PAD, b.s, b.s);
});
bits = live; if (!bits.length) me.none();
}
var loop = new YK.Loop(c, draw, function () { return bits.length ? 30 : 0; });
function wake() { c.style.visibility = ""; if (!cv || Math.abs(cv.w - c.offsetWidth) > 1 || Math.abs(cv.h - c.offsetHeight) > 1) { cv = YK.canvas(c, 1.5); cv.ctx.fillStyle = "#fff"; } loop.kick(); }
function edge(r) {
var p = rnd() * 2 * (r.w + r.h), q = p < r.w ? [r.x + p, r.y] : p < 2 * r.w ? [r.x + p - r.w, r.y + r.h] : p < 2 * r.w + r.h ? [r.x, r.y + p - 2 * r.w] : [r.x + r.w, r.y + p - 2 * r.w - r.h], x = Math.max(r.x + r.r, Math.min(r.x + r.w - r.r, q[0])), y = Math.max(r.y + r.r, Math.min(r.y + r.h - r.r, q[1])), d = Math.sqrt((q[0] - x) * (q[0] - x) + (q[1] - y) * (q[1] - y));
return d > r.r ? [x + (q[0] - x) * r.r / d, y + (q[1] - y) * r.r / d] : q;
}
var me = sce.grains = {
at: function (el) { var b = sce.getBoundingClientRect(), k = b.width / sce.offsetWidth || 1, r = (el.getClientRects()[0] || el.getBoundingClientRect()); return { x: (r.left - b.left) / k, y: (r.top - b.top) / k, w: r.width / k, h: r.height / k }; },
burst: function (fx, fy) {
var wide = sce.offsetWidth, now = performance.now(), to = all(".tg, .tm, .asks button, .subs, .shelf i, .dl-doc, .dl-msg, .dl-back, .xm-d i, .xm-g, .mo-say svg, .mo-pics span, .mo-film", sce).map(function (e) { var b = me.at(e), c = getComputedStyle(e).borderTopLeftRadius; b.r = Math.min(b.w / 2, b.h / 2, c.indexOf("%") > 0 ? 999 : parseFloat(c) || 0); return b; }).filter(function (r) { return r.w && r.x < wide && r.x + r.w > 0; });
if (sce.classList.contains("film")) to.push({ x: 0, y: 0, w: wide, h: sce.offsetHeight, r: 16 });
var sum = 0; to.forEach(function (r) { sum += r.p = Math.sqrt(r.w + r.h); }); if (!sum) return;
for (var i = 0; i < 320; i++) {
var pick = rnd() * sum, n = 0; while (n < to.length - 1 && (pick -= to[n].p) > 0) n++;
var q = edge(to[n]), far = Math.sqrt(Math.pow(q[0] - fx, 2) + Math.pow(q[1] - fy, 2)) / wide;
bits.push({ ax: fx + (rnd() - .5) * 14, ay: fy + (rnd() - .5) * 14, bx: q[0], by: q[1], t0: now + rnd() * 160, ms: 380 + Math.min(1, far) * 420 + rnd() * 160, hold: 260 + rnd() * 420, curl: (rnd() - .5) * .5, s: rnd() < .3 ? 3 : 2, a: .55 + rnd() * .45 });
}
wake();
},
fly: function (a, b, ms, curl) {
var now = performance.now();
for (var i = 0; i < 46; i++) { var r = i < 8 ? 3 : 7; bits.push({ soft: true, ax: a[0] + (rnd() - .5) * r, ay: a[1] + (rnd() - .5) * r, bx: b[0] + (rnd() - .5) * r, by: b[1] + (rnd() - .5) * r, t0: now + i * 4.5, ms: ms, hold: 90 + rnd() * 160, curl: curl * (1 + (rnd() - .5) * .12), s: i < 8 ? 4 : i < 24 ? 3 : 2, a: 1 - i / 60 }); }
wake();
},
none: function () { bits = []; if (cv) cv.ctx.clearRect(0, 0, cv.w, cv.h); c.style.visibility = "hidden"; },
count: function () { return bits.length; }
};
YK.onMotion(function (yes) { if (!yes) me.none(); });
return me;
};
function lit(el, fn) { var r = el.closest(".route"); if (!r || !document.querySelector(".rt") || el.classList.contains("lit")) fn(); else el.addEventListener("lit", fn, { once: true }); }
function told(line, i) { if (!line) return; line.classList.toggle("goes", i >= 0); all("span", line).forEach(function (s, k) { s.classList.toggle("now", k === i); }); }
YK.task(function () {
var tg = document.querySelector(".tg"); if (!tg) return;
var log = tg.querySelector(".tg-log"), list = log.firstElementChild, first = list.firstElementChild, dots = tg.querySelector(".tg-dots"), run = tg.querySelector(".tg-run"), dur = tg.querySelector(".tg-dur");
var sce = tg.closest(".sce"), steps = tg.closest(".p").querySelector(".steps"), signs = all(".tm", sce), asks = all(".asks button"), timers = [], playing = false, started = false, day = 0, roll = null, moves = [];
var AT = [[0, 4850, 5010, 5170, 5330, 5490, 5650, 5810, 5970, 6350, 6750], [0, 0, 2000], [0, 0, 1900, 2350]], DOTS = [4300, 850, 850], SET = [7000, 2500, 2850], END = [7000, 3100, 3300];
var AGENT = [4, 7, 0], LEAVES = [3500, 300, 300];
var days = [[], [], []], n = 0;
all(".tg-day, [data-p]", list).forEach(function (el) { if (el !== first) { if (el.classList.contains("tg-day")) n++; days[n].push([AT[n][days[n].length], el]); } });
all("[data-w]", list).forEach(function (w, i) { days[0].push([500 + i * 270, w]); });
function hold(d, from) { days[d].forEach(function (p) { p[1].classList.toggle(p[1].hasAttribute("data-w") ? "mute" : "soon", p[0] >= from); }); }
function mark(i) { asks.forEach(function (b) { b.setAttribute("aria-pressed", +b.dataset.day === i ? "true" : "false"); }); }
function down() { log.scrollTop = log.scrollHeight; }
function fit() {
list.style.paddingBottom = ""; down();
if (log.scrollTop < 1) return;
var top = log.getBoundingClientRect().top, r = document.createRange(), lines = [], best = 0, least = 99;
all("li", list).forEach(function (li) { r.selectNodeContents(li); [].forEach.call(r.getClientRects(), function (l) { if (l.height < 30 && l.bottom > top && l.top < top + 22) lines.push([l.top - top, l.bottom - top]); }); });
for (var k = 0; k <= 21 && least; k += .5) {
var cut = 0; lines.forEach(function (l) { if (l[0] - k < -.5 && l[1] - k > .5) cut = Math.max(cut, l[1] - k); });
if (cut < least) { least = cut; best = k; }
}
if (best) { list.style.paddingBottom = parseFloat(getComputedStyle(list).paddingBottom) + best + "px"; down(); }
}
function rest() { moves.forEach(function (a) { a.cancel(); }); moves = []; fit(); }
function sign(i) { signs.forEach(function (s) { s.classList.toggle("on", s.dataset.agent === String(i)); }); }
function swarm(from, to, ms, curl) { var g = YK.grains(sce), a = g.at(from), b = g.at(to), right = a.x < b.x; g.fly(right ? [a.x + a.w - 6, a.y + a.h / 2] : [a.x + a.w / 2, a.y + a.h / 2], right ? [b.x + b.w / 2, b.y + b.h / 2] : [b.x + b.w - 8, b.y + b.h / 2], ms, curl); }
function clear() { timers.forEach(clearTimeout); timers = []; playing = false; tg.classList.remove("talks"); dots.hidden = true; dur.textContent = "0:04"; if (roll) roll.cancel(); roll = null; }
var slide = null;
function grow(fn, el) {
var y = first.getBoundingClientRect().top; fn(); if (slide) slide.cancel(); fit();
var by = y - first.getBoundingClientRect().top;
if (!list.animate) return;
if (Math.abs(by) > 1) moves.push(slide = list.animate([{ transform: "translateY(" + by + "px)" }, { transform: "none" }], { duration: 260, easing: EASE }));
moves.push(el.animate(el.tagName === "LI" ? [{ opacity: 0, transform: "scale(.92)" }, { opacity: 1, transform: "none" }] : [{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: EASE }));
}
function stand(i) {
clear(); day = i; mark(i); sign(AGENT[i]); told(steps, -1);
days.forEach(function (d, k) { hold(k, k > i ? 0 : Infinity); d.forEach(function (p) { p[1].style.width = ""; }); });
rest();
}
function play(i) {
stand(i); playing = true; sign(-1); told(steps, 0);
days[i].forEach(function (p) { if (p[1].querySelector("[data-p]")) p[1].style.width = Math.ceil(p[1].getBoundingClientRect().width) + "px"; });
hold(i, 0); rest();
function at(ms, fn) { timers.push(setTimeout(fn, ms + 120)); }
days[i].forEach(function (p) {
at(p[0], function () { if (p[1].hasAttribute("data-w")) p[1].classList.remove("mute"); else grow(function () { p[1].classList.remove("soon"); if (p[0]) dots.hidden = true; }, p[1]); });
});
if (!i) {
at(300, function () { tg.classList.add("talks"); if (run.animate) roll = run.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)" }], { duration: 4000 }); });
[0, 1, 2, 3].forEach(function (s) { at(300 + s * 1000, function () { dur.textContent = "0:0" + s; }); });
}
var asked = days[i].map(function (p) { return p[1]; }).filter(function (e) { return e.classList.contains("tg-me"); })[0] || list.querySelector(".tg-me"), who = signs.filter(function (s) { return s.dataset.agent === String(AGENT[i]); })[0];
at(LEAVES[i], function () { swarm(asked, who, 560, -.16); });
at(LEAVES[i] + 620, function () { sign(AGENT[i]); told(steps, 1); });
at(LEAVES[i] + 1120, function () { swarm(who, asked, 520, -.16); });
at(LEAVES[i] + 1700, function () { told(steps, 2); });
at(DOTS[i], function () { tg.classList.remove("talks"); dur.textContent = "0:04"; grow(function () { dots.hidden = false; }, dots); });
if (SET[i] < END[i]) at(SET[i], rest);
at(END[i], function () { stand(i); });
}
function ask(i) { started = true; if (YK.motionOn()) play(i); else stand(i); }
asks.forEach(function (b) { b.addEventListener("click", function () { ask(+b.dataset.day); }); });
tg.querySelector(".tg-play").addEventListener("click", function () { ask(0); });
["wheel", "touchmove"].forEach(function (e) { log.addEventListener(e, function () { if (playing && document.activeElement === log) stand(day); }, { passive: true }); });
stand(1); if (YK.motionOn()) { hold(1, 0); rest(); sign(-1); }
window.addEventListener("resize", YK.debounce(function () { if (!playing) rest(); }, 120));
if (document.fonts) document.fonts.ready.then(function () { if (!playing) rest(); });
var seen = false;
function start() { if (seen && !started && YK.motionOn()) ask(1); }
YK.inView(tg, function () { seen = true; lit(sce, function () { setTimeout(start, 500); }); }, function () { seen = false; if (playing) stand(day); log.blur(); }, { threshold: Math.min(.72, .8 * window.innerHeight / tg.offsetHeight) });
YK.onMotion(function (yes) { if (yes || document.hidden && !playing) return; started = true; stand(day); });
});
function scene(el, plan) {
if (!el) return;
var timers = [], on = false, seen = false, set = false, part = Math.min(.5, .45 * window.innerHeight / el.offsetHeight);
function stop() { timers.forEach(clearTimeout); timers = []; }
function at(ms, fn) { timers.push(setTimeout(fn, ms)); }
function rest() { stop(); if (on || set) plan.rest(); on = set = false; }
function play() {
if (on || !seen || !YK.motionOn()) return;
on = true; plan.first();
plan.cues.forEach(function (c) { at(c[0], c[1]); });
if (plan.end) at(plan.end, rest);
}
if (YK.motionOn() && el.closest(".route")) { set = true; plan.first(); }
YK.inView(el, function () { seen = true; lit(el, function () { setTimeout(play, 350); }); }, function () { seen = false; if (on || el.classList.contains("lit")) rest(); }, { threshold: part });
YK.onMotion(function (yes) { if (!yes && (on || !document.hidden)) rest(); });
return { at: at, stop: stop, rest: rest, playing: function () { return on; }, again: function () { rest(); play(); } };
}
YK.task(function () {
var el = document.querySelector(".deal"); if (!el) return;
var says = all(".dl-msg b", el), rows = all(".dl-r b", el), cur = el.querySelector(".cur"), ok = el.querySelector(".dl-ok i"), art = el.closest(".p"), steps = art.querySelector(".steps"), flies = [], cues = [], LAND = 900 + says.length * 420;
function near(r) { var b = el.getBoundingClientRect(); return [r.left - b.left, r.top - b.top]; }
says.forEach(function (s, i) {
cues.push([500 + i * 420, function () {
s.classList.add("on"); if (!i) told(steps, 1);
var a = near(s.getClientRects()[0]), b = near(rows[i].getBoundingClientRect()), c = document.createElement("span"), up = Math.min(a[1], b[1]) - 26;
c.className = "dl-fly"; c.textContent = s.textContent; c.style.fontSize = getComputedStyle(rows[i]).fontSize; el.appendChild(c); flies.push(c);
function to(x, y, k) { return "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) rotate(" + k + "deg)"; }
c.animate([{ transform: to(a[0], a[1], 0), opacity: 0 }, { transform: to(a[0], a[1], 0), opacity: 1, offset: .14 }, { transform: to((a[0] + b[0]) / 2, (up + (a[1] + b[1]) / 2) / 2, -3), opacity: 1, offset: .55 }, { transform: to(b[0], b[1], 0), opacity: 1 }], { duration: 820, easing: "cubic-bezier(.4,0,.2,1)" }).onfinish = function () { rows[i].classList.add("in"); s.classList.remove("on"); c.remove(); };
}]);
});
var go = el.querySelector(".dl-btn"), heard = el.querySelector(".dl-told"), waits = false, run;
function finish() {
cur.classList.remove("down"); el.classList.remove("press"); el.classList.add("is-done");
run.at(350, function () { el.classList.add("is-back"); });
}
function byItself() {
var o = near(ok.getBoundingClientRect()); waits = false; el.classList.remove("waits");
cur.style.transition = "none"; cur.style.transform = "translate(" + (o[0] - 90) + "px," + (o[1] + 60) + "px)"; cur.getBoundingClientRect(); cur.style.transition = "";
cur.classList.add("on"); cur.style.transform = "translate(" + (o[0] + ok.offsetWidth * .5) + "px," + (o[1] + ok.offsetHeight * .55) + "px)";
run.at(1050, function () { cur.classList.add("down"); el.classList.add("press"); });
run.at(1200, finish); run.at(2200, function () { cur.classList.remove("on"); }); run.at(2600, run.rest);
}
cues.push([LAND + 100, function () {
el.classList.add("is-ready", "waits"); told(steps, 2); waits = true; go.hidden = false; run.at(6000, byItself);
}]);
go.addEventListener("click", function () {
if (!run.playing()) { heard.textContent = ""; run.again(); return; }
if (!waits) return;
waits = false; run.stop(); el.classList.remove("waits"); el.classList.add("press");
run.at(160, function () { el.classList.add("is-sent"); finish(); heard.textContent = heard.getAttribute("data-said"); });
run.at(3200, run.rest);
});
go.addEventListener("blur", function () { if (!run.playing()) go.hidden = true; });
run = scene(el, {
first: function () { el.classList.add("plays"); heard.textContent = ""; if (el.classList.contains("lit")) told(steps, 0); },
rest: function () { el.classList.remove("plays", "waits", "is-ready", "is-done", "is-back", "is-sent", "press"); waits = false; go.hidden = !(document.activeElement === go && YK.motionOn()); told(steps, -1); cur.classList.remove("on", "down"); flies.forEach(function (c) { c.remove(); }); flies = []; says.concat(rows).forEach(function (b) { b.classList.remove("on", "in"); }); },
cues: cues
});
});
YK.task(function () {
var el = document.querySelector(".exam"); if (!el) return;
var names = all(".xm-t span", el), ends = all(".xm-r span", el), num = el.querySelector(".xm-n b"), tiles = all(".xm-d i", el), gate = el.querySelector(".xm-up"), ball = el.querySelector(".xm-ball"), flood = el.querySelector(".flood"), rolls = [], sum = 0;
function pick(list, i) { list.forEach(function (s, k) { s.classList.toggle("on", k === i); }); }
function start(v) { sum = 0; num.textContent = 0; pick(names, v); pick(ends, -1); tiles.forEach(function (t) { t.classList.remove("in", "flip", "ok"); }); }
function turn(t, v) { var ok = t.dataset.ok[v] === "1"; t.classList.toggle("ok", ok); t.classList.add("in", "flip"); if (ok) num.textContent = ++sum; }
function pour(from, on) {
var b = el.getBoundingClientRect(), g = gate.getBoundingClientRect();
if (from) { el.classList.remove("full"); flood.style.transition = "none"; el.style.setProperty("--gx", Math.round(g.left + g.width / 2 - b.left) + "px"); el.style.setProperty("--gy", Math.round(g.bottom - b.top) + "px"); flood.getBoundingClientRect(); flood.style.transition = ""; }
el.classList.toggle("drained", !on);
}
function roll(frames, ms, ease) { if (ball.animate) rolls.push(ball.animate(frames.map(function (f) { return f.length ? { transform: "translateX(" + f[0] + "px)", offset: f[1] } : { transform: "none" }; }), { duration: ms, easing: ease || EASE, fill: "forwards" })); }
var cues = [], A = 350, STEP = 62, STOP = A + 20 * STEP + 200, B = STOP + 1900, PASS = B + 20 * STEP + 250;
tiles.forEach(function (t, i) { cues.push([A + i * STEP, function () { turn(t, 0); }], [B + 150 + i * STEP, function () { turn(t, 1); }]); });
cues.push([STOP - 250, function () { var to = gate.offsetLeft - ball.offsetWidth - 2; roll([[0, 0], [to, .42], [to * .35, .72], [to * .45, 1]], 900, "cubic-bezier(.4,0,.4,1)"); }],
[STOP, function () { el.classList.add("shut"); pour(true, false); }], [STOP + 250, function () { pick(ends, 0); }],
[B, function () { start(1); var to = gate.offsetLeft - ball.offsetWidth - 2; roll([[to * .45, 0], [0, 1]], 500); }],
[PASS, function () { el.classList.remove("shut"); el.classList.add("open"); pour(false, true); }],
[PASS + 200, function () { var end = new DOMMatrix(getComputedStyle(ball).transform), out = parseFloat(ball.dataset.out); roll([[end.m41, 0], [out, 1]], 900, "cubic-bezier(.3,0,.2,1)"); pick(ends, 1); }]);
scene(el, {
first: function () { rolls.forEach(function (a) { a.cancel(); }); rolls = []; ball.dataset.out = new DOMMatrix(getComputedStyle(ball).transform).m41; el.classList.add("plays"); start(0); roll([[0, 0], [0, 1]], 1); },
rest: function () {
rolls.forEach(function (a) { a.cancel(); }); rolls = []; el.classList.remove("plays", "shut", "open", "drained"); if (el.classList.contains("lit")) el.classList.add("full"); num.textContent = 18; pick(names, 1); pick(ends, 1);
tiles.forEach(function (t) { t.classList.add("in"); t.classList.remove("flip"); t.classList.toggle("ok", t.dataset.ok[1] === "1"); });
},
cues: cues, end: PASS + 1500
});
});
YK.task(function () {
var el = document.querySelector(".movie"); if (!el) return;
var words = all(".mo-say span", el), pics = all(".mo-pics span", el), wave = el.querySelector(".mo-run"), subs = all(".mo-film span", el), steps = el.closest(".p").querySelector(".steps"), was = "", gone = 0, seen = false;
function part(list, k) { list.forEach(function (x, i) { x.classList.toggle("in", i < Math.round(k * list.length)); }); }
function runs() { el.classList.toggle("runs", seen && gone > .78 && el.classList.contains("slides")); }
YK.strip = function (said, q) {
if (said + " " + q === was) return; was = said + " " + q; gone = q;
var on = el.classList.contains("slides"); el.classList.toggle("plays", on);
var say = Math.max(.12, said), img = Math.max(0, Math.min(1, (q - .03) / .37));
part(words, say); part(pics, img); wave.style.clipPath = on ? "inset(-10% " + ((1 - say) * 100).toFixed(1) + "% -10% 0)" : "";
told(steps, on && seen ? q < .06 ? 0 : q < .74 ? 1 : 2 : -1); runs();
};
var bar = el.querySelector(".mo-bar i"); bar.addEventListener("animationiteration", function () { part(subs, 0); });
var tick = 0; function speak() { tick = 0; if (!el.classList.contains("runs") || !YK.motionOn()) return; var w = bar.getBoundingClientRect().width / (bar.parentNode.getBoundingClientRect().width || 1); part(subs, Math.min(1, w * 1.6 + .05)); tick = setTimeout(speak, 200); }
new MutationObserver(function () { if (!tick) speak(); }).observe(el, { attributes: true, attributeFilter: ["class"] });
YK.inView(el, function () { seen = true; runs(); }, function () { seen = false; runs(); told(steps, -1); }, { threshold: .2 });
YK.inView(el, function () { all("img", el).forEach(function (i) { i.loading = "eager"; }); }, null, { rootMargin: "120% 0px", threshold: 0 });
});
YK.figure = function (doc, into, what) {
var fig = doc.querySelector(what || ".ex-pics, .ex"), css = doc.querySelector('link[rel="stylesheet"]'); if (!fig || !css) return Promise.reject(0);
var box = document.createElement("section"), root = box.attachShadow({ mode: "open" }), link = document.createElement("link"), mine = document.createElement("style"), wrap = document.createElement("div");
link.rel = "stylesheet"; link.href = css.getAttribute("href");
mine.textContent = ":host{display:block}.c-film{width:auto;margin:0;padding:0}.fm-stage{margin:0;padding:8px 0;border-radius:0;background:none}.ex-body{padding:0;border-radius:0;background:none}.ex-pics{justify-content:flex-start;overflow:visible;margin:0;padding:0}.ex-pic:not(.is-phone){flex:0 1 var(--w)}.ex-shot{background:none;border-radius:10px}.chat li{background:var(--bubble)}.chat .c-user{background:var(--bubble-me)}.chat .c-note{background:none}@media(max-width:600px){.ex-pics:has(>:nth-child(2)){flex-wrap:wrap}.ex-pics>.ex-pic{width:100%;flex:1 1 100%}}";
fig = document.importNode(fig, true); all("img", fig).forEach(function (i) { i.loading = "eager"; });
wrap.hidden = true;
wrap.appendChild(fig); root.appendChild(link); root.appendChild(mine); root.appendChild(wrap); into.appendChild(box);
return new Promise(function (ok, no) { link.onload = ok; link.onerror = no; }).then(function () { wrap.hidden = false; return box; });
};
})();
});
YK.task(function () {
(function () {
"use strict";
var YK = window.YK;
YK.film = function (root) {
[].forEach.call(root.querySelectorAll(".c-film"), function (sec) {
var box = sec.querySelector(".fm-box"), v = box.querySelector("video"), rows = [].slice.call(sec.querySelectorAll(".fm-marks li")), big = document.createElement("button");
function go(at) {
big.hidden = true; v.controls = true;
if (at !== undefined) { if (v.readyState) v.currentTime = at; else v.addEventListener("loadedmetadata", function () { v.currentTime = at; }, { once: true }); }
var p = v.play(); if (p) p.catch(function () {});
}
function light() { var now = -1; if (!v.ended && (v.currentTime || !v.paused)) rows.forEach(function (li, i) { if (v.currentTime >= li.dataset.at - .05) now = i; }); rows.forEach(function (li, i) { li.classList.toggle("on", i === now); }); }
big.type = "button"; big.className = "fm-play"; big.setAttribute("aria-label", box.dataset.play);
big.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.2v13.6L19 12z"/></svg>';
big.addEventListener("click", function () { go(); v.focus({ preventScroll: true }); });
v.controls = false; box.appendChild(big);
rows.forEach(function (li) {
var b = document.createElement("button"); b.type = "button"; while (li.firstChild) b.appendChild(li.firstChild); li.appendChild(b);
b.addEventListener("click", function () { go(+li.dataset.at); });
});
["timeupdate", "play", "seeked"].forEach(function (n) { v.addEventListener(n, light); });
v.addEventListener("ended", function () { light(); v.controls = false; big.hidden = false; v.load(); });
YK.inView(v, null, function () { v.pause(); }, { threshold: .1 });
});
};
YK.film(document);
})();
});
YK.task(function () {
(function () {
"use strict";
var EASE = "cubic-bezier(.23,1,.32,1)", SIZES = "(min-width: 1201px) 1072px, 92vw", root = document.documentElement;
function all(sel, el) { return [].slice.call((el || document).querySelectorAll(sel)); }
var follow = [], asked = 0;
function tick() { asked = 0; follow.forEach(function (fn) { fn(); }); }
function wake() { if (!asked) asked = requestAnimationFrame(tick); }
window.addEventListener("scroll", wake, { passive: true });
YK.task(function () {
var route = document.querySelector(".route"), rt = route && route.querySelector(".rt"); if (!rt) return;
var NS = "http://www.w3.org/2000/svg", arts = all(".p", route), wide = window.matchMedia("(min-width: 1101px)");
var scenes = arts.map(function (a) { return a.querySelector(".sce"); });
function line() { var s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path"); s.appendChild(p); return s; }
var faint = line(), cut = document.createElement("div"), bright = line(), lamp = document.createElement("i");
cut.className = "rt-cut"; lamp.className = "rt-light"; cut.appendChild(bright); rt.appendChild(faint); rt.appendChild(cut); rt.appendChild(lamp);
var parts = [], ends = [], doors = [], H = 0, last = 0, y = 0, goal = 0, raf = 0, near = false, then = 0;
function way(a, b, start, bend, side) {
var r = side ? Math.min(44, b[1] - bend) : 0, x = b[0] + side * 46, end = b[1] - r, c = [], h = (bend - start) * .55;
if (Math.abs(x - a[0]) > 1) { if (start > a[1]) c.push([a, a, [a[0], start], [a[0], start]]); c.push([[a[0], start], [a[0], start + h], [x, bend - h], [x, bend]]); } else bend = a[1];
if (end > bend) c.push([[x, bend], [x, bend], [x, end], [x, end]]);
if (side) c.push([[x, end], [x, b[1]], [b[0] + side * 20, b[1]], b]);
return c;
}
function build() {
var box = route.getBoundingClientRect(), W = box.width; H = box.height; if (!W) return;
function mid(e) { var r = e.getBoundingClientRect(); return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2]; }
function rect(e) { var r = e.getBoundingClientRect(); return { l: r.left - box.left, t: r.top - box.top, b: r.bottom - box.top, w: r.width, h: r.height }; }
var from = mid(route.querySelector(".rt-word .rt-dot")), stop = mid(route.querySelector(".rt-end .rt-dot")), film = scenes[1], was = film.style.scale, low = from[1]; film.style.scale = "";
parts = []; ends = []; doors = []; var put = [];
arts.forEach(function (a, i) {
var d = mid(a.querySelector(".disc")), s = rect(scenes[i]), c = rect(a.querySelector(".p-copy")), side = 0, door = d;
if (wide.matches) { side = i === 0 || i === 2 ? -1 : i === 3 ? 1 : 0; parts.push(way(from, d, low, i ? Math.min(c.t, s.t, d[1]) - (side ? 0 : 8) : from[1], side)); from = [mid(a.querySelector(".rt-out"))[0], s.b]; low = rect(a).b; }
else { door = [d[0], s.t]; parts.push([[from, from, d, d], [d, d, door, door]]); from = [d[0], s.b]; }
ends.push(d[1]); doors.push(door[1]);
put.push(function () { scenes[i].style.setProperty("--fx", Math.round(door[0] - s.l) + "px"); scenes[i].style.setProperty("--fy", Math.round(door[1] - s.t) + "px"); });
});
parts.push(way(from, stop, from[1], stop[1], 0)); last = stop[1]; film.style.scale = was; put.forEach(function (fn) { fn(); });
var path = parts.map(function (p) { return "M" + p[0][0].map(Math.round).join(" ") + p.map(function (c) { return "C" + [c[1], c[2], c[3]].map(function (q) { return q.map(function (v) { return Math.round(v * 10) / 10; }).join(" "); }).join(" "); }).join(""); }).join("");
[faint, bright].forEach(function (s) { s.setAttribute("width", W); s.setAttribute("height", H); s.firstChild.setAttribute("d", path); });
parts = parts.map(function (p) {
var xs = []; p.forEach(function (c) { for (var k = 0; k <= 30; k++) { var t = k / 30, u = 1 - t, m = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; xs.push([m[0] * c[0][1] + m[1] * c[1][1] + m[2] * c[2][1] + m[3] * c[3][1], m[0] * c[0][0] + m[1] * c[1][0] + m[2] * c[2][0] + m[3] * c[3][0]]); } }); return xs;
});
aim(box.top); y = goal; draw(true);
}
function at(xs, v) {
var lo = 0, hi = xs.length - 1; if (v <= xs[0][0]) return xs[0][1]; if (v >= xs[hi][0]) return xs[hi][1];
while (hi - lo > 1) { var m = (lo + hi) >> 1; if (xs[m][0] <= v) lo = m; else hi = m; }
var a = xs[lo], b = xs[hi]; return b[0] === a[0] ? a[1] : a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0]);
}
function aim(top) {
goal = YK.reduce.matches || root.classList.contains("motion-off") ? last : Math.max(parts[0][0][0] || parts[0][0][1], Math.min(last, window.innerHeight * .62 - (top === undefined ? route.getBoundingClientRect().top : top)));
}
function light(i, still) {
var s = scenes[i]; if (s.classList.contains("lit")) return;
var r = s.getBoundingClientRect(), seen = !still && YK.motionOn() && r.bottom > 0 && r.top < window.innerHeight;
if (seen) YK.grains(s).burst(parseFloat(s.style.getPropertyValue("--fx")), parseFloat(s.style.getPropertyValue("--fy"))); else s.classList.add("full");
s.classList.add("lit"); s.dispatchEvent(new Event("lit"));
if (seen) setTimeout(function () { s.classList.add("full"); }, 900);
}
function draw(still) {
cut.style.transform = "translateY(" + (y - H).toFixed(1) + "px)"; bright.style.transform = "translateY(" + (H - y).toFixed(1) + "px)";
var k = 0; while (k < parts.length - 1 && y >= parts[k][parts[k].length - 1][0]) k++;
var p = parts[k], inside = y < p[0][0];
rt.classList.toggle("inside", inside && k > 0); rt.classList.toggle("done", y > last - 2);
if (!inside) lamp.style.transform = "translate(" + at(p, y).toFixed(1) + "px," + y.toFixed(1) + "px)";
arts.forEach(function (a, i) { a.classList.toggle("on", y >= ends[i] - 2); if (y >= doors[i] - 2) light(i, still === true && !YK.motionOn()); });
}
function step(t) {
raf = 0; y += (goal - y) * (1 - Math.exp(-Math.min(120, then ? t - then : 16) / 90)); then = t; if (Math.abs(goal - y) < .4) y = goal;
draw(); if (y !== goal && !document.hidden) raf = requestAnimationFrame(step);
}
function go() {
if (!parts.length || !near) return;
aim(); if (!YK.motionOn()) { y = goal; draw(); } else if (y !== goal && !raf) { then = 0; raf = requestAnimationFrame(step); }
}
route.classList.add("goes"); build(); follow.push(go);
YK.inView(route, function () { near = true; go(); }, function () { aim(); y = goal; draw(); near = false; }, { rootMargin: "200px 0px" });
YK.onMotion(function () { if (!document.hidden) { aim(); y = goal; draw(); } });
var again = YK.debounce(function () { if (!document.querySelector(".pj[open]")) build(); }, 60);
if ("ResizeObserver" in window) new ResizeObserver(again).observe(route); else window.addEventListener("resize", again);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);
});
YK.task(function () {
var film = document.querySelector(".film"), strip = document.querySelector(".movie"), track = strip && strip.querySelector(".mo-track"); if (!film || !strip) return;
var deep = all("[data-deep]").map(function (e) { return { e: e, by: +e.dataset.deep, of: e.closest(".sce") }; }), boxes = [], long = 0, on = false, s = 0, raf = 0, then = 0;
function place(e) { var r = e.getBoundingClientRect(); return [r.top + window.scrollY, r.height]; }
function clamp(v) { return Math.max(0, Math.min(1, v)); }
function measure() {
on = YK.motionOn(); strip.classList.toggle("slides", !(YK.reduce.matches || root.classList.contains("motion-off")));
film.style.scale = ""; boxes = deep.map(function (d) { return place(d.of); }).concat([place(film), place(strip)]); long = Math.max(0, track.offsetWidth - strip.clientWidth);
s = window.scrollY; draw();
}
function draw() {
var h = window.innerHeight, off = YK.reduce.matches || root.classList.contains("motion-off");
deep.forEach(function (d, i) { var b = boxes[i], p = (b[0] + b[1] / 2 - s - h / 2) / h; if (Math.abs(p) < 1.2) d.e.style.translate = off ? "" : "0 " + (Math.max(-1, Math.min(1, p)) * d.by).toFixed(1) + "px"; });
var f = boxes[deep.length], m = boxes[deep.length + 1], g = clamp((h - (f[0] - s)) / (h * .55));
if (g < 1 && !off) film.style.scale = (.86 + .14 * g).toFixed(4); else if (film.style.scale) film.style.scale = "";
var from = Math.min(h * .92, h * .62 + m[1] / 2), q = clamp((from - (m[0] + m[1] / 2 - s)) / (from - h * .26)), go = clamp((q - .3) / .7); go = go < .2 ? go * go / .36 : (go - .1) / .9;
track.style.transform = off ? "" : "translateX(" + (-go * long).toFixed(1) + "px)";
if (YK.strip) YK.strip(off ? 1 : clamp(q / .26), off ? 1 : go);
}
function step(t) {
raf = 0; var to = window.scrollY; s += (to - s) * (1 - Math.exp(-Math.min(120, then ? t - then : 16) / 70)); then = t; if (Math.abs(to - s) < .4) s = to;
draw(); if (s !== to && !document.hidden) raf = requestAnimationFrame(step);
}
function close() { var a = boxes[0], z = boxes[boxes.length - 1], h = window.innerHeight; return window.scrollY + 2 * h > a[0] && window.scrollY - h < z[0] + z[1]; }
measure();
follow.push(function () { if (YK.reduce.matches || root.classList.contains("motion-off")) return; if (!close()) { s = window.scrollY; return; } if (!raf) { then = 0; raf = requestAnimationFrame(step); } });
YK.onMotion(function () { if (!document.hidden) measure(); });
var again = YK.debounce(measure, 80);
if ("ResizeObserver" in window) { var ro = new ResizeObserver(again); ro.observe(document.body); } window.addEventListener("resize", again);
});
YK.task(function () {
var pj = document.querySelector(".pj"); if (!pj || !pj.showModal) return;
var back = pj.querySelector(".pj-back"), skin = pj.querySelector(".pj-skin"), box = pj.querySelector(".pj-box"), title = pj.querySelector("h2"), one = pj.querySelector(".pj-one"), pic = pj.querySelector(".pj-pic"), inner = pj.querySelector(".pj-in"), x = pj.querySelector(".pj-x");
var say = pj.dataset, now = null, runs = [], pushed = false, fly = null, small = window.matchMedia("(max-width: 600px)");
var shot = null, gone = null, covers = {}, safe = 0, wait = 0, pulled = false;
function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
function text(e) { return e ? e.textContent.trim() : ""; }
function linkOf(slug) { return document.querySelector('.p-open[data-open="' + slug + '"]') || (YK.listRow && YK.listRow(slug) || document.createElement("i")).querySelector("a"); }
function cover(card) {
var t = card && card.querySelector("template"), img = card && (t ? t.content : card).querySelector(".mini img, img");
pic.textContent = ""; pic.sc = pic.tpl = null; pic.hidden = !img; if (!img) return;
var row = (t && covers[card.dataset.card] || img).currentSrc; img = document.importNode(img, true); img.decoding = "sync"; if (row) img.style.background = 'url("' + row + '") center / cover';
img.alt = img.alt || ""; img.loading = "eager"; img.sizes = SIZES; pic.appendChild(img);
}
function fetchCover(card) {
var t = card.querySelector("template"), slug = card.dataset.card; if (!t || covers[slug] || navigator.connection && navigator.connection.saveData) return;
var img = covers[slug] = document.importNode(t.content.querySelector("img"), true); img.loading = "eager"; img.sizes = SIZES; img.decode().catch(function () {});
}
function fill(html, slug, href) {
var doc = new DOMParser().parseFromString(html, "text/html"), three = all(".c-three > div p", doc), steps = all(".flow > li", doc), nums = all(".c-nums dl > div", doc), links = all(".c-links a, .c-more a", doc), stack = doc.querySelector(".c-facts > div:nth-child(4) dd");
if (now !== slug) return;
one.textContent = text(doc.querySelector(".c-lead")) || one.textContent;
var tpl = doc.querySelector("template[data-scene]");
var f = document.createDocumentFragment(), two = el("div", nums.length ? "pj-two" : "pj-two none"), left = el("div"), dl = el("dl", "pj-num");
[[say.task, three[0]], [say.result, three[2]]].forEach(function (s) { var d = el("div"); d.appendChild(el("h3", "", s[0])); d.appendChild(el("p", "", text(s[1]))); left.appendChild(d); });
nums.slice(0, 3).forEach(function (n) { var d = el("div"); d.appendChild(el("dt", "", text(n.querySelector("dt")))); d.appendChild(el("dd", "", text(n.querySelector("dd span")))); dl.appendChild(d); });
two.appendChild(left); if (nums.length) two.appendChild(dl); f.appendChild(two);
if (doc.querySelector(".c-film")) {
var reel = el("div", "pj-reel"); f.appendChild(reel); YK.figure(doc, reel, ".c-film").then(function (b) { YK.film(b.shadowRoot); }, function () { reel.remove(); });
}
var said = doc.querySelector(".c-voices");
if (said) { var vo = el("div", "pj-voices"); vo.appendChild(el("h3", "", text(said.querySelector("h2")))); all("ul, .vo-from, a", said).forEach(function (e) { vo.appendChild(document.importNode(e, true)); }); f.appendChild(vo); }
if (steps.length) {
var flow = el("div", "pj-flow"), ol = el("ol"); ol.style.setProperty("--n", steps.length);
flow.appendChild(el("h3", "", say.flow));
steps.forEach(function (s) { var li = el("li"); li.appendChild(el("h4", "", text(s.querySelector("h3")))); all("p", s).forEach(function (p) { li.appendChild(el("p", p.className, text(p))); }); ol.appendChild(li); });
flow.appendChild(ol); f.appendChild(flow);
}
var fig = el("div", "pj-fig"), foot = el("div", "pj-foot"), built = el("div"), ls = el("div", "pj-links");
f.appendChild(fig);
built.appendChild(el("h3", "", say.built)); built.appendChild(el("p", "", text(three[1]))); if (stack) built.appendChild(el("p", "pj-stack", text(stack)));
links.sort(function (a, b) { return !!a.querySelector("img") - !!b.querySelector("img"); }).forEach(function (a, i) {
var mark = a.querySelector("img") && document.querySelector(".p-store .mark");
a = document.importNode(mark || a, true); a.className = a.querySelector("img") ? "mark is-mark" : i ? "link" : "btn btn-light"; ls.appendChild(a);
});
var page = el("a", links.length ? "link" : "btn btn-line", say.page); page.href = href; ls.insertBefore(page, ls.querySelector(".is-mark"));
foot.appendChild(built); foot.appendChild(ls); f.appendChild(foot);
inner.textContent = ""; inner.appendChild(f); inner.removeAttribute("aria-busy");
YK.figure(doc, fig).then(function (b) {
all(".ex-pic", b.shadowRoot).forEach(function (p) { var i = p.querySelector("img, video"), w = i && i.getAttribute("width"), h = i && i.getAttribute("height"); if (w && h) p.style.maxWidth = Math.round(600 * w / h) + "px"; });
all("video", b.shadowRoot).forEach(function (v) { v.src = v.dataset.src; YK.inView(v, function () { if (YK.motionOn()) { var p = v.play(); if (p) p.catch(function () {}); } }, function () { v.pause(); }); });
}, function () { fig.remove(); });
if (tpl && !pic.hidden) { pic.tpl = tpl; play(1100); } aim();
if (YK.motionOn() && inner.animate) {
two.animate([{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: EASE });
all(".pj-flow li", inner).forEach(function (li, i) { li.animate([{ opacity: .15 }, { opacity: 1 }], { duration: 360, delay: 500 + i * 190, fill: "backwards" }); });
}
}
function play(ms) { clearTimeout(wait); wait = setTimeout(function () { if (now && !closing && !runs.length && pic.tpl) YK.scene(pic, pic.tpl); }, ms); }
function places(link) {
var card = link.closest("[data-card]"), name = card.querySelector("h3, b"), c = card.getBoundingClientRect(), pad = card.matches("li") ? 0 : small.matches ? 10 : 24, s = skin.getBoundingClientRect(), t = title.getBoundingClientRect(), n = name.getBoundingClientRect();
if (!c.width || c.bottom < 0 || c.top > window.innerHeight) c = null;
return { card: card, seen: !!c, cut: c && [c.top - pad - s.top, s.right - c.right - pad, s.bottom - c.bottom - pad, c.left - pad - s.left], skin: c ? "translate(" + (c.left - pad - s.left) + "px," + (c.top - pad - s.top) + "px) scale(" + (c.width + 2 * pad) / s.width + "," + (c.height + 2 * pad) / s.height + ")" : "translate(" + s.width * .03 + "px," + s.height * .03 + "px) scale(.94)",
name: "translate(" + (n.left - t.left) + "px," + (n.top - t.top) + "px) scale(" + parseFloat(getComputedStyle(name).fontSize) / parseFloat(getComputedStyle(title).fontSize) + ")" };
}
function lock(on) {
var bar = window.innerWidth - root.clientWidth;
if (on) { root.style.setProperty("scrollbar-gutter", bar > 0 ? "stable" : ""); root.style.overflow = "hidden"; } else { root.style.overflow = ""; root.style.removeProperty("scrollbar-gutter"); }
}
function stage(card) { return card.closest(".route, .list .shell"); }
function stepBack(card, on) {
var s = stage(card); if (!s || small.matches || !YK.motionOn() && on) return;
if (on) { var r = s.getBoundingClientRect(); s.style.transformOrigin = "50% " + (window.innerHeight / 2 - r.top) + "px"; s.classList.add("stood-back"); s.getBoundingClientRect(); s.classList.add("stands-back"); }
else { s.classList.remove("stands-back"); setTimeout(function () { if (!pj.open) { s.classList.remove("stood-back"); s.style.transformOrigin = ""; } }, 420); }
}
function corners(e, r, v) {
var c = parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0, l = v.l > r.left + .5, t = v.t > r.top + .5, b = v.t + v.h < r.bottom - .5, s = v.l + v.w < r.right - .5;
return [t || l ? 0 : c, t || s ? 0 : c, b || s ? 0 : c, b || l ? 0 : c];
}
function startOf(link) {
var card = link.closest("[data-card]"), li = card.matches("li"), e = li ? YK.listPic && YK.listPic(card) : card.closest(".p").querySelector(".sce"), img = li ? card.querySelector("img") : covers[card.dataset.card];
if (!e || pic.hidden || !img || !img.complete || !img.naturalWidth) return null;
var r = e.getBoundingClientRect(), v = YK.sight(r), w = Math.max(r.width, r.height * 1.6), box = li && e === card.big || e.matches(".mini") ? e : card.big;
if (li ? v.w * v.h < r.width * r.height * .3 : v.w < 60 || v.h < 60) return null;
return { el: e, soft: !li || box !== e && !!box && !!(box.sc && box.sc.runs || box.getAnimations().length), box: li && box, f: { l: r.left + (r.width - w) / 2, t: r.top + (r.height - w / 1.6) / 2, w: w }, v: v, r: corners(e, r, v) };
}
function goal() {
var r = pic.getBoundingClientRect(), b = box.getBoundingClientRect(), v = YK.sight(r, b.top, b.bottom);
return { f: { l: r.left, t: r.top, w: r.width }, v: v, r: corners(pic, r, v), whole: r.top > b.top - .5 && v.h > 60 };
}
function way(a, b, w, out) {
var fr = [], n = 16;
function mix(p, q, k) { return p + (q - p) * k; }
for (var i = 0; i <= n; i++) {
var k = out ? 1 - i / n : i / n, f = {}, v = {}; ["l", "t", "w"].forEach(function (c) { f[c] = mix(a.f[c], b.f[c], k); }); ["l", "t", "w", "h"].forEach(function (c) { v[c] = mix(a.v[c], b.v[c], k); });
var s = f.w / w, cut = [v.t - f.t, f.l + f.w - v.l - v.w, f.t + f.w / 1.6 - v.t - v.h, v.l - f.l];
fr.push({ offset: i / n, transform: "translate(" + f.l.toFixed(2) + "px," + f.t.toFixed(2) + "px) scale(" + s.toFixed(5) + ")", clipPath: "inset(" + cut.map(function (c) { return Math.max(0, c / s).toFixed(2) + "px"; }).join(" ") + " round " + a.r.map(function (c, j) { return (mix(c, b.r[j], k) / s).toFixed(2) + "px"; }).join(" ") + ")" });
}
return fr;
}
function aim() {
if (!shot || closing) return;
var b = goal(); shot.style.width = b.f.w + "px"; shot.run.effect.setKeyframes(way(shot.from, b, b.f.w, shot.out));
}
function empty(a) { if (gone && (!a || gone !== a.el)) { gone.classList.remove("went"); gone = null; } if (a) { gone = a.el; gone.classList.add("went"); } }
var from = null;
function open(slug, link, still) {
if (now === slug && (!closing || turn())) return;
if (closing) finish();
now = slug; from = link;
var card = link.closest("[data-card]"), name = card.querySelector("h3, b");
title.textContent = name.textContent; one.textContent = text(card.querySelector(".one, .say")); cover(card); inner.textContent = ""; inner.setAttribute("aria-busy", "true"); inner.appendChild(el("p", "", say.wait));
lock(true); pj.showModal(); box.scrollTop = 0; x.focus({ preventScroll: true });
YK.page(link.href).then(function (html) { fill(html, slug, link.href); }, function () { if (now === slug) location.href = link.href; });
var at = places(link), a = YK.motionOn() && skin.animate && goal().whole ? startOf(link) : null;
if (at.seen) card.classList.add("out");
if (still || !YK.motionOn() || !skin.animate) { empty(a); return; }
grow(at, a, false); stepBack(card, true);
}
function grow(at, a, out) {
var b = a && goal(), playing = out && a && pic.sc && pic.sc.runs, hold = playing ? 70 : 0, ms = out ? 400 : 560, all = ms + hold, o = { duration: ms, delay: hold, easing: EASE, fill: "both" };
if (playing) YK.sceneEnd(pic);
function run(e, fr) { return e.animate(out ? fr.slice().reverse() : fr, o); }
function line(e, fr) { return e.animate(fr.map(function (f) { return { opacity: f[1], offset: f[0] }; }), { duration: all, fill: "both" }); }
runs = [run(back, [{ opacity: 0 }, { opacity: 1 }]), run(skin, [{ transform: at.skin, opacity: at.seen ? 1 : 0 }, { transform: "none", opacity: 1 }]), out ? line(box, [[0, 1], [hold / all, 1], [(hold + 90) / all, 0], [1, 0]]) : box.animate([{ opacity: 0 }, { opacity: 0, offset: .86 }, { opacity: 1 }], o)];
if (out && at.seen) runs.push(run(box, [{ clipPath: "inset(" + at.cut.map(function (c) { return c.toFixed(1) + "px"; }).join(" ") + " round 24px)" }, { clipPath: "inset(0 round 24px)" }]));
if (a) {
shot = el("div", "pj-shot"); shot.setAttribute("aria-hidden", "true"); shot.appendChild(pic.querySelector("img").cloneNode()); shot.from = a; shot.out = out; shot.style.width = b.f.w + "px"; pj.appendChild(shot);
runs.push(shot.run = shot.animate(way(a, b, b.f.w, out), o)); empty(a);
if (a.box) YK.sceneEnd(a.box);
if (playing) runs.push(line(pic, [[0, 1], [hold / all, 1], [hold / all, 0], [1, 0]])); else runs.push(line(pic, [[0, 0], [1, 0]]));
if (playing || a.soft) runs.push(line(shot, out ? [[0, playing ? 0 : 1], [hold / all, 1]].concat(a.soft ? [[.72, 1], [1, 0]] : [[1, 1]]) : [[0, 0], [.2, 1], [1, 1]]));
if (a.soft) runs.push(line(a.el, out ? [[0, 0], [.5, 0], [.74, 1], [1, 1]] : [[0, 1], [.06, 1], [.24, 0], [1, 0]]));
} else if (gone) runs.push(line(gone, [[0, 0], [.4, 0], [1, 1]]));
if (at.seen) {
var t = title.getBoundingClientRect(), cs = getComputedStyle(title);
fly = el("p", "pj-fly", title.textContent); fly.style.cssText = "left:" + t.left + "px;top:" + t.top + "px;font-size:" + cs.fontSize + (t.height > parseFloat(cs.fontSize) * 1.6 ? ";white-space:normal;text-wrap:balance;width:" + t.width + "px" : ""); pj.appendChild(fly); title.style.opacity = 0;
runs.push(run(fly, [{ transform: at.name }, { transform: "none" }]));
}
runs[1].onfinish = function () { if (closing) finish(); else land(); };
}
function land() {
if (fly) fly.remove(); if (shot) shot.remove(); fly = shot = null; title.style.opacity = ""; runs.forEach(function (a) { a.cancel(); }); runs = [];
if (!closing && pic.tpl) play(540);
}
function turn() {
if (!runs.length || pulled) return false;
var t = runs[1], left = t.playbackRate > 0 ? t.currentTime : t.effect.getComputedTiming().endTime - t.currentTime, rate = (t.playbackRate > 0 ? -1 : 1) * Math.max(.5, Math.min(1.4, left / 160));
closing = !closing; clearTimeout(safe); if (closing) guard(); else { var s = stage(from.closest("[data-card]")); if (s && s.classList.contains("stood-back")) s.classList.add("stands-back"); }
runs.forEach(function (a) { if (a.updatePlaybackRate) a.updatePlaybackRate(rate); else a.reverse(); }); return true;
}
function guard() { clearTimeout(safe); safe = setTimeout(function () { if (closing) finish(); }, 1200); }
var closing = false;
function finish() {
land(); closing = pulled = false; clearTimeout(safe); clearTimeout(wait); empty(); lock(false); if (pj.open) pj.close();
all("[data-card].out").forEach(function (c) { c.classList.remove("out"); });
box.style.transform = skin.style.transform = "";
inner.textContent = ""; YK.sceneEnd(pic); cover(); now = null;
if (from) from.focus({ preventScroll: true });
}
function shut(way) {
if (!now || closing) return;
var card = from.closest("[data-card]"), s = stage(card), moving = YK.motionOn() && skin.animate, at, a;
if (moving && turn()) { stepBack(card, false); return; }
closing = true;
if (moving && !way) {
var stood = s && s.classList.contains("stands-back"); if (stood) { s.style.transition = "none"; s.classList.remove("stands-back"); }
at = places(from); at.seen = at.seen && title.getBoundingClientRect().top >= box.getBoundingClientRect().top; a = goal().whole ? startOf(from) : null;
if (stood) { s.classList.add("stands-back"); s.getBoundingClientRect(); s.style.transition = ""; }
}
stepBack(card, false); if (!moving) { finish(); return; }
guard();
if (way) {
pulled = true;
var h = window.innerHeight, o = { duration: 260, easing: "cubic-bezier(.4,0,.7,.4)", fill: "both" };
runs = [back.animate([{ opacity: 0 }], o)].concat([skin, box].map(function (e) { return e.animate([{ transform: "translateY(" + way + "px)" }, { transform: "translateY(" + h + "px)" }], o); }));
runs[1].onfinish = finish; return;
}
grow(at, a, true);
}
function address(slug) { var u = new URL(location.href); if (slug) u.searchParams.set("project", slug); else u.searchParams.delete("project"); return u.pathname + u.search + u.hash; }
function leave(way) {
if (!now || closing) return;
shut(way);
if (pushed) { pushed = false; away = performance.now(); history.back(); } else history.replaceState(history.state, "", address(""));
}
var away = 0, next = null;
function enter(link) {
if (away && performance.now() - away < 1500) { next = link; return; }
away = 0; open(link.dataset.open, link); if (now) { history.pushState({ project: now }, "", address(now)); pushed = true; }
}
window.addEventListener("popstate", function () {
var slug = new URLSearchParams(location.search).get("project"), link = slug && linkOf(slug), then = next; away = 0; next = null;
if (link && (slug !== now || closing)) { pushed = !!(history.state && history.state.project); open(slug, link); } else if (!slug && now && !closing) { pushed = false; shut(); }
if (then && !slug) enter(then);
});
document.addEventListener("click", function (e) {
if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !e.target.closest) return;
var link = e.target.closest("a[data-open]");
if (!link && !e.target.closest("a, button") && String(getSelection()) === "") { var card = e.target.closest(".p-copy, .deal, .exam, .movie"); link = card && card.closest(".p").querySelector(".p-open"); }
if (link) { e.preventDefault(); enter(link); }
});
["pointerover", "focusin", "touchstart"].forEach(function (n) { document.addEventListener(n, function (e) { var c = e.target.closest && e.target.closest("[data-card]"), a = c && (c.querySelector("a[data-open]")); if (c) fetchCover(c); if (a) YK.page(a.href).catch(function () {}); }, { passive: true }); });
all(".p-copy[data-card]").forEach(function (c) { YK.inView(c.closest(".p"), function () { fetchCover(c); }, null, { rootMargin: "0px" }); });
pj.addEventListener("click", function (e) {
if (!closing || pulled || !runs.length) return;
if ([from.closest("[data-card]"), gone].some(function (b) { var r = b && b.getBoundingClientRect(); return r && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; })) { e.stopPropagation(); enter(from); }
}, true);
x.addEventListener("click", function () { leave(); });
back.addEventListener("click", function () { leave(); });
pj.addEventListener("cancel", function (e) { e.preventDefault(); leave(); });
pj.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); leave(); } });
pj.addEventListener("close", function () { if (now && !closing && !pj.open) {
stepBack(from.closest("[data-card]"), false); finish(); } });
YK.onMotion(function (yes) { if (!yes) YK.sceneEnd(pic); if (!yes && runs.length) { if (closing) finish(); else land(); } });
var wide = window.innerWidth;
window.addEventListener("resize", function () { if (wide === window.innerWidth) return; wide = window.innerWidth; if (runs.length) { if (closing) finish(); else land(); } });
var inList = YK.picOf;
YK.picOf = function (slug, leaving, was) {
if (!now) return inList ? inList(slug, leaving, was) : null; if (now !== slug || closing || pic.hidden) return null;
if (leaving && pic.sc) { YK.sceneEnd(pic); pic.sc.style.display = "none"; }
return { el: pic, low: box.getBoundingClientRect().bottom };
};
var y0 = 0, pull = 0, t0 = 0, drag = false;
function move(v) { box.style.transform = skin.style.transform = v ? "translateY(" + v + "px)" : ""; back.style.opacity = v ? Math.max(.2, 1 - v / window.innerHeight) : ""; }
box.addEventListener("touchstart", function (e) { drag = small.matches && e.touches.length === 1 && !runs.length && box.scrollTop <= 0; y0 = e.touches[0].clientY; t0 = e.timeStamp; pull = 0; }, { passive: true });
box.addEventListener("touchmove", function (e) {
if (!drag) return;
var by = e.touches[0].clientY - y0;
if (by <= 0 && !pull) { if (by < -6) drag = false; return; }
e.preventDefault(); pull = Math.max(0, by); move(pull);
}, { passive: false });
function drop(e) {
if (!drag) return; drag = false;
var way = pull; pull = 0; if (!way) return;
if (way > 120 || way > 36 && way / (e.timeStamp - t0) > .6) { move(0); leave(way); return; }
move(0); if (YK.motionOn()) [skin, box].forEach(function (s) { s.animate([{ transform: "translateY(" + way + "px)" }, { transform: "none" }], { duration: 260, easing: EASE }); });
}
box.addEventListener("touchend", drop); box.addEventListener("touchcancel", drop);
var first = YK.params.get("project"), link = first && linkOf(first);
if (link) { link.closest("[data-card]").scrollIntoView({ block: "center", behavior: "instant" }); open(first, link, true); }
});
})();
});
YK.task(function () {
(function () {
"use strict";
YK.lamp = function (stage, frame, lamp, free) {
var all = [].concat(lamp), held = false, x = 0, y = 0, tx = 0, ty = 0, raf = 0, last = 0, off = 0, lit = false;
function move(t) {
raf = 0; var k = 1 - Math.pow(.86, last ? Math.min(4, (t - last) / 16.7) : 1); last = t;
x += (tx - x) * k; y += (ty - y) * k;
var r = all[0].offsetWidth / 2, to = "translate(" + (x - r).toFixed(1) + "px," + (y - r).toFixed(1) + "px)", back = "translate(" + (r - x).toFixed(1) + "px," + (r - y).toFixed(1) + "px)";
all.forEach(function (l) { l.style.transform = to; l.firstElementChild.style.transform = back; });
if (Math.abs(tx - x) + Math.abs(ty - y) > .4) raf = requestAnimationFrame(move);
}
function light(cx, cy) {
var r = frame.getBoundingClientRect(); clearTimeout(off);
if (!free(cx, r)) { dark(); return; }
held = true; aim(cx - r.left, cy - r.top);
}
function aim(ax, ay) {
tx = ax; ty = ay;
if (!lit) { lit = true; all.forEach(function (l) { l.classList.add("on"); }); if (getComputedStyle(all[0]).opacity < .05) { x = tx; y = ty; } }
if (!raf) { last = 0; raf = requestAnimationFrame(move); }
}
function dark() { held = lit = false; all.forEach(function (l) { l.classList.remove("on"); }); }
dark.walk = function (ax, ay) { if (!held) aim(ax, ay); };
stage.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") light(e.clientX, e.clientY); }, { passive: true });
stage.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") dark(); });
function finger(e) { var t = e.touches[0]; if (t && !(e.target.closest && e.target.closest("button, input, textarea, a"))) light(t.clientX, t.clientY - 24); }
stage.addEventListener("touchstart", finger, { passive: true }); stage.addEventListener("touchmove", finger, { passive: true });
["touchend", "touchcancel"].forEach(function (n) { stage.addEventListener(n, function () { clearTimeout(off); off = setTimeout(dark, 1200); }, { passive: true }); });
return dark;
};
var sec = document.getElementById("rules"), stage = sec && sec.querySelector(".stage"), sc = sec && sec.querySelector(".sc"); if (!sc) return;
var root = document.documentElement, low = window.matchMedia("(min-height: 560px)"), melt = sec.querySelector(".melt"), list = sec.querySelector("ul"), rules = [].slice.call(list.children);
var hold = Math.min(3, Math.max(0, parseInt(YK.params.get("rule"), 10) || 0)), one = function (q) { return sc.querySelector(q); };
var alone = window.matchMedia("(hover: none)"), stroll = 0, mid = 0, wide = 0, high = 0, live = false, near = false, now = 0, raf = 0, last = 0, head = 0, way = 1, dark = function () {};
var post = one(".post"), gr = one(".gr"), fl = one(".fl"), rims = [].slice.call(sc.querySelectorAll(".rim")), pool = one(".pool"), moon = one(".moon-pic"), cloud = one(".cloud"), lit = one(".lit"), bks = [].slice.call(sc.querySelectorAll(".bk"));
var parts = [post, gr, gr.firstElementChild, fl, fl.firstElementChild, pool, moon, cloud, lit].concat(rims, bks);
function wanted() { return low.matches && root.classList.contains("has-motion") && !root.classList.contains("motion-off") && !root.classList.contains("photos-off"); }
function show(n) {
if (n === now) return;
now = n; sec.setAttribute("data-rule", n);
rules.forEach(function (li, i) { var b = li.querySelector("button"); if (b) { if (i + 1 === n) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); } });
}
var aim = 0, shown = -1;
function seg(v, from, to) { v = Math.min(1, Math.max(0, (v - from) / (to - from))); return v * v * (3 - 2 * v) * .6 + v * .4; }
function over(e, axis, t) { var at = 62.5 - 100 * t; e.style.transform = axis + "(" + at.toFixed(3) + "%)"; e.firstElementChild.style.transform = axis + "(" + (-1.6 * at).toFixed(3) + "%)"; }
function see(e, yes) { var v = yes ? "" : "hidden"; if (e.style.visibility !== v) e.style.visibility = v; }
function paint(t) {
var climb = seg(t, .08, .72), up = seg(t, .54, .80), him = seg(t, .86, .97);
post.style.opacity = (.12 + .88 * seg(t, -.24, .06)).toFixed(3);
over(gr, "translateX", seg(t, -.02, .40));
over(fl, "translateY", climb);
moon.style.opacity = up.toFixed(3); cloud.style.transform = "translateX(" + (-46 * seg(t, .5, .9)).toFixed(2) + "%)"; cloud.style.opacity = up.toFixed(3);
rims.forEach(function (r) { r.style.opacity = (.8 * seg(t, .62, .84)).toFixed(3); });
lit.style.opacity = (.03 + .04 * climb + .93 * him).toFixed(3);
pool.style.opacity = him.toFixed(3);
bks.forEach(function (b) { b.style.transform = "scale(" + (1.03 - .03 * Math.max(0, t)).toFixed(4) + ")"; });
see(post, climb < 1); see(gr, climb < 1 && t > -.02); see(fl, climb > 0); see(moon, up > 0); see(cloud, up > 0); see(pool, him > 0); rims.forEach(function (r) { see(r, t > .62); });
}
function walk(time) {
stroll = 0; if (!live || !near || hold || !alone.matches || shown > .62 || YK.quality.level >= 2) { if (!live || !near || alone.matches) dark(); return; }
var a = time / 2600; dark.walk(mid + Math.cos(a) * Math.min(wide, window.innerWidth) * .42, high * (.47 + .085 * Math.sin(2 * a)));
stroll = requestAnimationFrame(walk);
}
function out() { if (!stroll && near && alone.matches) stroll = requestAnimationFrame(walk); }
function step(time) {
raf = 0; if (!live) return;
shown = hold || shown < -.5 ? aim : shown + (aim - shown) * (1 - Math.pow(.86, last ? Math.min(4, (time - last) / 16.7) : 1)); last = time;
if (Math.abs(aim - shown) < .0006) shown = aim;
paint(shown);
if (shown !== aim && near) raf = requestAnimationFrame(step);
}
function read(jump) {
if (!live) return;
out(); var r = sec.getBoundingClientRect(), t = (head - r.top) / way, part = Math.min(1, Math.max(0, t));
show(hold || Math.min(3, 1 + Math.floor(part * 3)));
aim = hold ? [0, .2, .58, 1][hold] : Math.max(-.3, Math.min(1, t));
melt.style.setProperty("--up", Math.min(0, r.top - head).toFixed(0) + "px"); melt.style.setProperty("--dn", Math.max(0, r.bottom - head - stage.offsetHeight).toFixed(0) + "px");
if (jump === true) { shown = aim; paint(aim); } else if (!raf) { if (shown === aim) return; last = 0; raf = requestAnimationFrame(step); }
}
function ask() { if (near && live) read(); }
function measure() {
head = parseFloat(getComputedStyle(stage).top) || 0; way = Math.max(1, sec.offsetHeight - stage.offsetHeight); wide = sc.offsetWidth; high = sc.offsetHeight; mid = window.innerWidth / 2 - sc.offsetLeft;
list.style.setProperty("--th", Math.max.apply(0, rules.map(function (li) { return li.querySelector("p").offsetHeight; })) + "px");
}
function go(i) { window.scrollTo({ top: window.scrollY + sec.getBoundingClientRect().top - head + way * [.17, .5, .97][i], behavior: YK.motionOn() ? "smooth" : "instant" }); }
function set() {
var on = wanted();
if (on !== live) {
live = on;
rules.forEach(function (li, i) {
var h = li.querySelector("h3"), text = h.textContent;
if (!on) { h.textContent = text; return; }
var b = document.createElement("button"); b.type = "button"; b.textContent = text; b.addEventListener("click", function () { go(i); });
h.textContent = ""; h.appendChild(b);
});
if (!on) { now = 0; sec.removeAttribute("data-rule"); dark(); shown = -1; parts.forEach(function (e) { e.style.transform = e.style.opacity = e.style.visibility = ""; }); }
}
if (live) { if (!now) show(hold || 1); measure(); read(true); }
}
dark = YK.lamp(stage, sc, [].slice.call(sc.querySelectorAll(".lamp")), function (x, r) { return live && x >= Math.max(r.left, window.innerWidth > 900 ? .3 * window.innerWidth : 0) && x <= r.right; });
stage.setAttribute("data-cursor", "none");
set();
YK.inView(sec, function () { near = true; sec.classList.add("near-by"); read(true); }, function () { near = false; sec.classList.remove("near-by"); read(true); dark(); }, { rootMargin: "10% 0px", threshold: 0 });
YK.inView(sec, function () { sc.querySelectorAll("img").forEach(function (i) { i.loading = "eager"; }); }, null, { rootMargin: "120% 0px", threshold: 0 });
window.addEventListener("scroll", ask, { passive: true });
window.addEventListener("resize", YK.debounce(set, 120));
YK.onMotion(function () { if (!document.hidden) set(); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (live) measure(); });
})();
});
YK.task(function () {
(function () {
"use strict";
var fine = window.matchMedia("(hover: hover) and (pointer: fine)");
var rnd = Math.random, TAU = Math.PI * 2, TILT = .46;
function many(n, fn) { var a = [], i; for (i = 0; i < n; i++) a.push(fn(i, i / n)); return a; }
function near() { return (rnd() + rnd() - 1); }
function round(v) { return v - Math.floor(v); }
var WORDS = [[-.18, .34], [.3, .5]];
function typed(t, e) { return e < .02 ? 0 : Math.min(1, round(t / 3.2) / .55) * .98; }
var SIGN = {
api: { wide: 1.35, make: function () {
var a = many(760, function (i) { var s = rnd() * 2 - 1, q = Math.abs(s), side = i % 2 ? 1 : -1, w = .035 + .035 * Math.sin(q * Math.PI); return { side: side, x: side * (.98 + .15 * Math.exp(-q / .07) - .17 * Math.exp(-(1 - q) / .07) + near() * w * 1.6), y: s * .94 + near() * .02 }; });
[[.34, .2, .44], [.22, .5, .16, .2], [.5, .3, .26], [.18, .3, .4], [.4, .24, .16]].forEach(function (row, r) { var x = 0; row.concat(row).forEach(function (w) { for (var i = 0; i < w * 110; i++) a.push({ u: x + rnd() * w, y: -.56 + r * .28 + near() * .05, r: r, row: true }); x += w + .12; }); a.forEach(function (g) { if (g.row && g.r === r) g.len = x; }); });
return a;
}, at: function (g, t, e, o) {
if (!g.row) { o.x = g.x + g.side * .1 * e; o.y = g.y; o.a = 1; return; }
var x = round((g.u + t * (.42 + g.r % 3 * .16)) / g.len) * g.len - .82; o.x = x; o.y = g.y; o.a = x > .8 ? 0 : Math.min(1, (x + .82) / .16, (.8 - x) / .16) * .85;
} },
code: { wide: 1.27, make: function () {
var a = many(620, function () { var W = 1.14, H = .84, R = .16, r = rnd() * 4 * (W + H), top = r < 4 * W, x = top ? r % (2 * W) - W : r % .02 < .01 ? -W : W, y = top ? (r < 2 * W ? -H : H) : (r - 4 * W) / (2 * H) % 1 * 2 * H - H, dx = Math.abs(x) - W + R, dy = Math.abs(y) - H + R, q; if (dx > 0 && dy > 0) { q = Math.atan2(dy, dx); x = (x < 0 ? -1 : 1) * (W - R + R * Math.cos(q)); y = (y < 0 ? -1 : 1) * (H - R + R * Math.sin(q)); } return { x: x + near() * .025, y: y + near() * .025, k: 0 }; });
many(170, function () { a.push({ x: rnd() * 2.24 - 1.12, y: -.46 + near() * .025, k: 0 }); });
many(90, function (i) { a.push({ x: -.9 + i % 3 * .2 + near() * .05, y: -.65 + near() * .05, k: 0 }); });
many(330, function () { var s = rnd() * 2 - 1; a.push({ x: -.8 + .36 * (1 - Math.abs(s)) + near() * .045, y: .19 + s * .34 + near() * .03, k: 0 }); });
many(170, function () { a.push({ x: rnd() * .4, y: .53 + near() * .04, k: 1 }); });
WORDS.forEach(function (w) { many(Math.round(w[1] * 330), function () { a.push({ x: w[0] + rnd() * w[1], y: .19 + near() * .04, k: 2 }); }); });
return a;
}, at: function (g, t, e, o) {
var to = typed(t, e); o.x = g.x; o.y = g.y; o.a = 1;
if (g.k === 1) { o.x = g.x - .18; o.a = 1 - e * (Math.sin(t * 7) > 0 ? .9 : 0); } else if (g.k === 2) o.a = g.x < -.18 + to ? .85 : 0;
} },
mcp: { wide: 2.1, make: function () {
var a = many(420, function () { var q = rnd() * TAU, r = .36 + near() * .05; return { q: q, r: r }; }); many(150, function () { a.push({ q: rnd() * TAU, r: .13 * Math.sqrt(rnd()) }); });
many(6, function (p) {
var side = p % 2 ? 1 : -1, y = (Math.floor(p / 2) - 1) * .72;
many(120, function (i) { a.push({ line: true, u: rnd(), side: side, y: y, p: p, j: near() * .022, z: rnd() }); });
many(95, function (i) { var s = rnd() * 4, c = Math.floor(s), f = (s - c) * 2 - 1, m = .15, X = c === 0 ? f : c === 1 ? 1 : c === 2 ? -f : -1, Y = c === 0 ? -1 : c === 1 ? f : c === 2 ? 1 : -f; a.push({ port: true, x: side * 1.86 + X * m + near() * .025, y: y + Y * m + near() * .025, p: p }); });
});
return a;
}, at: function (g, t, e, o) {
if (g.q !== undefined) { var q = g.q + t * .5, r = g.r * (1 + .05 * e * Math.sin(t * 4)); o.x = Math.cos(q) * r; o.y = Math.sin(q) * r; o.a = 1; return; }
if (g.port) { o.x = g.x; o.y = g.y; o.a = 1 - e * .35 * (.5 + .5 * Math.sin(t * 3 + g.p * 1.7)); return; }
var u = round(g.u + (g.side < 0 ? t : -t) * .55 * (g.p % 3 ? 1 : .8)), s = u * u * (3 - 2 * u); o.x = g.side * (1.71 - u * 1.3); o.y = g.y * (1 - s) + g.y * .22 * s + g.j * (1 + e); o.a = .55 + .45 * (g.z < .5 ? e : 0);
} },
skills: { wide: 1.3, make: function () {
var a = [];
many(4, function (k) {
many(330, function () { var s = rnd() * 4, c = Math.floor(s), f = s - c, P = [[-1, 0], [0, -1], [1, 0], [0, 1], [-1, 0]]; a.push({ k: k, x: P[c][0] + (P[c + 1][0] - P[c][0]) * f + near() * .02, y: P[c][1] + (P[c + 1][1] - P[c][1]) * f + near() * .03 }); });
if (k === 3) [-.42, 0, .42].forEach(function (v, r) { many(70, function () { var u = -.55 + rnd() * (r === 1 ? 1.1 : .8), w = v + near() * .05; a.push({ k: 3, x: (u - w) / 2 * 1.1, y: (u + w) / 2 * 1.1 }); }); });
});
return a;
}, at: function (g, t, e, o) {
var h = function (k) { return .42 - k * (.25 + .07 * e) + (k === 3 ? -.13 * e + .05 * e * Math.sin(t * 2.4) : 0) + .1 * e; }; o.x = g.x * 1.12; o.y = h(g.k) + g.y * TILT; o.a = g.k === 3 ? 1 : .55 + g.k * .1;
for (var k = g.k + 1; k < 4; k++) if (Math.abs(g.x) + Math.abs((o.y - h(k)) / TILT) < .97) { o.a = 0; return; }
} },
sub: { wide: 1.15, make: function () {
var a = many(900, function () { var q = rnd() * TAU, r = Math.pow(rnd(), .42); return { big: true, q: q, r: r }; });
many(5, function (k) { many(150, function () { a.push({ k: k, q: rnd() * TAU, r: Math.pow(rnd(), .45) }); }); many(26, function (i) { a.push({ k: k, way: rnd() }); }); });
return a;
}, at: function (g, t, e, o) {
var R = .4 - .05 * e, x, y, q, d;
if (g.big) { x = Math.cos(g.q); y = Math.sin(g.q); o.x = x * g.r * R; o.y = y * g.r * R; o.a = Math.max(0, .5 - .5 * (x * .6 + y * .8) * g.r); o.a = .28 + .72 * o.a; return; }
q = g.k / 5 * TAU - 1.2 + t * .55; d = .72 + .12 * e + .05 * e * Math.sin(t * 2 + g.k * 2);
if (g.way !== undefined) { d = R + (d - .13 - R) * round(g.way + t * .7); o.x = Math.cos(q) * d; o.y = Math.sin(q) * d; o.a = .25 + .6 * e; return; }
x = Math.cos(g.q); y = Math.sin(g.q); R = .12 + g.k % 2 * .03; o.x = Math.cos(q) * d + x * g.r * R; o.y = Math.sin(q) * d + y * g.r * R; o.a = Math.max(0, .5 - .5 * (x * .6 + y * .8) * g.r); o.a = .35 + .65 * o.a;
} }
};
function pen(g, cx, cy, u, l, k) {
function X(x) { return cx + x * u; } function Y(y) { return cy + y * u; } function on(v) { return (Math.round((v - l / 2) * k) + l * k / 2) / k; }
function path(a, shut) { g.beginPath(); a.forEach(function (q, i) { g[i ? "lineTo" : "moveTo"](X(q[0]), Y(q[1])); }); if (shut) g.closePath(); }
return {
line: function (a, shut) { path(a, shut); g.stroke(); },
cut: function (a) { path(a, true); g.globalCompositeOperation = "destination-out"; g.fill(); g.globalCompositeOperation = "source-over"; },
bar: function (a, b, y) { var from = X(a) + l / 2, to = X(b) - l / 2; if (to < from + l * .7) return; y = on(Y(y)); g.beginPath(); g.moveTo(from, y); g.lineTo(to + .01, y); g.stroke(); },
ring: function (x, y, r) { g.beginPath(); g.arc(X(x), Y(y), r * u, 0, TAU); g.stroke(); },
dot: function (x, y, r) { g.beginPath(); g.arc(X(x), Y(y), r * u, 0, TAU); g.fill(); },
frame: function (w, h, r) { var x = on(X(-w)), y = on(Y(-h)), W = Math.round(2 * w * u * k) / k, H = Math.round(2 * h * u * k) / k; g.beginPath(); if (g.roundRect) g.roundRect(x, y, W, H, r * u); else g.rect(x, y, W, H); g.stroke(); },
box: function (x, y, h) { var w = Math.round(2 * h * u * k) / k; g.beginPath(); g.rect(on(X(x - h)), on(Y(y - h)), w, w); g.stroke(); }
};
}
var SOLID = {
api: function (p, t, e) {
[-1, 1].forEach(function (side) { p.line(many(65, function (i) { var s = i / 32 - 1, q = Math.abs(s); return [side * (.98 + .1 * e + .15 * Math.exp(-q / .07) - .17 * Math.exp(-(1 - q) / .07)), s * .94]; })); });
[[.5, .3], [.28, .62], [.66, .34], [.36, .44]].forEach(function (row, r) {
var own = row.concat(row), len = own.reduce(function (n, w) { return n + w + .15; }, 0), x = 0;
own.forEach(function (w) { var at = round((x + t * (.42 + r % 3 * .16)) / len) * len; [at, at - len].forEach(function (a) { p.bar(Math.max(0, a) - .82, Math.min(1.62, a + w) - .82, -.51 + r * .34); }); x += w + .15; });
});
},
code: function (p, t, e) {
var to = typed(t, e);
p.frame(1.14, .84, .16); p.bar(-1.14, 1.14, -.46); [-.9, -.7, -.5].forEach(function (x) { p.dot(x, -.65, .055); });
p.line([[-.8, -.15], [-.44, .19], [-.8, .53]]); if (e < .3 || Math.sin(t * 7) < 0) p.bar(-.18, .22, .53);
WORDS.forEach(function (w) { p.bar(w[0], Math.min(w[0] + w[1], -.18 + to), .19); });
},
mcp: function (p, t, e) {
p.ring(0, 0, .36 * (1 + .05 * e * Math.sin(t * 4))); p.dot(0, 0, .13);
many(6, function (i) {
var side = i % 2 ? 1 : -1, y = (Math.floor(i / 2) - 1) * .72, way = function (v) { var s = v * v * (3 - 2 * v); return [side * (1.52 - v * 1.16), y * (1 - s) + y * .22 * s]; }, a;
p.box(side * 1.67, y, .15); p.line(many(25, function (n) { return way(n / 24); }));
if (e) { a = way(round(i * .37 + (side < 0 ? t : -t) * .55 * (i % 3 ? 1 : .8))); p.dot(a[0], a[1], .1 * e); }
});
},
skills: function (p, t, e) {
many(4, function (k) {
var h = .42 - k * (.25 + .07 * e) + (k === 3 ? -.13 * e + .05 * e * Math.sin(t * 2.4) : 0) + .1 * e, at = function (x, y) { return [x * 1.12, h + y * TILT]; }, sheet = [at(-1, 0), at(0, -1), at(1, 0), at(0, 1)];
if (k) p.cut(sheet); p.line(sheet, true);
if (k === 3) [-.42, 0, .42].forEach(function (v, r) { var a = -.55, b = r === 1 ? .55 : .25; p.line([at((a - v) * .55, (a + v) * .55), at((b - v) * .55, (b + v) * .55)]); });
});
},
sub: function (p, t, e) {
var R = .38 - .04 * e; p.ring(0, 0, R); p.dot(0, 0, .15);
many(5, function (k) { var q = k / 5 * TAU - 1.2 + t * .55, d = .74 + .1 * e + .05 * e * Math.sin(t * 2 + k * 2), r = .14 + k % 2 * .03, x = Math.cos(q), y = Math.sin(q), a = R + (d - r - R) * round(k * .37 + t * .7); p.line([[x * R, y * R], [x * (d - r), y * (d - r)]]); p.ring(x * d, y * d, r); if (e) p.dot(x * a, y * a, .055 * e); });
}
};
function arrives(li, fn) { if (li.classList.contains("mv-wait")) YK.arrived(li, fn); else fn(false); }
function card(li, list, comes) {
var a = li.firstElementChild, sign = SIGN[li.dataset.sign], spot = a.querySelector("[data-spot]"), c, q, grains, ink, t = 0, e = 0, want = 0, whole = 1, raf = 0, last = 0, lx = -999, ly = -999, light = 0, o = {}, cx, cy, u, l, held = !!comes;
if (!sign) return;
function room() {
q = YK.canvas(c, spot ? 3 : 2); var s = getComputedStyle(a); ink = s.color;
if (spot) { u = Math.min(spot.offsetHeight / 2, spot.offsetWidth / 2 / sign.wide); l = Math.round(Math.max(1.9, Math.min(3.2, 1.6 + list.offsetWidth / 900)) * q.dpr) / q.dpr; cx = spot.offsetLeft + spot.offsetWidth / 2; cy = spot.offsetTop + spot.offsetHeight / 2; return; }
var pad = parseFloat(s.paddingLeft), tall = q.h > q.w * 1.2, w = tall ? q.w - 2 * pad : q.w * (q.w < 420 && q.h < 130 ? .34 : q.w < 340 ? .42 : .46), h = tall ? q.h * .56 : q.h - 2 * Math.min(pad, 20);
u = Math.min(h / 2, w / 2 / sign.wide); cx = tall ? q.w / 2 : q.w - pad - u * sign.wide; cy = tall ? q.h * .53 : q.h / 2;
}
function solid(alpha) { var g = q.ctx; g.globalAlpha = alpha; g.fillStyle = g.strokeStyle = ink; g.lineWidth = l; g.lineCap = g.lineJoin = "round"; SOLID[li.dataset.sign](pen(g, cx, cy, u, l, q.dpr), t, e); }
function dust() {
var g = q.ctx, d, on = [], i; g.clearRect(0, 0, q.w, q.h); solid(1); d = g.getImageData(0, 0, c.width, c.height).data; for (i = 3; i < d.length; i += 4) if (d[i] > 160) on.push(i >> 2);
grains = many(on.length ? 1100 : 0, function () { var at = on[Math.floor(rnd() * on.length)], w = rnd() * TAU, r = 14 + rnd() * 46; return { x: at % c.width / q.dpr, y: Math.floor(at / c.width) / q.dpr, fx: Math.cos(w) * r, fy: Math.sin(w) * r, s: 1 + rnd() * .7 }; });
}
function metal() {
var g = q.ctx, W = 1 - Math.pow(1 - whole, 3), S = Math.max(0, (whole - .5) / .5); g.clearRect(0, 0, q.w, q.h);
if (whole < 1) { g.globalAlpha = Math.min(1, W * 1.4) * (1 - S); g.fillStyle = ink; grains.forEach(function (p) { g.fillRect(p.x + p.fx * (1 - W) - p.s / 2, p.y + p.fy * (1 - W) - p.s / 2, p.s, p.s); }); }
if (S) solid(S);
}
function draw() {
if (spot) { metal(); return; }
var g = q.ctx, i, p, x, y, k, z = Math.max(1, Math.min(1.5, u / 70)), W = 1 - Math.pow(1 - whole, 3); g.clearRect(0, 0, q.w, q.h); g.fillStyle = ink;
for (i = 0; i < grains.length; i++) {
p = grains[i]; sign.at(p, t, e, o); if (o.a <= .02) continue; x = cx + o.x * u; y = cy + o.y * u;
if (W < 1) { x += p.fx * (1 - W); y += p.fy * (1 - W); }
k = light ? Math.max(0, 1 - Math.hypot(x - lx, y - ly) / 110) * light : 0;
g.globalAlpha = Math.min(1, o.a * (.62 + .2 * e + .38 * k)) * Math.min(1, W * 1.4); g.fillRect(x, y, z * p.s * (1 + .35 * k), z * p.s * (1 + .35 * k));
}
}
function step(now) {
raf = 0; if (!YK.motionOn()) { want = e = light = 0; whole = 1; last = 0; draw(); return; }
var dt = Math.min(.05, last ? (now - last) / 1000 : .016); last = now;
whole = Math.min(1, whole + dt / .7); e += (want - e) * (1 - Math.exp(-dt / (want ? .16 : .28))); if (!want && e < .004) e = 0; light += ((want && fine.matches ? 1 : 0) - light) * (1 - Math.exp(-dt / .12)); if (!want && light < .01) light = 0; t += dt * e;
draw(); if (want || e || light || whole < 1) raf = requestAnimationFrame(step); else last = 0;
}
function go() { if (c && !held && !raf && !document.hidden) raf = requestAnimationFrame(step); }
function live(v) { want = v && YK.motionOn() ? 1 : 0; go(); }
function again() { if (!c || held) return; room(); if (!raf) draw(); }
YK.inView(list, function () {
if (c) return; c = document.createElement("canvas"); c.setAttribute("aria-hidden", "true"); a.insertBefore(c, a.firstChild);
room(); grains = spot ? [] : sign.make(); grains.forEach(function (p) { var w = rnd() * TAU, d = 14 + rnd() * 46; p.fx = Math.cos(w) * d; p.fy = Math.sin(w) * d; p.s = .75 + rnd() * .6; });
(comes || arrives)(li, function (moves) { if (held) { held = false; room(); } if (moves && spot) dust(); whole = moves ? 0 : 1; if (moves) go(); else draw(); });
window.addEventListener("themechange", again); window.addEventListener("resize", YK.debounce(again, 200));
}, null, { rootMargin: "60% 0px", threshold: 0 });
YK.onMotion(function (on) { if (!on && c) { want = 0; go(); } });
a.addEventListener("pointerenter", function (ev) { if (ev.pointerType === "mouse") live(true); });
a.addEventListener("pointermove", function (ev) {
if (ev.pointerType !== "mouse" || !YK.motionOn()) return; if (!want) live(true);
var r = li.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top; lx = x; ly = y;
a.style.setProperty("--lx", x + "px"); a.style.setProperty("--ly", y + "px");
a.style.setProperty("--rx", ((.5 - y / r.height) * Math.min(7, 1300 / r.height)).toFixed(2) + "deg"); a.style.setProperty("--ry", ((x / r.width - .5) * Math.min(9, 2600 / r.width)).toFixed(2) + "deg");
});
a.addEventListener("pointerleave", function () { live(false); a.style.setProperty("--rx", "0deg"); a.style.setProperty("--ry", "0deg"); });
a.addEventListener("focus", function () { if (a.matches(":focus-visible")) live(true); }); a.addEventListener("blur", function () { live(false); });
if (!fine.matches) YK.inView(li, function () { live(true); }, function () { live(false); }, { rootMargin: "-46% 0px -46% 0px", threshold: 0 });
}
YK.signs = function (list, comes) { [].forEach.call(list.querySelectorAll("li"), function (li) { card(li, list, comes); }); };
})();
});
YK.task(function () {
(function () {
"use strict";
var box = document.querySelector(".about"); if (!box) return;
var certs = box.querySelector(".certs"), langs = box.querySelector(".langs");
[].forEach.call(box.querySelectorAll("ul.xp"), function (x) { YK.inView(x, function () { x.classList.add("live"); }, function () { x.classList.remove("live"); }, { threshold: 0 }); });
if (YK.motionOn() && langs.getBoundingClientRect().top > window.innerHeight) {
[].forEach.call(langs.children, function (li, i) { li.style.setProperty("--n", i); }); langs.classList.add("wait");
YK.arrived(langs.children[1], function () { langs.classList.remove("wait"); });
}
YK.signs(certs);
})();
});
YK.task(function () {
(function () {
"use strict";
var box = document.querySelector(".ct-form"), form = box && box.querySelector("form");
if (!form) return;
var btn = form.querySelector('[type="submit"]'), failed = form.querySelector(".ct-failed"), sent = box.querySelector(".ct-sent"), text = document.getElementById("f-message");
var fields = [document.getElementById("f-name"), document.getElementById("f-email"), text], label = btn.textContent, busy = false;
form.noValidate = true;
function good(f) { var v = f.value.trim(); return f.type === "email" ? /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(v) : v !== ""; }
function check(f) {
var ok = good(f), e = document.getElementById(f.getAttribute("aria-describedby"));
e.textContent = ok ? "" : e.getAttribute("data-bad");
if (ok) f.removeAttribute("aria-invalid"); else f.setAttribute("aria-invalid", "true");
return ok;
}
var down = false, wait = [];
document.addEventListener("pointerdown", function () { down = true; }, true);
["pointerup", "pointercancel"].forEach(function (n) { document.addEventListener(n, function () { down = false; setTimeout(function () { wait.splice(0).forEach(function (f) { if (f !== document.activeElement && !busy) check(f); }); }, 0); }, true); });
fields.forEach(function (f) {
f.addEventListener("blur", function () { if (document.activeElement === f || box.classList.contains("is-sent")) return; if (down) wait.push(f); else check(f); });
f.addEventListener("input", function () { if (f.hasAttribute("aria-invalid") && good(f)) check(f); });
});
var said = [].slice.call(document.querySelectorAll(".ct-say .ct-lead")), doors = [].slice.call(document.querySelectorAll(".ct-doors button")), told = document.querySelector(".ct-told");
doors.forEach(function (b, i) {
b.addEventListener("click", function () {
var on = b.getAttribute("aria-pressed") !== "true", next = said[on ? i + 1 : 0];
doors.forEach(function (o) { o.setAttribute("aria-pressed", o === b && on ? "true" : "false"); });
said.forEach(function (p) { p.classList.toggle("is-on", p === next); });
text.placeholder = on ? b.getAttribute("data-ph") : ""; told.textContent = next.textContent;
if (window.YK.motionOn() && next.animate) next.animate([{ transform: "translateX(" + (on && i ? 24 : -24) + "px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 360, easing: "cubic-bezier(.23,1,.32,1)" });
});
});
if (!(window.CSS && CSS.supports("field-sizing", "content"))) text.addEventListener("input", function () { text.style.height = "auto"; text.style.height = text.scrollHeight + 1 + "px"; });
function thanks(name) {
if (name) sent.textContent = sent.getAttribute("data-text").replace("{name}", function () { return name; });
box.classList.add("is-sent"); sent.focus({ preventScroll: true });
var r = sent.getBoundingClientRect();
if (street && window.innerWidth <= 900) window.scrollBy({ top: r.bottom - window.innerHeight + 28, behavior: "instant" });
else if (r.top < 90 || r.bottom > window.innerHeight - 20) sent.scrollIntoView({ block: "center" });
}
var pic = document.querySelector(".ct-pic"), street = null, spill = null, all = fields.concat(document.getElementById("f-company")), done = false;
function lit() { if (street) [street, spill].forEach(function (e) { e.setAttribute("data-lit", done ? 4 : all.filter(good).length); }); }
function evening() {
var t = pic.querySelector("template"); if (street || !t || document.documentElement.classList.contains("photos-off")) return;
var frame = t.parentNode, end = form.closest(".contact").querySelector(".ct-head");
var copy = t.content.cloneNode(true); [].forEach.call(copy.querySelectorAll("img"), function (i) { i.loading = "eager"; });
frame.appendChild(copy); street = pic.querySelector(".street");
spill = pic.querySelector(".spill"); pic.after(spill); lit();
if (window.YK.lamp) window.YK.lamp(pic.parentNode, frame, frame.querySelector(".lamp"), function (x) { return window.innerWidth <= 900 || x < end.getBoundingClientRect().left - 24; });
[].forEach.call(street.querySelectorAll(".lp"), function (l) { l.style.setProperty("--n", ORDER.indexOf(l.getAttribute("class").replace(/lp-?| /g, ""))); });
var dusk = street.querySelector(".dusk img"), show = function () { street.classList.add("on"); };
if (dusk.decode) dusk.decode().then(show, function () {}); else dusk.onload = show;
}
var ORDER = ["2a", "3a", "2b", "1a", "1b", "2c", "3b", "1c", "3c"];
function arrive() {
done = true; lit(); if (!street || !window.YK.motionOn()) return;
street.classList.add("run"); setTimeout(function () { street.classList.remove("run"); }, 1700);
}
if (pic && window.CSS && CSS.supports("width", "1cqw")) window.YK.inView(pic, evening, null, { rootMargin: "80% 0px", threshold: 0 });
form.addEventListener("input", lit); form.addEventListener("change", lit);
function lock(on) { busy = on; btn.textContent = on ? btn.getAttribute("data-busy") : label; btn.setAttribute("aria-disabled", on ? "true" : "false"); }
form.addEventListener("submit", function (e) {
e.preventDefault();
if (busy) return;
var bad = fields.filter(function (f) { return !check(f); });
if (bad.length) { bad[0].focus(); return; }
failed.textContent = ""; lock(true);
var stop = window.AbortController ? new AbortController() : null, id = setTimeout(function () { if (stop) stop.abort(); }, 20000);
fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(new FormData(form)).toString(), signal: stop ? stop.signal : undefined })
.then(function (r) { if (!r.ok) throw new Error(r.status); var name = fields[0].value.trim(); thanks(name); arrive(); form.reset(); })
.catch(function () { failed.appendChild(form.querySelector("template").content.cloneNode(true)); })
.finally(function () { clearTimeout(id); lock(false); });
});
if (window.YK.params.has("sent")) { done = true; box.classList.add("is-sent"); }
})();
});
YK.task(function () {
(function () {
"use strict";
var foot = document.querySelector(".foot"), box = foot && foot.querySelector(".ft-name"), text = box && box.querySelector("p");
var twins = document.querySelectorAll(".pause"), still = document.documentElement.classList;
YK.onMotion(function () { [].forEach.call(twins, function (b) { var off = still.contains("motion-off"); b.setAttribute("aria-pressed", off ? "true" : "false"); b.querySelector("span").textContent = b.getAttribute(off ? "data-play" : "data-pause"); }); });
if (!box || !document.fonts || !window.ImageData) return;
var c = document.createElement("canvas"), g = c.getContext("2d"), A = null, given = false, raf = 0, last = 0, G = 0, goal = 0, slow = 0;
var mouse = { on: false, x: 0, y: 0, vx: 0, vy: 0 }, MARGIN = 100, WAY = .34;
c.setAttribute("aria-hidden", "true");
function build() {
if (!A) box.appendChild(c); c.style.display = "";
var dpr = Math.min(window.devicePixelRatio || 1, 2), s = dpr >= 1.75 ? 2 : 1, r = c.getBoundingClientRect(), W = Math.round(r.width * dpr), H = Math.round(r.height * dpr), i, j, n; if (!W || !H) return false;
c.width = W; c.height = H; g.fillStyle = "#000"; g.textBaseline = "alphabetic";
var range = document.createRange();
[].forEach.call(text.querySelectorAll("span"), function (e) {
var f = parseFloat(getComputedStyle(e).fontSize); g.font = "500 " + f * dpr + "px Unbounded"; var up = g.measureText("K").fontBoundingBoxAscent;
for (i = 0; i < e.textContent.length; i++) { range.setStart(e.firstChild, i); range.setEnd(e.firstChild, i + 1); var b = range.getBoundingClientRect(); g.fillText(e.textContent[i], (b.left - r.left) * dpr, (b.top - r.top) * dpr + up); }
});
var ink = new Uint8Array(W * H), d = g.getImageData(0, 0, W, H).data, x, y, list = [], col = new Uint32Array(W + 2); for (i = 0; i < ink.length; i++) ink[i] = d[i * 4 + 3];
var thin = new Uint8Array(W * H), hair = Math.round(dpr), up = hair * W; for (i = up; i < ink.length - up; i++) if (ink[i]) thin[i] = (ink[i] - Math.min(ink[i], ink[i - hair], ink[i + hair], ink[i - up], ink[i + up])) * .62;
for (x = 0; x + s <= W; x += s) { for (j = 0; j < s; j++) col[x + j] = list.length; for (y = 0; y + s <= H; y += s) { i = y * W + x; if (ink[i] || (s === 2 && (ink[i + 1] || ink[i + W] || ink[i + W + 1]))) list.push(i); } }
for (; x < W + 2; x++) col[x] = list.length;
n = list.length; if (!n) return false;
var rnd = YK.rnd(77), F = Float32Array;
A = { n: n, s: s, k: dpr, W: W, H: H, ink: ink, thin: thin, base: null, col: col, at: Uint32Array.from(list), px: null, img: g.createImageData(W, H), ox: new F(n), oy: new F(n), vx: new F(n), vy: new F(n), ax: new F(n), ay: new F(n), wait: new F(n), rnd: new F(n), lo: W, hi: 0, R: Math.max(30, Math.min(58, parseFloat(getComputedStyle(text).fontSize) * .34)) * dpr };
A.out = new Uint32Array(A.img.data.buffer);
var top = H, end = 0; for (i = 0; i < n; i++) { y = A.at[i] / W | 0; if (y < top) top = y; if (y > end) end = y; }
for (i = 0; i < n; i++) { var q = rnd(), p = rnd(); y = A.at[i] / W | 0; A.rnd[i] = q; A.ax[i] = (p - .5) * 46 * dpr; A.ay[i] = -(16 + rnd() * rnd() * 90) * dpr; A.wait[i] = .56 * (end - y) / (end - top) + .32 * (A.at[i] % W) / W + .12 * q; }
tint(); return true;
}
function tint() {
var m = getComputedStyle(foot).color.match(/[\d.]+/g), rgb = (m[2] << 16 | m[1] << 8 | m[0]) >>> 0, i, ink = A.ink; A.rgb = rgb; A.px = new Uint32Array(ink.length); A.base = new Uint32Array(ink.length);
for (i = 0; i < ink.length; i++) { A.px[i] = (ink[i] << 24 | rgb) >>> 0; if (A.thin[i]) A.base[i] = (A.thin[i] << 24 | rgb) >>> 0; }
}
function draw(dt) {
if (mouse.on) { A.lo = Math.max(0, Math.min(A.lo, mouse.x * A.k - A.R)); A.hi = Math.min(A.W, Math.max(A.hi, mouse.x * A.k + A.R)); }
var a = A, W = a.W, H = a.H, s = a.s, k = a.k, all = G < 1, M = Math.round(MARGIN * k), from = all ? 0 : Math.max(0, Math.floor(a.lo - M)), to = all ? W : Math.min(W, Math.ceil(a.hi + M)), x, y, i, moving = false, lo = W, hi = 0;
if (to <= from) return false;
if (s === 2) { from &= ~1; to = Math.min(W, to + 1 & ~1); }
if (all && from === 0 && to === W) a.out.set(a.base); else for (y = 0; y < H; y++) a.out.set(a.base.subarray(y * W + from, y * W + to), y * W + from);
var T = G * (1 + WAY), mx = mouse.x * k, my = mouse.y * k, R = a.R, R2 = R * R, steps = Math.max(1, Math.ceil(dt / .009)), h = dt / steps, out = a.out, px = a.px, ink = a.ink;
for (i = a.col[from]; i < a.col[to]; i++) {
var at = a.at[i], hx = at % W, hy = (at - hx) / W, tx = 0, ty = 0, q = a.rnd[i], ox = a.ox[i], oy = a.oy[i], vx = a.vx[i], vy = a.vy[i], fade = 1;
if (mouse.on) {
var dx = hx - mx, dy = hy - my, dd = dx * dx + dy * dy;
if (dd < R2) { var l = Math.sqrt(dd) || 1, f = (R - l) * (.55 + .95 * q) / l; tx = dx * f; ty = dy * f; vx += mouse.vx * k * .5 * (1 - l / R) * q; vy += mouse.vy * k * .5 * (1 - l / R) * q; }
}
if (tx || ty || ox || oy || vx || vy) {
var K = tx || ty ? 260 : 60 + 70 * q, D = tx || ty ? 24 : 11 + 4 * q, z;
for (z = 0; z < steps; z++) { vx += ((tx - ox) * K - vx * D) * h; vy += ((ty - oy) * K - vy * D) * h; ox += vx * h; oy += vy * h; }
if (!tx && !ty && Math.abs(ox) + Math.abs(oy) < .3 && Math.abs(vx) + Math.abs(vy) < 6) ox = oy = vx = vy = 0;
else { if (Math.abs(vx) + Math.abs(vy) > 4) moving = true; if (hx < lo) lo = hx; if (hx > hi) hi = hx; }
a.ox[i] = ox; a.oy[i] = oy; a.vx[i] = vx; a.vy[i] = vy;
}
x = ox; y = oy;
if (all) {
var t = (T - a.wait[i]) / WAY; if (t <= 0) continue;
if (t < 1) { var e = 1 - t; e = e * e * e; x += a.ax[i] * e + Math.sin(t * 5 + q * 6) * 6 * k * e; y += a.ay[i] * e; fade = Math.min(1, t * 2.2); }
}
if (x < .5 && x > -.5 && y < .5 && y > -.5 && fade === 1) { out[at] = px[at]; if (s === 2) { out[at + 1] = px[at + 1]; out[at + W] = px[at + W]; out[at + W + 1] = px[at + W + 1]; } continue; }
x = hx + Math.round(x); y = hy + Math.round(y); if (x < from || x > to - s || y < 0 || y > H - s) continue;
var o = y * W + x, v = ((s === 2 ? Math.max(ink[at], ink[at + W + 1]) : ink[at]) * fade * (.6 + .4 * q) << 24 | a.rgb) >>> 0;
out[o] = v; if (s === 2) { out[o + 1] = v; out[o + W] = v; out[o + W + 1] = v; }
}
a.lo = lo; a.hi = hi;
g.putImageData(a.img, 0, 0, from, 0, to - from, H);
return moving;
}
function plain() { cancelAnimationFrame(raf); raf = 0; box.classList.remove("on"); c.style.display = "none"; }
function frame(now) {
raf = 0; if (!A) return; if (!YK.motionOn()) { if (!document.hidden) plain(); return; }
var dt = Math.min(.034, last ? (now - last) / 1000 : .008), t0 = performance.now(); last = now;
G += (goal - G) * (1 - Math.exp(-dt * 3.4)); if (Math.abs(goal - G) < .004) G = goal;
var awake = draw(dt); mouse.vx *= .6; mouse.vy *= .6;
slow = performance.now() - t0 > 22 ? slow + 1 : 0; if (slow > 12) { given = true; plain(); return; }
if (G !== goal || awake) raf = requestAnimationFrame(frame); else last = 0;
}
function kick() { if (!raf && A && !given && YK.motionOn()) { last = 0; raf = requestAnimationFrame(frame); } }
function wake() { if (given || YK.quality.level >= 2 || !YK.motionOn()) return plain(); if (!A && !build()) return; c.style.display = ""; box.classList.add("on"); A.lo = 0; A.hi = A.W; kick(); }
YK.inView(foot, function () { document.fonts.load("500 100px Unbounded", text.textContent).then(function (f) { if (f.length) (window.requestIdleCallback || setTimeout)(wake); }, function () {}); }, null, { rootMargin: "80% 0px", threshold: 0 });
function way() { var r = box.getBoundingClientRect(), a = r.height * .6, b = Math.min(r.height * 2.4, (foot.getBoundingClientRect().bottom - r.top) * .92), v = Math.max(0, Math.min(1, (window.innerHeight - r.top - a) / (b - a))); if (v !== goal) { goal = v; kick(); } if (r.top > window.innerHeight) mouse.on = false; }
window.addEventListener("scroll", way, { passive: true }); way();
YK.onMotion(function (on) { if (on) { if (A) wake(); } else if (!document.hidden) plain(); });
window.addEventListener("themechange", function () { if (A) { tint(); A.lo = 0; A.hi = A.W; draw(0); } });
window.addEventListener("resize", YK.debounce(function () { if (A && box.classList.contains("on") && build()) { A.lo = 0; A.hi = A.W; draw(0); kick(); } way(); }, 180));
function point(e) {
if (!A || !goal) return; var r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, near = y > -60 && y < r.height + 20;
if (near && mouse.on) { mouse.vx += Math.max(-40, Math.min(40, x - mouse.x)); mouse.vy += Math.max(-40, Math.min(40, y - mouse.y)); }
mouse.x = x; mouse.y = y; mouse.on = near; kick();
}
function gone() { if (mouse.on) { mouse.on = false; kick(); } }
foot.addEventListener("pointermove", point, { passive: true }); foot.addEventListener("pointerdown", point, { passive: true });
["pointerleave", "pointercancel"].forEach(function (n) { foot.addEventListener(n, gone); });
foot.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") gone(); });
})();
});
YK.task(function () {
(function () {
"use strict";
var at = document.querySelector(".ask-at"); if (!at) return;
var got = null, btn = at.querySelector(".ask-btn"), word = at.querySelector(".ask-word"), d = document.documentElement, FIELD = "input, textarea, select, [contenteditable]";
YK.head = function (c) {
var pts = [], i, u, a, rnd = YK.rnd(11), to = [0, 0], now = [0, 0], g = null, size = 0;
for (i = 0; i < 300; i++) { u = 1 - 2 * (i + .5) / 300; a = i * 2.39996; pts.push([Math.cos(a) * Math.sqrt(1 - u * u), u, Math.sin(a) * Math.sqrt(1 - u * u), 0, rnd() * 6.3]); }
function on(yaw, up, kind) { pts.push([Math.sin(yaw) * Math.cos(up), -Math.sin(up), Math.cos(yaw) * Math.cos(up), kind, 0]); }
for (i = 0; i < 14; i++) { a = i * 2.4; u = .085 * Math.sqrt(i / 13); on(-.4 + u * Math.cos(a), .14 + 1.5 * u * Math.sin(a), 1); on(.4 + u * Math.cos(a), .14 + 1.5 * u * Math.sin(a), 1); }
for (i = -3; i < 4; i++) on(i * .085, -.42 + i * i * .008, 2);
function draw(t) {
if (!size) { g = YK.canvas(c); size = g.w; }
var x = g.ctx, R = size * .36, wink = t % 4700 < 150 ? .15 : 1, cy, sy, cx, sx; if (!R) { size = 0; return; }
now[0] += (to[0] - now[0]) * .14; now[1] += (to[1] - now[1]) * .14;
cy = Math.cos(now[0] * .75); sy = Math.sin(now[0] * .75); cx = Math.cos(now[1] * .5); sx = Math.sin(now[1] * .5);
x.clearRect(0, 0, size, size); x.fillStyle = "#eef1f4";
pts.forEach(function (p) {
var k = p[3], b = k ? 1.02 : 1 + .035 * Math.sin(t / 1100) + .05 * Math.sin(t / 700 + p[4]), py = k === 1 ? -.139 + (p[1] + .139) * wink : p[1];
var X = p[0] * cy + p[2] * sy, Z = p[2] * cy - p[0] * sy, Y = py * cx + Z * sx; Z = Z * cx - py * sx;
if (Z < .04) return;
x.globalAlpha = k ? 1 : .16 + Math.min(.84, Math.max(0, .6 * Z - .5 * Y - .45 * X)); var s = size / 56 * (k ? 1.4 : 1.1);
x.fillRect(size / 2 + X * R * .84 * b - s / 2, size / 2 + Y * R * b - s / 2, s, s);
});
}
function pace() { return Math.abs(to[0] - now[0]) + Math.abs(to[1] - now[1]) > .02 ? 30 : loop.heavy ? 0 : 12; }
var loop = new YK.Loop(c, draw, pace); loop.kick(); loop.still();
window.addEventListener("resize", function () { size = 0; if (!YK.motionOn()) loop.still(); });
return { look: function (x, y) { to = [Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y))]; if (loop.asleep) loop.kick(); } };
};
var head = YK.head(btn.lastElementChild);
window.addEventListener("pointermove", function (e) {
if (e.pointerType === "touch") return; var x = e.clientX - innerWidth + 50, y = e.clientY - innerHeight + 50;
head.look(x / 500, y / 400); if (!got && Math.hypot(x, y) < 320) fetchIt().catch(function () {});
}, { passive: true });
var PRESS = "a, button, summary, " + FIELD, near = [], asked = -1e4, askedY = 0, moved = -1e4;
function around() {
var now = performance.now(), h = window.innerHeight, w, e, n, c; if (now - asked < 900 || now - moved < 300 && Math.abs(window.scrollY - askedY) < 2.8 * h) return near; asked = now; askedY = window.scrollY; near = [];
w = document.createTreeWalker(document.body, 1, function (e) { return e === at || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(e.nodeName) ? 2 : 1; });
while ((e = w.nextNode())) {
for (n = e.firstChild; n && !(n.nodeType === 3 && n.data.trim()); n = n.nextSibling);
if (n || e.matches(PRESS)) { c = e.getBoundingClientRect(); if (c.width && c.bottom > -3 * h && c.top < 4 * h) near.push(e); }
}
return near;
}
function ground(l, t, r, b) {
var out = [];
function add(c, k) { c = { left: Math.max(c.left, k.left), right: Math.min(c.right, k.right), top: Math.max(c.top, k.top), bottom: Math.min(c.bottom, k.bottom) }; if (c.right - c.left > 2 && c.bottom > c.top && c.right > l && c.left < r && c.bottom > t && c.top < b) out.push(c); }
function frame(e) {
var k = { left: -1e5, right: 1e5, top: -1e5, bottom: 1e5 }, q;
for (e = e.parentElement; e && e !== document.body; e = e.parentElement) if (getComputedStyle(e).overflow !== "visible") { q = e.getBoundingClientRect(); k = { left: Math.max(k.left, q.left), right: Math.min(k.right, q.right), top: Math.max(k.top, q.top), bottom: Math.min(k.bottom, q.bottom) }; }
return k;
}
around().forEach(function (e) {
var c = e.getBoundingClientRect(), k; if (!c.width || c.right <= l || c.left >= r || c.bottom <= t || c.top >= b) return;
if (e.checkVisibility ? !e.checkVisibility({ opacityProperty: true, visibilityProperty: true, checkOpacity: true, checkVisibilityCSS: true }) : getComputedStyle(e).visibility !== "visible") return;
k = frame(e); if (e.matches(PRESS) && (c.width < 300 || c.height < 120)) add(c, k);
[].forEach.call(e.childNodes, function (n) { if (n.nodeType !== 3 || !n.data.trim()) return; var q = document.createRange(); q.selectNodeContents(n); [].forEach.call(q.getClientRects(), function (c) { add(c, k); }); });
});
return out;
}
function free(all, l, t, r, b) { return !all.some(function (c) { return c.right > l && c.left < r && c.bottom > t && c.top < b; }); }
function clear(l, t, r, b) { return free(ground(l, t, r, b), l, t, r, b); }
var ask = YK.ask = { at: at, btn: btn, place: place, side: side, clear: clear }, small = window.matchMedia("(max-width: 1000px)"), rest = 0, up = 0;
function side() { var s = getComputedStyle(btn); return { r: window.innerWidth - parseFloat(s.right), b: window.innerHeight - parseFloat(s.bottom) + up, d: btn.offsetWidth, w: word.offsetWidth, up: up }; }
function set(state, has) { at.dataset.at = state; at.classList.toggle("has-word", !!has); }
function place(must) {
var f = document.activeElement, s = side(), all, first = small.matches ? s.w : s.d, was = at.dataset.at, u;
must = must === true || f === btn && btn.matches(":focus-visible");
if (ask.open || f && f.matches(FIELD) && !at.contains(f)) { set("away"); return; }
all = ground(s.r - s.w - 8, window.innerHeight * .5, s.r + 2, window.innerHeight);
var high = window.scrollY < window.innerHeight / 2; if (!high) first = s.d;
function slot(w) { for (var v = 0; s.b - v - s.d - 4 > window.innerHeight * .5; v += 4) if (free(all, s.r - w - 4, s.b - v - s.d - 4, s.r + 2, s.b - v + 4)) return v; return -1; }
u = slot(first); if (u < 0 && small.matches) u = slot(first = s.d); if (u < 0) { if (!must) { set("away"); return; } u = 0; first = s.d; }
if (u !== up && was === "out") { set("away"); clearTimeout(rest); rest = setTimeout(place, 260); if (!must) return; }
if (u !== up) { up = u; at.style.setProperty("--up", u + "px"); btn.getBoundingClientRect(); }
set("out", high && (first === s.w || free(all, s.r - s.w - 8, s.b - u - s.d - 4, s.r - s.d, s.b - u + 4)));
}
function soon() { clearTimeout(rest); rest = setTimeout(function () { place(); rest = setTimeout(place, 900); }, 280); }
var busy = 0, from = window.scrollY;
window.addEventListener("scroll", function () {
moved = performance.now(); soon(); if (at.dataset.at !== "out" || btn.matches(":focus-visible")) return;
if (small.matches) { if (Math.abs(window.scrollY - from) > 8) set("away"); return; }
at.classList.remove("has-word"); if (!busy) busy = setTimeout(function () { busy = 0; var s = side(); if (at.dataset.at === "out" && !clear(s.r - s.d - 4, s.b - up - s.d - 4, s.r + 2, s.b - up + 4)) set("away"); }, 150);
}, { passive: true });
window.addEventListener("touchstart", function () { from = window.scrollY; }, { passive: true });
["resize", "load", "focusin", "focusout", "click"].forEach(function (n) { window.addEventListener(n, soon); });
setInterval(function () {
var s = side(), w = at.classList.contains("has-word") ? s.w : s.d; if (at.dataset.at === "out" && !document.hidden && !clear(s.r - w - 2, s.b - up - s.d - 2, s.r + 1, s.b - up + 2)) place();
}, 1000);
place();
function fetchIt() {
if (!got && !ask.texts) { ask.texts = fetch(at.dataset.texts); ask.texts.catch(function () { ask.texts = null; }); }
return got = got || new Promise(function (ok, no) {
var s = document.createElement("script"); s.src = at.dataset.panel; s.onload = ok; s.onerror = function () { got = null; no(); }; document.head.append(s);
});
}
function open(id) { fetchIt().then(function () { ask.show(id); }, function () { location.hash = "contact"; }); }
["pointerenter", "touchstart", "focus"].forEach(function (n) { btn.addEventListener(n, function () { fetchIt().catch(function () {}); }, { passive: true }); });
btn.addEventListener("click", function () { open(); });
function calm() { if (!(navigator.connection && navigator.connection.saveData)) (window.requestIdleCallback || setTimeout)(function () { fetchIt().catch(function () {}); }, { timeout: 3000 }); }
if (document.readyState === "complete") setTimeout(calm, 1500); else window.addEventListener("load", function () { setTimeout(calm, 1500); });
var want = YK.params.get("ask"); if (want !== null) open(want);
})();
});