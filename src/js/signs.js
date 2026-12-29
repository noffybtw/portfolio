/* signs.js - the signs of the certificates, on the home page (about.js) and on /experience/ (pages.js): five drawings, each says what its course is about. On the home page they are made of grains; on the metal of /experience/ the grains only carry the drawing there, then it stands as clean engraved lines of one weight (SOLID). They gather when the card is seen, live under the pointer and stand still the rest of the time.
   YK.signs(list, comes)   list: the ul, every li has data-sign and holds one link; comes(li, fn) says when a card has arrived: fn(true) and the grains gather, fn(false) and the sign stands there. Without it the class mv-up decides (core.js).
   The link gets --lx, --ly (where the pointer is) and --rx, --ry (how the card leans) */
(function () {
  "use strict";
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)");

  /* ---------- the signs from grains. make() lays the grains out, at() says where a grain is: t is the time the sign has lived, e how much it lives now (0 to 1). One unit is half the height of the sign ---------- */
  var rnd = Math.random, TAU = Math.PI * 2, TILT = .46;
  function many(n, fn) { var a = [], i; for (i = 0; i < n; i++) a.push(fn(i, i / n)); return a; }
  function near() { return (rnd() + rnd() - 1); }
  function round(v) { return v - Math.floor(v); }
  /* the command in the window of the prompt: two words, and how far they are written: from nothing to the whole line, then a rest, again and again; at rest (e = 0) there is only the cursor */
  var WORDS = [[-.18, .34], [.3, .5]];
  function typed(t, e) { return e < .02 ? 0 : Math.min(1, round(t / 3.2) / .55) * .98; }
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
    /* a prompt in its window; under the pointer a command is written, and written again (typed) */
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
      if (g.big) { x = Math.cos(g.q); y = Math.sin(g.q); o.x = x * g.r * R; o.y = y * g.r * R; o.a = Math.max(0, .5 - .5 * (x * .6 + y * .8) * g.r); o.a = .28 + .72 * o.a; return; }
      q = g.k / 5 * TAU - 1.2 + t * .55; d = .72 + .12 * e + .05 * e * Math.sin(t * 2 + g.k * 2);
      if (g.way !== undefined) { d = R + (d - .13 - R) * round(g.way + t * .7); o.x = Math.cos(q) * d; o.y = Math.sin(q) * d; o.a = .25 + .6 * e; return; }
      x = Math.cos(g.q); y = Math.sin(g.q); R = .12 + g.k % 2 * .03; o.x = Math.cos(q) * d + x * g.r * R; o.y = Math.sin(q) * d + y * g.r * R; o.a = Math.max(0, .5 - .5 * (x * .6 + y * .8) * g.r); o.a = .35 + .65 * o.a;
    } }
  };

  /* ---------- the same five as clean lines, for bare metal: p draws in units, every line has the same weight on all five (l px, from the width of the row), what is straight lies on whole pixels of the screen ---------- */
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
        var side = i % 2 ? 1 : -1, y = (Math.floor(i / 2) - 1) * .72, way = function (v) { var s = v * v * (3 - 2 * v); return [side * (1.52 - v * 1.16), y * (1 - s) + y * .22 * s]; }, a;       // the ports stand a tenth closer than those of the grains: on a narrow plate the drawing keeps the air of the four others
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
    function room() {       // where the sign stands: in the place the page keeps for it ([data-spot]), without one at the right, on a tall card between the title and the link
      q = YK.canvas(c, spot ? 3 : 2); var s = getComputedStyle(a); ink = s.color;
      if (spot) { u = Math.min(spot.offsetHeight / 2, spot.offsetWidth / 2 / sign.wide); l = Math.round(Math.max(1.9, Math.min(3.2, 1.6 + list.offsetWidth / 900)) * q.dpr) / q.dpr; cx = spot.offsetLeft + spot.offsetWidth / 2; cy = spot.offsetTop + spot.offsetHeight / 2; return; }
      var pad = parseFloat(s.paddingLeft), tall = q.h > q.w * 1.2, w = tall ? q.w - 2 * pad : q.w * (q.w < 420 && q.h < 130 ? .34 : q.w < 340 ? .42 : .46), h = tall ? q.h * .56 : q.h - 2 * Math.min(pad, 20);
      u = Math.min(h / 2, w / 2 / sign.wide); cx = tall ? q.w / 2 : q.w - pad - u * sign.wide; cy = tall ? q.h * .53 : q.h / 2;
    }
    function solid(alpha) { var g = q.ctx; g.globalAlpha = alpha; g.fillStyle = g.strokeStyle = ink; g.lineWidth = l; g.lineCap = g.lineJoin = "round"; SOLID[li.dataset.sign](pen(g, cx, cy, u, l, q.dpr), t, e); }
    function dust() {       // the grains of a sign on metal: they fly to the ink of the finished drawing, so nothing jumps when it takes their place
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
      (comes || arrives)(li, function (moves) { if (held) { held = false; room(); } if (moves && spot) dust(); whole = moves ? 0 : 1; if (moves) go(); else draw(); });      // held: the plate still lies in its pile; there it carries no sign, and it is measured when it lies in its place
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
  }

  YK.signs = function (list, comes) { [].forEach.call(list.querySelectorAll("li"), function (li) { card(li, list, comes); }); };
})();
