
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
(function () {
"use strict";
var YK = window.YK;
function roll(v) {
var on = false;
function play() {
if (!v.src) v.src = v.dataset.src;
var p = v.play(); if (p) p.catch(function () {});
}
YK.inView(v, function () { on = true; if (YK.motionOn()) play(); }, function () { on = false; v.pause(); }, { threshold: .35 });
YK.onMotion(function (yes) { if (yes && on) play(); else v.pause(); });
v.addEventListener("click", function () { if (v.paused) play(); else v.pause(); });
}
function still(box) {
var tpl = document.querySelector("template[data-scene]"), id; if (!tpl) return;
YK.inView(box, function () { id = setTimeout(YK.scene, 700, box, tpl); }, function () { clearTimeout(id); YK.sceneEnd(box); }, { threshold: .4 });
box.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") YK.scene(box, tpl); });
YK.onMotion(function (yes) { if (!yes) YK.sceneEnd(box); });
}
function team(sec) {
var map = sec.querySelector(".tm-map"), grain = map.querySelector(".tm-grain"), tg = map.querySelector(".tm-tg .tm-node"), hub = map.querySelector(".tm-hub .tm-node");
var rows = [].slice.call(map.querySelectorAll(".tm-roles li")), paths = [].slice.call(map.querySelectorAll(".tm-fan path")), svg = map.querySelector(".tm-fan"), say = sec.querySelector("[role=status]");
var run = null, timer = 0, seen = false, own = false, turn = 0, order = [1, 4, 0, 6, 2, 8, 3, 5, 7];
var keys = rows.map(function (li, i) {
var b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-pressed", "false");
while (li.firstChild) b.appendChild(li.firstChild);
li.appendChild(b);
b.addEventListener("click", function () { own = true; clearTimeout(timer); say.textContent = say.dataset.sent.replace("{r}", b.querySelector("b").textContent); send(i); });
return b;
});
function light(i) {
rows.forEach(function (li, k) { li.classList.toggle("is-lit", k === i); keys[k].setAttribute("aria-pressed", k === i); paths[k].classList.toggle("is-lit", k === i); });
if (i >= 0) svg.firstElementChild.appendChild(paths[i]);
}
function way(i) {
var m = map.getBoundingClientRect(), at = function (el) { var r = el.getBoundingClientRect(); return [r.left - m.left + r.width / 2, r.top - m.top + r.height / 2]; };
var pts = [at(tg), at(hub)], f = svg.getBoundingClientRect(), k, q;
if (f.width) { var len = paths[i].getTotalLength(); for (k = 0; k <= 24; k++) { q = paths[i].getPointAtLength(len * k / 24); pts.push([f.left - m.left + q.x / 100 * f.width, f.top - m.top + q.y / 900 * f.height]); } }
else { var r = rows[i].getBoundingClientRect(), x = r.left - m.left, y = r.top - m.top + r.height / 2; pts.push([x, y], [x + 22, y]); }
return pts;
}
function send(i) {
if (run) { run.onfinish = null; run.cancel(); run = null; }
if (!YK.motionOn() || !grain.animate) { light(i); return; }
light(-1);
var pts = way(i), far = [0], k;
for (k = 1; k < pts.length; k++) far.push(far[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
run = grain.animate(pts.map(function (p, n) { return { transform: "translate(" + p[0] + "px," + p[1] + "px)", opacity: 1, offset: far[n] / far[far.length - 1] }; }), { duration: 700, easing: "cubic-bezier(.45,0,.25,1)" });
run.onfinish = function () { run = null; light(i); };
setTimeout(function () { if (run) hub.animate([{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }], { duration: 320 }); }, 230);
}
function round() {
clearTimeout(timer); if (own || !seen || !YK.motionOn()) return;
send(order[turn++ % order.length]); timer = setTimeout(round, 2800);
}
YK.inView(map, function () { seen = true; timer = setTimeout(round, 500); }, function () { seen = false; clearTimeout(timer); }, { threshold: .25 });
YK.onMotion(function (yes) { if (yes) { round(); return; } clearTimeout(timer); if (run) run.finish(); });
runs(sec.querySelector(".tm-runs"));
}
function runs(box) {
function none() { if (box.getBoundingClientRect().top >= window.innerHeight) box.hidden = true; }
fetch("/api/pulse.json", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (data) {
if (!data || !data.day) return none();
var day = function (t) { return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Prague" }).format(t); }, now = Date.now(), today = day(now), n = 0, say = box.dataset.today;
if (data.day === today && data.runs > 0) n = data.runs;
else { n = data.day === today ? data.yesterday : (data.day === day(now - 864e5) && now - Date.parse(data.at) < 18e5 ? data.runs : 0); say = box.dataset.yesterday; }
if (!(n > 0)) return none();
box.querySelector("b").textContent = say.replace("{n}", n.toLocaleString(YK.lang)).replace("{runs}", n === 1 ? box.dataset.one : box.dataset.many);
box.classList.remove("waits");
}).catch(none);
}
function talk(li, i) {
if (YK.motionOn() && li.animate) li.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: 250 + i * 420, easing: "cubic-bezier(.23,1,.32,1)", fill: "backwards" });
}
function init() {
var h1 = document.querySelector(".c-copy h1"), next = document.querySelector(".c-n");
if (!h1) return;
YK.vt(h1, "p-title");
var back = document.querySelector(".c-back"), all = (/^\/cs\//.test(location.pathname) ? "/cs" : "") + "/projects/", from = "", place = null;
try { var ref = new URL(document.referrer); if (ref.origin === location.origin) from = ref.pathname; place = JSON.parse(sessionStorage.getItem("yk-place")); } catch (e) {}
if (back && (from === all || /\/work\//.test(from) && place && /\/projects\/$/.test(place.page))) {
back.href = all;
if (from === all) back.addEventListener("click", function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button || history.length < 2 || location.hash) return; e.preventDefault(); history.back(); });
}
next.addEventListener("click", function (e) {
if (e.metaKey || e.ctrlKey || e.shiftKey || e.button || !YK.motionOn()) return;
YK.vt(h1); YK.vt(next.querySelector("b"), "p-title");
});
window.addEventListener("pageshow", function (e) { if (e.persisted) { YK.vt(next.querySelector("b")); YK.vt(h1, "p-title"); } });
var pic = document.querySelector(".c-pic > div"), shots = document.querySelectorAll(".c-panel .ex-shot"), real = shots.length === 1 ? shots[0] : document.querySelector(".c-panel");
var onward = next.querySelector(".c-np");
YK.onward = next.dataset.slug;
YK.picOf = function (slug, leaving) {
if (slug === YK.onward) return { el: onward };
if (leaving && pic && pic.sc) { YK.sceneEnd(pic); pic.sc.style.display = "none"; }
return pic ? { el: pic } : real && { el: real, mix: true };
};
window.addEventListener("pageshow", function (e) { if (e.persisted && pic && pic.sc) pic.sc.style.display = ""; });
document.querySelectorAll("video.loop").forEach(roll);
document.querySelectorAll(".c-pic > div").forEach(still);
document.querySelectorAll(".tk > ol > li").forEach(talk);
document.querySelectorAll(".tm").forEach(team);
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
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
