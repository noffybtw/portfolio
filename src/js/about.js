/* about.js - experience, certificates, tools, languages. The certificates carry signs of grains: they gather when the card is seen, live under the pointer and stand still the rest of the time */
(function () {
  "use strict";
  var box = document.querySelector(".about"); if (!box) return;
  var certs = box.querySelector(".certs"), langs = box.querySelector(".langs"), fine = window.matchMedia("(hover: hover) and (pointer: fine)");

  [].forEach.call(box.querySelectorAll("ul.xp"), function (x) { YK.inView(x, function () { x.classList.add("live"); }, function () { x.classList.remove("live"); }, { threshold: 0 }); });

  /* the lines of the languages run to their points once, when they are seen */
  if (YK.motionOn() && langs.getBoundingClientRect().top > window.innerHeight) {
    [].forEach.call(langs.children, function (li, i) { li.style.setProperty("--n", i); }); langs.classList.add("wait");
    YK.arrived(langs.children[1], function () { langs.classList.remove("wait"); });
  }

  /* ---------- the signs. make() lays the grains out, at() says where a grain is: t is the time the sign has lived, e how much it lives now (0 to 1). One unit is half the height of the sign ---------- */
  var rnd = Math.random, TAU = Math.PI * 2, TILT = .46;
  function many(n, fn) { var a = [], i; for (i = 0; i < n; i++) a.push(fn(i, i / n)); return a; }
  function near() { return (rnd() + rnd() - 1); }
  function round(v) { return v - Math.floor(v); }
  /* rows of words, as a text looks from far away */
  function text(rows, step) {
    var a = []; rows.forEach(function (row, r) { var x = row[0]; row.slice(1).forEach(function (w) { for (var i = 0, n = Math.round(w * 95); i < n; i++) a.push({ x: x + rnd() * w, y: r * step + near() * .045, r: r }); x += w + .1; }); });
    return a;
  }
  var SIGN = {
    /* two braces, and between them the answer streams through */
    api: { wide: 1.35, make: function () {
      var a = many(760, function (i) { var s = rnd() * 2 - 1, q = Math.abs(s), side = i % 2 ? 1 : -1, w = .035 + .035 * Math.sin(q * Math.PI); return { side: side, x: side * (.98 + .15 * Math.exp(-q / .07) - .17 * Math.exp(-(1 - q) / .07) + near() * w * 1.6), y: s * .94 + near() * .02 }; });
      [[.34, .2, .44], [.22, .5, .16, .2], [.5, .3, .26], [.18, .3, .4], [.4, .24, .16]].forEach(function (row, r) { var x = 0; row.concat(row).forEach(function (w) { for (var i = 0; i < w * 110; i++) a.push({ u: x + rnd() * w, y: -.56 + r * .28 + near() * .05, r: r, row: true }); x += w + .12; }); a.forEach(function (g) { if (g.row && g.r === r) g.len = x; }); });
      return a;
    }, at: function (g, t, e, o) {
      if (!g.row) { o.x = g.x + g.side * .1 * e; o.y = g.y; o.a = 1; return; }
      var x = round((g.u + t * (.42 + g.r % 3 * .16)) / g.len) * g.len - .82; o.x = x; o.y = g.y; o.a = x > .8 ? 0 : Math.min(1, (x + .82) / .16, (.8 - x) / .16) * .85;
    } },
    /* a prompt; under the pointer the lines are written again */
    code: { wide: .8, tall: true, make: function () {
      var a = many(430, function () { var s = rnd() * 2 - 1; return { x: -.62 + .4 * (1 - Math.abs(s)) + near() * .07, y: -.62 + s * .3 + near() * .03, k: 0 }; });
      many(170, function () { a.push({ x: .02 + rnd() * .42, y: -.34 + near() * .045, k: 1 }); });
      text([[-.66, .3, .5], [-.5, .5, .2, .24], [-.5, .24, .4], [-.34, .56], [-.5, .2, .3, .3], [-.66, .36]], .19).forEach(function (g) { g.k = 2; g.n = (g.r + (g.x + .66) / 1.4) / 6; g.y += -.02; a.push(g); });
      return a;
    }, at: function (g, t, e, o) {
      o.x = g.x; o.y = g.y; o.a = 1; if (g.k === 1) o.a = 1 - e * (.5 + .5 * Math.sin(t * 7) > .5 ? .9 : 0); if (g.k < 2) return;
      var to = 1 - e * (1 - Math.min(1, round(t / 3.4 + .02) / .74)); o.a = g.n < to ? .85 : 0; if (o.a && e > .3 && to - g.n < .02) o.a = 1;
    } },
    /* one hub, six ports, and what is asked travels along the lines */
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
    /* a stack of sheets: a skill is taken from the top when it is needed */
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
    /* one gives work to smaller ones, they come out of it and go their ways */
    sub: { wide: 1.15, make: function () {
      var a = many(900, function () { var q = rnd() * TAU, r = Math.pow(rnd(), .42); return { big: true, q: q, r: r }; });
      many(5, function (k) { many(150, function () { a.push({ k: k, q: rnd() * TAU, r: Math.pow(rnd(), .45) }); }); many(26, function (i) { a.push({ k: k, way: rnd() }); }); });
      return a;
    }, at: function (g, t, e, o) {
      var R = .4 - .05 * e, x, y, q, d;
      if (g.big) { x = Math.cos(g.q); y = Math.sin(g.q); o.x = x * g.r * R; o.y = y * g.r * R; o.a = .28 + .72 * Math.max(0, .5 - .5 * (x * .6 + y * .8) * g.r); return; }
      q = g.k / 5 * TAU - 1.2 + t * .55; d = .72 + .12 * e + .05 * e * Math.sin(t * 2 + g.k * 2);
      if (g.way !== undefined) { d = R + (d - .13 - R) * round(g.way + t * .7); o.x = Math.cos(q) * d; o.y = Math.sin(q) * d; o.a = .25 + .6 * e; return; }
      x = Math.cos(g.q); y = Math.sin(g.q); R = .12 + g.k % 2 * .03; o.x = Math.cos(q) * d + x * g.r * R; o.y = Math.sin(q) * d + y * g.r * R; o.a = .35 + .65 * Math.max(0, .5 - .5 * (x * .6 + y * .8) * g.r);
    } }
  };

  [].forEach.call(certs.querySelectorAll("li"), function (li) {
    var a = li.firstElementChild, sign = SIGN[li.dataset.sign], c, q, grains, ink, tint, t = 0, e = 0, want = 0, whole = 1, raf = 0, last = 0, lx = -999, ly = -999, light = 0, o = {}, cx, cy, u;
    if (!sign) return;
    function room() {       // where the sign stands: at the right, on a tall card between the title and the link
      q = YK.canvas(c); var s = getComputedStyle(a), pad = parseFloat(s.paddingLeft), tall = q.h > q.w * 1.2, w = tall ? q.w - 2 * pad : q.w * (q.w < 420 && q.h < 130 ? .34 : q.w < 340 ? .42 : .46), h = tall ? q.h * .56 : q.h - 2 * Math.min(pad, 20); ink = s.color; tint = getComputedStyle(li).getPropertyValue("--tint");
      u = Math.min(h / 2, w / 2 / sign.wide); cx = tall ? q.w / 2 : q.w - pad - u * sign.wide; cy = tall ? q.h * .53 : q.h / 2;
    }
    function draw() {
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
    function go() { if (c && !raf && !document.hidden) raf = requestAnimationFrame(step); }
    function live(v) { want = v && YK.motionOn() ? 1 : 0; go(); }
    function again() { if (!c) return; room(); if (!raf) draw(); }

    YK.inView(certs, function () {
      if (c) return; c = document.createElement("canvas"); c.setAttribute("aria-hidden", "true"); a.insertBefore(c, a.firstChild);
      grains = sign.make(); grains.forEach(function (p) { var w = rnd() * TAU, d = 14 + rnd() * 46; p.fx = Math.cos(w) * d; p.fy = Math.sin(w) * d; p.s = .75 + rnd() * .6; });
      room(); if (li.classList.contains("mv-wait")) YK.arrived(li, function (moves) { whole = moves ? 0 : 1; if (moves) go(); else draw(); }); else draw();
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
    /* on a phone nobody points: a card lives while it passes the middle of the screen */
    if (!fine.matches) YK.inView(li, function () { live(true); }, function () { live(false); }, { rootMargin: "-46% 0px -46% 0px", threshold: 0 });
  });
})();
