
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
(function () {
"use strict";
var EASE = "cubic-bezier(.23,1,.32,1)", root = document.querySelector(".sp"); if (!root) return;
function all(sel, el) { return [].slice.call((el || root).querySelectorAll(sel)); }
function one(sel, el) { return (el || root).querySelector(sel); }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
var mouse = window.matchMedia("(hover: hover) and (pointer: fine)");
var follow = [], due = 0;
function run() { due = 0; follow.forEach(function (fn) { fn(window.innerHeight); }); }
function ask() { if (!due) due = requestAnimationFrame(run); }
function onScroll(fn) { if (!follow.length) { window.addEventListener("scroll", ask, { passive: true }); window.addEventListener("resize", ask); YK.onMotion(ask); } follow.push(fn); ask(); }
var cards = all(".pp-card").map(function (li, i) { return { i: i, li: li, a: one("a", li), frame: one(".pp-frame", li), box: one(".pp-in", li), big: !!li.closest(".pp-big"), k: 1, x: 0, y: 0, tx: 0, ty: 0, on: 0, want: 0, raf: 0 }; });
var large = cards.filter(function (c) { return c.big; });
var next = 0;
if (cards.length && !(navigator.connection && navigator.connection.saveData)) (function () {
var now = null, at = null, last = -1, since = 0, id = 0, soon = large[1];
function load(c) {
if (c.tpl || c.asked) return; c.asked = true;
fetch(c.a.href).then(function (r) { if (!r.ok) throw r.status; return r.text(); }).then(function (html) { c.tpl = new DOMParser().parseFromString(html, "text/html").querySelector("template[data-scene]"); step(); }).catch(function () { c.asked = false; });
}
function part(c) { var r = c.frame.getBoundingClientRect(); return r.height ? YK.sight(r).h / r.height : 0; }
function off(c) { var r = c.frame.getBoundingClientRect(); return Math.abs(r.top + r.height / 2 - window.innerHeight / 2); }
function turns() { return large.filter(function (c) { return c.near && c.tpl && part(c) >= .6; }); }
function after(list) { return list.filter(function (c) { return c.i > last; })[0]; }
function pick() {
if (at) return at.tpl ? at : null;
var small = mouse.matches ? [] : cards.filter(function (c) { return !c.big && c.near && c.asked && !c.once && part(c) === 1 && off(c) < window.innerHeight * .2; });
small.sort(function (a, b) { var d = off(a) - off(b); return Math.abs(d) < 2 ? a.i - b.i : d; });
if (small.length) { if (!small[0].tpl) return null; small[0].once = true; return small[0]; }
if (soon && last < 0 && part(soon) >= .6 && (soon.tpl || soon.asked)) return soon.tpl ? soon : null;
var list = turns(); return after(list) || list[0];
}
function step() {
clearTimeout(id); var t = performance.now(), sc = now && now.box.sc, c;
if (!YK.motionOn()) { if (now) YK.sceneEnd(now.box); now = null; return; }
if (now && (!sc || !sc.runs || (at ? at !== now : part(now) < .3 || t - since > 9200))) {
YK.sceneEnd(now.box); next = Math.max(next, t + (at && at !== now ? 0 : at || !after(turns()) ? 2400 : 900)); now = null;
}
if (!now && t >= next && (c = pick())) { now = c; since = t; if (c.big && c !== soon) last = c.i; soon = null; YK.scene(c.box, c.tpl); }
if (now || at || cards.some(function (c) { return c.near; })) id = setTimeout(step, 150);
}
function point(c) { at = c; next = c ? 0 : performance.now() + 900; if (c) load(c); step(); }
cards.forEach(function (c) {
c.a.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch") point(c); });
c.a.addEventListener("pointerleave", function (e) { if (e.pointerType === "touch" || at !== c) return; if (!c.big) YK.sceneEnd(c.box); point(null); });
c.a.addEventListener("focus", function () { if (c.a.matches(":focus-visible")) point(c); });
c.a.addEventListener("blur", function () { if (at === c) point(null); });
});
YK.onMotion(step);
window.addEventListener("pageshow", function (e) { if (e.persisted) { at = null; next = performance.now() + 1000; step(); } });
if ("IntersectionObserver" in window) (window.requestIdleCallback || function (fn) { setTimeout(fn, 600); })(function () {
next = Math.max(next, performance.now() + 600);
var io = new IntersectionObserver(function (es) {
es.forEach(function (e) { var c = cards.filter(function (c) { return c.li === e.target; })[0]; c.near = e.isIntersecting; if (c.near && (c.big || !mouse.matches) && YK.motionOn()) load(c); }); step();
}, { rootMargin: "400px 0px" });
cards.forEach(function (c) { io.observe(c.li); });
YK.onMotion(function (on) { if (on) cards.forEach(function (c) { if (c.near && (c.big || !mouse.matches)) load(c); }); });
});
})();
function lay(f) {
f.frame.style.transform = f.k < 1 ? "scale(" + (.94 + .06 * f.k).toFixed(4) + ")" : "";
f.box.style.transform = f.k < 1 || f.x || f.y || f.on ? "translate(" + f.x.toFixed(2) + "px," + f.y.toFixed(2) + "px) scale(" + (1 + .06 * (1 - f.k) + .025 * f.on).toFixed(4) + ")" : "";
}
large.forEach(function (f) {
function lean() {
f.raf = 0; f.x += (f.tx - f.x) * .12; f.y += (f.ty - f.y) * .12; f.on += (f.want - f.on) * .12;
var done = Math.abs(f.tx - f.x) + Math.abs(f.ty - f.y) < .05 && Math.abs(f.want - f.on) < .01; if (done) { f.x = f.tx; f.y = f.ty; f.on = f.want; }
lay(f); if (!done) f.raf = requestAnimationFrame(lean);
}
function to(x, y, on) { f.tx = x; f.ty = y; f.want = on; if (!f.raf) f.raf = requestAnimationFrame(lean); }
f.frame.addEventListener("pointermove", function (e) { if (e.pointerType === "touch" || !YK.motionOn()) return; var r = f.frame.getBoundingClientRect(); to((.5 - (e.clientX - r.left) / r.width) * 10, (.5 - (e.clientY - r.top) / r.height) * 8, 1); });
f.frame.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch") to(0, 0, 0); });
YK.onMotion(function (on) { if (!on && !document.hidden) to(0, 0, 0); });
});
if (large.length) onScroll(function (h) {
var on = YK.motionOn() || document.hidden;
large.map(function (f) { return f.li.getBoundingClientRect().top; }).forEach(function (top, i) { var f = large[i], k = on ? clamp((h - top) / (h * .45), 0, 1) : 1; k = 1 - (1 - k) * (1 - k); if (k !== f.k) { f.k = k; lay(f); } });
});
if (cards.length) (function () {
var buttons = all(".pp-filters button"), strip = one(".pp-filters"), live = one("[data-shown]"), yours = one(".pp-yours"), more = one(".pp-more"), items = cards.map(function (c) { return c.li; }).concat(yours);
function move(li, frames, way) { if (YK.motionOn() && li.animate) li.animate(frames, way); }
function rects() { return items.map(function (li) { return li.hidden ? null : li.getBoundingClientRect(); }); }
function choose(b, quiet) {
var id = b.dataset.filter, was = rects(), n = 0, h = window.innerHeight, end = performance.now() + 900;
root.classList.add("is-used"); root.classList.toggle("is-cut", id !== "all"); more.hidden = id !== "all";
buttons.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
cards.forEach(function (c) { c.li.hidden = id !== "all" && c.li.dataset.group !== id; });
strip.scrollTo({ left: b.offsetLeft - (strip.clientWidth - b.offsetWidth) / 2, behavior: quiet || !YK.motionOn() ? "instant" : "smooth" });
if (quiet) return;
rects().forEach(function (r, i) {
if (!r) return; var o = was[i], x, y;
if (r.top > h * 1.2 && !(o && o.top < h)) return;
if (!o) { move(items[i], [{ opacity: 0, transform: "translateY(28px)" }, { opacity: 1, transform: "none" }], { duration: 480, delay: Math.min(n++, 8) * 35, easing: EASE, fill: "backwards" }); return; }
x = o.left - r.left; y = clamp(o.top - r.top, -600, 600); if (x || y) move(items[i], [{ transform: "translate(" + x + "px," + y + "px)" }, { transform: "none" }], { duration: 560, easing: EASE });
});
(function open() { ask(); if (performance.now() < end) requestAnimationFrame(open); })();
live.textContent = live.dataset.shown + " " + cards.filter(function (c) { return !c.li.hidden; }).length;
history.replaceState(Object.assign({}, history.state, { filter: id }), "");
}
buttons.forEach(function (b) { b.addEventListener("click", function () { choose(b); }); });
var kept = history.state && history.state.filter, b = kept && kept !== "all" && buttons.filter(function (x) { return x.dataset.filter === kept; })[0]; if (b) choose(b, true);
var turn = 0, before = 0, io = "IntersectionObserver" in window && new IntersectionObserver(function (es) {
es.forEach(function (e) {
if (!e.isIntersecting) return; io.unobserve(e.target); if (e.boundingClientRect.top < window.innerHeight * .6) return;
var t = performance.now(), from = { transform: "translateY(28px)" }, to = { transform: "none" }; turn = t - before > 90 ? 0 : turn + 1; before = t;
if (!e.target.closest(".pp-big")) { from.opacity = 0; to.opacity = 1; }
move(e.target, [from, to], { duration: 560, delay: Math.min(turn, 6) * 50, easing: EASE, fill: "backwards" });
});
});
if (io && !YK.comes) items.slice(2).forEach(function (li) { io.observe(li); });
})();
if (cards.length) {
YK.picOf = function (slug, leaving, was) {
var nav = performance.getEntriesByType("navigation")[0], c = cards.filter(function (c) { return c.li.dataset.slug === slug && !c.li.hidden; })[0], v; if (!c) return null;
if (was && nav && nav.type === "back_forward" && Math.abs(window.scrollY - was.y) > 1) window.scrollTo({ top: was.y, behavior: "instant" });
v = YK.sight(c.frame.getBoundingClientRect()); if (v.w < 20 || v.h < 20) return null;
if (leaving) { YK.sceneEnd(c.box); c.frame.classList.add("is-off"); }
return { el: c.frame };
};
window.addEventListener("pageshow", function (e) { if (e.persisted) cards.forEach(function (c) { c.frame.classList.remove("is-off"); }); });
}
var flow = one(".hw-flow canvas");
if (flow) (function () {
var gates = all(".hw-flow li"), C, dots = [], X = [], ink = "", px = -1e4, py = 0, hover = 0, rnd = YK.rnd(41);
function size() {
C = YK.canvas(flow); var box = flow.getBoundingClientRect(), rows = C.w < 700 ? 6 : 9, gap = C.w < 700 ? 13 : 19, n = Math.round(C.w * 1.15 / gap) * rows; X = gates.map(function (g) { return g.getBoundingClientRect().left - box.left; });
C.top = 10; C.high = gates[0].firstElementChild.offsetTop - 26; C.gap = gap;
rnd = YK.rnd(41); dots = []; for (var i = 0; i < n; i++) dots.push({ p: Math.floor(i / rows) * rows / n, row: (i % rows + .5) / rows, y: rnd(), j: rnd() - .5, w: rnd() * 6.28, r: rnd(), out: rnd() < .16 });
ink = getComputedStyle(root).color;
}
function step(x, at) { var k = clamp((x - at) / (C.w * .13) + .25, 0, 1); return k * k * (3 - 2 * k); }
function draw(now) {
if (!C) size(); var g = C.ctx, t = now / 1000, w = C.w * 1.15; g.clearRect(0, 0, C.w, flow.height); g.fillStyle = ink;
hover += ((px > -1e3 ? 1 : 0) - hover) * .08;
dots.forEach(function (d) {
var p = (d.p + t * .012) % 1, line = p * w - C.w * .075, a = step(line, X[0]), b = step(line, X[1]), c = step(line, X[2]), o = a * .34 + b * .36 + c * .3;
var x = line + d.j * 190 * (1 - o) * (1 - b * .6), y = d.y + Math.sin(t * .5 + d.w) * .035 * (1 - o), mid = .5 + (d.row - .5) * .62;
y = C.top + C.high * (y + (mid - y) * o);
var light = .2 + d.r * .4; light += (.92 - light) * o; if (d.out) light *= 1 - b;
var dx = x - px, dy = y - py, far = Math.sqrt(dx * dx + dy * dy); if (far < 90 && hover > .02) { var push = (1 - far / 90) * 26 * hover * (1 - o * .7); x += dx / (far + 1) * push; y += dy / (far + 1) * push; }
light *= clamp(x / 90, 0, 1) * clamp((C.w - x) / 90, 0, 1); if (light < .02) return;
var s = 1.1 + d.r * 1.5 * (1 - o) + o * .9; g.globalAlpha = light; g.beginPath(); g.arc(x, y, s, 0, 6.2832); g.fill();
});
g.globalAlpha = 1;
}
var loop = new YK.Loop(flow, draw, 40), box = flow.parentElement;
function again() { C = null; if (YK.motionOn()) loop.kick(); else loop.still(); }
again(); if (document.fonts) document.fonts.ready.then(again);
window.addEventListener("resize", YK.debounce(again, 120)); window.addEventListener("themechange", function () { requestAnimationFrame(again); });
YK.onMotion(function (on) { if (!on && !document.hidden) loop.still(); });
box.addEventListener("pointermove", function (e) { if (e.pointerType === "touch") return; var r = flow.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; });
box.addEventListener("pointerleave", function () { px = -1e4; });
})();
function player(scene, tell) {
var runs = [], shown = false, seen = false, ready = false;
function add(el, frames, start, long, easing) { if (el) runs.push(el.animate(frames, { delay: start, duration: long, easing: easing || EASE, fill: "backwards" })); }
function stand() { runs.forEach(function (a) { a.cancel(); }); runs = []; scene.classList.remove("hw-wait"); }
function play() { stand(); if (YK.motionOn() && scene.animate) tell(add); }
all(".hw-task, .hw-check, .hw-end", scene).forEach(function (el) { el.setAttribute("data-m", ""); });
if (YK.motionOn() && scene.animate && "IntersectionObserver" in window && scene.getBoundingClientRect().top > window.innerHeight * .8) scene.classList.add("hw-wait");
YK.inView(scene, function () { seen = true; if (!shown) { shown = true; play(); } else runs.forEach(function (a) { if (a.playState === "paused") a.play(); }); }, function () { seen = false; runs.forEach(function (a) { if (a.playState === "running") a.pause(); }); }, { threshold: scene.offsetHeight > window.innerHeight * .8 ? .2 : .45 });
YK.onMotion(function (on) { if (!on && !document.hidden) stand(); });
var again = one(".hw-again", scene); if (again) again.addEventListener("click", play);
}
var SHOW = [{ opacity: 0 }, { opacity: 1 }];
var tellers = [
function (add, s) {
var low = window.innerWidth <= 600, tasks = all(".hw-lane:not(.is-model) .hw-task", s), say = one(".is-say", s), model = one(".is-model .hw-who", s), order = low ? [tasks[0], tasks[1], say, tasks[2]] : [tasks[2], tasks[1], say, tasks[0]], t = 200;
all("svg, b", model).forEach(function (x) { add(x, [{ opacity: .35 }, { opacity: .35, offset: .92 }, { opacity: 1 }], 0, 2900, "linear"); });
add(one(".is-asleep", model), [{ opacity: 1 }, { opacity: 1, offset: .92 }, { opacity: 0 }], 0, 2900, "linear"); add(one(".is-awake", model), [{ opacity: 0 }, { opacity: 0, offset: .96 }, { opacity: 1 }], 0, 3000, "linear");
order.forEach(function (el) {
var r = el.getBoundingClientRect(), x = low ? window.innerWidth - 16 - r.right : el.closest(".hw-lane").getBoundingClientRect().left + 2 - r.left;
add(el, [{ opacity: 0 }, { opacity: 1 }], t, 220, "linear");
add(el, [{ transform: "translateX(" + x + "px) scale(.8)" }, { transform: "translateX(" + x + "px)", offset: .3 }, { transform: "none" }], t, 1000, "cubic-bezier(.5,0,.1,1)");
add(el.querySelector("i"), [{ transform: "scaleX(0)" }, { transform: "none" }], t + 900, 700);
if (el === say) add(one("svg", model), [{ transform: "none" }, { transform: "scale(1.5) rotate(45deg)", offset: .4 }, { transform: "rotate(90deg)" }], t + 900, 900);
t += 900;
});
},
function (add, s) {
var t = 200;
all(".hw-run", s).forEach(function (run) {
all(".hw-check", run).forEach(function (row) {
add(row, [{ opacity: 0 }, { opacity: .4 }], 0, 200, "linear"); runsOn(row, t); t += 480;
});
add(one(".hw-end", run), SHOW, t, 260, "linear"); add(one(".hw-end", run), [{ transform: "translateY(10px)" }, { transform: "none" }], t, 520); t += 760;
});
function runsOn(row, at) {
add(row, [{ opacity: .4 }, { opacity: 1 }], at, 260, "linear");
add(one(".hw-mark", row), [{ transform: "scale(0)" }, { transform: "scale(1.12)", offset: .6 }, { transform: "none" }], at, 520);
add(one("span", row), SHOW, at + 160, 260, "linear");
}
}
];
all(".hw-scene").slice(0, tellers.length).forEach(function (s, i) { player(s, function (add) { tellers[i](add, s); }); });
var cut = one(".hw-cut");
if (cut) (function () {
var box = one(".hw-break"), say = one("[role=status]", cut.parentElement), ids = []; box.classList.add("hw-live");
function set(broken) { box.classList.toggle("is-broken", broken); cut.textContent = broken ? cut.dataset.fix : cut.dataset.break; }
function quiet() { ids.forEach(clearTimeout); ids = []; }
cut.addEventListener("click", function () { quiet(); var b = !box.classList.contains("is-broken"); set(b); say.textContent = b ? say.dataset.no : say.dataset.ok; });
var told = false;
YK.inView(box, function () { if (told || !YK.motionOn()) return; told = true; ids = [setTimeout(set, 3400, true), setTimeout(set, 6600, false)]; }, null, { threshold: .4 });
YK.onMotion(function (on) { if (!on && ids.length) { quiet(); set(false); } });
})();
var sorting = one(".hw-sorting");
if (sorting) all("li", sorting).forEach(function (li) {
var buttons = all("button", li), why = one(".hw-why", li);
buttons.forEach(function (b, i) {
b.addEventListener("click", function () {
var ok = String(i) === li.dataset.to; li.classList.toggle("is-no", !ok);
buttons.forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
why.textContent = (ok ? sorting.dataset.right : sorting.dataset.wrong) + " " + why.dataset.why;
});
});
});
var review = one(".hw-review");
if (review) (function () {
var scene = review.closest(".hw-scene"), list = one(".hw-code", review), rows = all("li", list), buttons = all("button", list), why = one(".hw-why", review), stages = all(".hw-stages li", review), d = review.dataset;
var finished = { why: why.textContent, sent: d.sent }, runs = [], ids = [], used = false;
function stage(i) { stages.forEach(function (s, k) { s.classList.toggle("is-on", k === i); if (k === i) s.setAttribute("aria-current", "step"); else s.removeAttribute("aria-current"); }); }
function stand() { ids.forEach(clearTimeout); ids = []; runs.forEach(function (a) { a.cancel(); }); runs = []; scene.classList.remove("hw-wait"); }
function number() { all(".hw-n", list).forEach(function (n, i) { n.textContent = i + 1; }); }
function reset(marked) {
stand(); rows.forEach(function (li) { list.appendChild(li); }); number(); list.classList.remove("is-done");
buttons.forEach(function (b) { var m = marked && b.hasAttribute("data-bad"); b.className = m ? "is-marked" : ""; one(".hw-sign", b).textContent = m ? finished.sent : d.send; });
why.textContent = marked ? finished.why : ""; stage(1);
}
function write() {
if (!YK.motionOn() || !list.animate) return;
scene.classList.remove("hw-wait"); stage(0);
rows.forEach(function (li, i) { runs.push(li.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: 420, delay: 200 + i * 450, easing: EASE, fill: "backwards" })); });
ids.push(setTimeout(stage, 200 + rows.length * 450, 1));
}
function press(b) {
if (list.classList.contains("is-done")) return;
used = true; stand(); stage(1);
var sign = one(".hw-sign", b);
if (!b.hasAttribute("data-bad")) { b.className = "is-no"; sign.textContent = d.kept; why.textContent = b.dataset.wrong; return; }
list.classList.add("is-done"); buttons.forEach(function (x) { x.className = ""; }); b.className = "is-marked"; sign.textContent = d.sent; why.textContent = d.right;
ids.push(setTimeout(function () {
var li = b.parentElement, next = li.nextElementSibling, a = li.getBoundingClientRect().top, z = next.getBoundingClientRect().top;
list.insertBefore(next, li); number(); b.className = ""; sign.textContent = d.send;
var fresh = one("button", next); fresh.className = "is-new"; one(".hw-sign", fresh).textContent = d.new;
stage(2); why.textContent = d.right + " " + d.fixed;
if (YK.motionOn() && li.animate) [[li, a], [next, z]].forEach(function (p) { runs.push(p[0].animate([{ transform: "translateY(" + (p[1] - p[0].getBoundingClientRect().top) + "px)" }, { transform: "none" }], { duration: 520, easing: EASE })); });
}, 1100));
}
buttons.forEach(function (b) { b.addEventListener("click", function () { press(b); }); });
one(".hw-again", scene).addEventListener("click", function () { used = true; reset(false); write(); });
if (YK.motionOn() && list.animate && "IntersectionObserver" in window) {
var below = scene.getBoundingClientRect().top > window.innerHeight * .8, seen = false;
reset(false); rows.forEach(function (li) { li.setAttribute("data-m", ""); }); if (below) scene.classList.add("hw-wait");
YK.inView(list, function () { if (!seen && !used) write(); seen = true; }, null, { threshold: .4 });
}
YK.onMotion(function (on) { if (on || document.hidden) return; if (used) scene.classList.remove("hw-wait"); else reset(true); });
})();
var line = one(".yr-line");
if (line) (function () {
var fill = document.createElement("i"), items = all(":scope > li", line); fill.setAttribute("aria-hidden", "true"); line.appendChild(fill); line.classList.add("is-live");
onScroll(function (h) {
var on = YK.motionOn() || document.hidden, r = line.getBoundingClientRect(), tops = items.map(function (li) { return li.getBoundingClientRect().top; }), y = h * .66;
fill.style.transform = on ? "scaleY(" + clamp((y - r.top - 14) / Math.max(1, r.height - 14), 0, 1).toFixed(4) + ")" : "none";
items.forEach(function (li, i) { li.classList.toggle("is-past", !on || tops[i] + 14 <= y); });
});
})();
var axis = one(".yr-axis"); if (axis) YK.inView(axis, function () { axis.classList.add("yr-seen"); }, function () { axis.classList.remove("yr-seen"); }, { threshold: .1 });
if (axis) (function () {
var needle = one(".yr-needle", axis), tag = one("b", needle), rows = all(".yr-row", axis), then = one(".yr-then"), month = one("b", then), items = all("li", then);
function num(s) { return +s.slice(0, 4) * 12 + +s.slice(5, 7) - 1; }
function text(m) { return ("0" + (m % 12 + 1)).slice(-2) + "/" + Math.floor(m / 12); }
var from = rows.map(function (r) { return num(r.dataset.from); }), a = Math.min.apply(null, from), late = from.indexOf(Math.max.apply(null, from));
var b = Math.round(a + (from[late] - a) * 100 / +rows[late].dataset.x), at = b - 1, slots = [];
rows.forEach(function (r, i) {
var to = r.dataset.to ? num(r.dataset.to) : b, s = 0; while (slots[s] && slots[s].some(function (x) { return from[i] <= x[1] && x[0] <= to; })) s++;
(slots[s] = slots[s] || []).push([from[i], to]); items[i].style.setProperty("--slot", s + 1);
});
function show(m) {
at = m; var names = [];
rows.forEach(function (r, i) {
var on = from[i] <= m && m <= (r.dataset.to ? num(r.dataset.to) : b - 1);
r.classList.toggle("is-then", on); items[i].hidden = !on;
if (on) names.push(one("span", r).textContent);
});
month.textContent = tag.textContent = text(m);
axis.setAttribute("aria-valuenow", m); axis.setAttribute("aria-valuetext", text(m) + ": " + names.join("; "));
}
function place(f, gliding) {
needle.style.left = gliding ? "100%" : f * 100 + "%"; needle.style.transform = gliding ? "translateX(" + ((f - 1) * axis.clientWidth).toFixed(1) + "px)" : "";
needle.classList.toggle("is-start", f < .06); needle.classList.toggle("is-end", f > .94);
}
function pick(f, gliding) {
place(f, gliding); axis.classList.add("is-picking");
show(a + Math.min(b - a - 1, Math.floor(f * (b - a))));
}
var home = 1, wait = 0, frame = 0, ran = false;
function rest() { place(home); axis.classList.remove("is-picking"); show(b - 1); }
function stop() { ran = true; clearTimeout(wait); cancelAnimationFrame(frame); }
function run() {
var t0 = 0, first = .5 / (b - a); ran = true;
frame = requestAnimationFrame(function step(t) {
if (!YK.motionOn()) { rest(); return; }
t0 = t0 || t; var k = Math.min(1, (t - t0) / 1600), e = k < .5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k);
if (k < 1) { pick(first + (home - first) * e, true); frame = requestAnimationFrame(step); } else rest();
});
}
function move(e) { var r = axis.getBoundingClientRect(); pick(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))); }
axis.removeAttribute("aria-hidden");
[["role", "slider"], ["tabindex", "0"], ["aria-label", axis.dataset.label], ["aria-valuemin", a], ["aria-valuemax", b - 1]].forEach(function (x) { axis.setAttribute(x[0], x[1]); });
["pointermove", "pointerdown", "keydown", "focus"].forEach(function (n) { axis.addEventListener(n, stop); });
axis.addEventListener("pointermove", move); axis.addEventListener("pointerdown", move);
YK.inView(axis, function () { if (ran || !YK.motionOn()) return; clearTimeout(wait); wait = setTimeout(run, 1400); }, function () { clearTimeout(wait); }, { threshold: .6 });
YK.onMotion(function (on) { if (!on && !document.hidden) { stop(); rest(); } });
needle.hidden = false;
axis.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") rest(); });
axis.addEventListener("blur", rest);
axis.addEventListener("keydown", function (e) {
var m = { ArrowLeft: at - 1, ArrowDown: at - 1, ArrowRight: at + 1, ArrowUp: at + 1, Home: a, End: b - 1 }[e.key]; if (m === undefined) return;
e.preventDefault(); m = Math.max(a, Math.min(b - 1, m)); pick((m - a + .5) / (b - a));
});
rest();
})();
var certs = one(".yr-certs ul");
if (certs) (function () {
var li = all("li", certs), runs = [], fns = [], seen = false, state = "";
function landed(i) { li[i].landed = true; if (fns[i]) fns[i](YK.motionOn()); }
function light() {
var box = certs.getBoundingClientRect(), wide = 180;
li.forEach(function (el) {
var x = el.getBoundingClientRect().left - box.left, at = function (v) { return "translateX(" + (v - x).toFixed(1) + "px) skewX(-18deg)"; };
runs.push(el.firstElementChild.animate([{ transform: at(-wide * 1.6) }, { transform: at(box.width + wide * .6) }], { duration: 900, easing: "cubic-bezier(.4,0,.4,1)", pseudoElement: "::before" }));
});
}
YK.signs(certs, function (el, fn) { var i = li.indexOf(el); if (!state || el.landed) fn(false); else fns[i] = fn; });
YK.arrived(one("[data-spot]", certs), function (moves) {
seen = true; if (state !== "pile") return;
var from = li.map(function (el) { return getComputedStyle(el).transform; }); certs.classList.remove("is-pile"); state = "deal";
li.forEach(function (el, i) {
if (!moves || !el.animate) { landed(i); return; }
var run = el.animate([{ transform: from[i] }, { transform: "none" }], { duration: 700, delay: i * 70, easing: EASE, fill: "backwards" }); runs.push(run);
run.onfinish = function () { landed(i); if (i === li.length - 1 && YK.motionOn()) light(); };
});
});
if (!seen) { state = "pile"; certs.classList.add("is-pile"); }
YK.onMotion(function (on) { if (!on) runs.splice(0).forEach(function (r) { r.finish(); }); });
})();
all(".yr-word").forEach(function (w) {
var span = one("span", w), i = one("i", w);
YK.arrived(w, function (moves) {
if (!moves) return; var way = { duration: 1100, delay: 120, easing: "cubic-bezier(.5,0,.1,1)", fill: "backwards" };
span.animate([{ transform: "translateX(-100%)" }, {}], way); i.animate([{ transform: "translateX(100%)" }, {}], way);
});
});
var uses = one(".yr-uses");
if (uses) (function () {
var buttons = all(".yr-tools dl button"), list = one("ul", uses), items = all("li", uses), name = one("b", uses), rest = one(".yr-all", uses), FIRST = 6, chosen = null;
function choose(b, quiet, whole) {
var slugs = b.dataset.uses.split(" "), n = 0, met = 0, few = !whole && slugs.length > FIRST; chosen = b;
buttons.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); name.textContent = b.textContent; list.classList.toggle("is-few", slugs.length < 5); list.classList.toggle("is-all", !few && slugs.length > FIRST); rest.hidden = !few; rest.textContent = rest.dataset.all.replace("{n}", slugs.length);
items.forEach(function (li) {
var was = li.hidden; li.hidden = slugs.indexOf(li.dataset.slug) < 0 || ++met > FIRST && few; if (li.hidden || quiet || whole && !was || !YK.motionOn() || !li.animate) return;
li.animate([{ opacity: 0, transform: "translateY(16px) scale(.96)" }, { opacity: 1, transform: "none" }], { duration: 440, delay: Math.min(n++, 10) * 28, easing: EASE, fill: "backwards" });
});
}
buttons.forEach(function (b) { b.addEventListener("click", function () { choose(b); }); });
rest.addEventListener("click", function () { choose(chosen, false, true); var next = all("li:not([hidden]) a", list)[FIRST]; if (next) next.focus({ preventScroll: true }); });
function many(x) { return x.dataset.uses.split(" ").length; }
choose(buttons.reduce(function (m, x) { return many(x) > many(m) ? x : m; }), true);
})();
})();
