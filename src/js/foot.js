/* foot.js - the name at the foot of the page: a thin outline that fills with grains from the bottom up while it comes up into the window, and empties again on the way back.
   The mouse or a finger pushes the grains out of the letters, the outline stays. Every point of the letters is one grain: the full name on the canvas is exactly the drawn letters,
   so there is no change from grains to text. Without motion, or when the computer is too slow, the plain text stands there. Only the columns that move are calculated and drawn, and at rest nothing runs. */
(function () {
  "use strict";
  var foot = document.querySelector(".foot"), box = foot && foot.querySelector(".ft-name"), text = box && box.querySelector("p");
  /* the switch of the motion is there twice on the home page: each one shows what the other has done (core.js keeps only the pressed one right) */
  var twins = document.querySelectorAll(".pause"), still = document.documentElement.classList;
  YK.onMotion(function () { [].forEach.call(twins, function (b) { var off = still.contains("motion-off"); b.setAttribute("aria-pressed", off ? "true" : "false"); b.querySelector("span").textContent = b.getAttribute(off ? "data-play" : "data-pause"); }); });
  if (!box || !document.fonts || !window.ImageData) return;
  var c = document.createElement("canvas"), g = c.getContext("2d"), A = null, given = false, raf = 0, last = 0, G = 0, goal = 0, slow = 0;
  var mouse = { on: false, x: 0, y: 0, vx: 0, vy: 0 }, MARGIN = 100, WAY = .34;       // G: how full the letters are, it runs after the scroll (goal). WAY: how much of that way one grain takes
  c.setAttribute("aria-hidden", "true");

  function build() {
    if (!A) box.appendChild(c); c.style.display = "";      // «Pause motion» may have hidden it before it was ever built (eighth review: getImageData of a canvas 0 wide)
    var dpr = Math.min(window.devicePixelRatio || 1, 2), s = dpr >= 1.75 ? 2 : 1, r = c.getBoundingClientRect(), W = Math.round(r.width * dpr), H = Math.round(r.height * dpr), i, j, n; if (!W || !H) return false;
    c.width = W; c.height = H; g.fillStyle = "#000"; g.textBaseline = "alphabetic";
    /* the letters where the browser has set them */
    var range = document.createRange();
    [].forEach.call(text.querySelectorAll("span"), function (e) {
      var f = parseFloat(getComputedStyle(e).fontSize); g.font = "500 " + f * dpr + "px Unbounded"; var up = g.measureText("K").fontBoundingBoxAscent;
      for (i = 0; i < e.textContent.length; i++) { range.setStart(e.firstChild, i); range.setEnd(e.firstChild, i + 1); var b = range.getBoundingClientRect(); g.fillText(e.textContent[i], (b.left - r.left) * dpr, (b.top - r.top) * dpr + up); }
    });
    var ink = new Uint8Array(W * H), d = g.getImageData(0, 0, W, H).data, x, y, list = [], col = new Uint32Array(W + 2); for (i = 0; i < ink.length; i++) ink[i] = d[i * 4 + 3];
    /* the outline: what a letter loses when it is made thinner by a hair, of all letters together, so none shows through its neighbour */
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

  /* draws and moves the grains whose home lies between two columns; the grains never go further than MARGIN from home once the name stands */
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
    slow = performance.now() - t0 > 22 ? slow + 1 : 0; if (slow > 12) { given = true; plain(); return; }      // too much for this computer: the plain name
    if (G !== goal || awake) raf = requestAnimationFrame(frame); else last = 0;
  }
  function kick() { if (!raf && A && !given && YK.motionOn()) { last = 0; raf = requestAnimationFrame(frame); } }
  function wake() { if (given || YK.quality.level >= 2 || !YK.motionOn()) return plain(); if (!A && !build()) return; c.style.display = ""; box.classList.add("on"); A.lo = 0; A.hi = A.W; kick(); }

  YK.inView(foot, function () { document.fonts.load("500 100px Unbounded", text.textContent).then(function (f) { if (f.length) (window.requestIdleCallback || setTimeout)(wake); }, function () {}); }, null, { rootMargin: "80% 0px", threshold: 0 });
  /* more than half of the name has to be there before the first grains fall, the last letter is full when the links under it are, and in any window before the page ends */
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
