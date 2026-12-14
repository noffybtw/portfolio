/* Signal field: noise on one side resolves into clean data rows on the other.
   Canvas 2D, no libraries. Rendered into a low-res buffer (one cell = one canvas pixel),
   thresholded with an 8x8 Bayer matrix to 1-bit, scaled up with image-rendering: pixelated. */
(function () {
  'use strict';

  var BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38,
    60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25,
    15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
  var THR = new Float32Array(64);
  for (var i = 0; i < 64; i++) THR[i] = (BAYER[i] + 0.5) / 64;

  // value-noise lattice, seeded so every load starts from the same picture
  var LAT = new Float32Array(65536);
  var seed = 0x9e3779b9;
  for (i = 0; i < 65536; i++) {
    seed = (seed + 0x6d2b79f5) | 0;
    var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    LAT[i] = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function vnoise(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var x0 = xi & 255, y0 = (yi & 255) << 8, x1 = (x0 + 1) & 255, y1 = ((yi + 1) & 255) << 8;
    var a = LAT[y0 | x0], b = LAT[y0 | x1], c = LAT[y1 | x0], d = LAT[y1 | x1];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function hash(x, y, z) {
    var h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1103515245);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function h1(n) { return hash(n, 17, 3); }
  function smooth(a, b, x) { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }

  // packed RGBA in the platform byte order, 16 alpha steps per colour
  var LE = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
  function pack(r, g, b, a) { return LE ? ((a << 24) | (b << 16) | (g << 8) | r) >>> 0 : ((r << 24) | (g << 16) | (b << 8) | a) >>> 0; }
  var BLUE = new Uint32Array(16), WHITE = new Uint32Array(16);
  for (i = 0; i < 16; i++) {
    BLUE[i] = pack(0x4b, 0x5d, 0xff, Math.round(255 * (0.3 + 0.7 * i / 15)));
    WHITE[i] = pack(0xf1, 0xf2, 0xf6, Math.round(255 * (0.28 + 0.72 * i / 15)));
  }

  function Field(canvas, opts) {
    this.c = canvas;
    this.ctx = canvas.getContext('2d', { alpha: true });
    this.o = opts || {};
    this.host = this.o.host || canvas.parentNode;
    this.T = this.o.time || 0;
    this.p = 0;               // scroll progress through the hero, 0..1
    this.q = 0;               // quality steps added by the frame-time guard
    this.slow = 0;
    this.ripples = [];
    this.ptr = null; this.last = null;
    this.W = 0; this.H = 0; this.cell = 0;
  }

  Field.prototype.baseCell = function () {
    if (this.o.cell) return this.o.cell;
    return window.innerWidth < 700 ? 3 : 4;
  };

  Field.prototype.size = function (force) {
    var cell = this.baseCell() + this.q + Math.round(this.p * 5);
    var cw = this.host.clientWidth, ch = this.host.clientHeight;
    if (!force && cell === this.cell && cw === this.cw && ch === this.ch) return;
    this.cell = cell; this.cw = cw; this.ch = ch;
    var W = Math.max(1, Math.ceil(cw / cell)), H = Math.max(1, Math.ceil(ch / cell));
    this.W = W; this.H = H;
    this.c.width = W; this.c.height = H;
    if (!this.o.band) {
      this.c.style.width = W * cell + 'px';
      this.c.style.height = H * cell + 'px';
    }
    this.img = this.ctx.createImageData(W, H);
    this.buf = new Uint32Array(this.img.data.buffer);
    var oldE = this.E;
    this.E = new Float32Array(W * H);
    if (oldE && oldE.length === this.E.length) this.E.set(oldE);
    // static masks: vignette and the quiet zone behind the headline
    this.M = new Float32Array(W * H);
    this.D = new Float32Array(W * H); // diagonal coordinate: 0 = noise corner, 1 = signal corner
    var portrait = cw < ch * 0.9, band = this.o.band;
    for (var y = 0; y < H; y++) {
      var v = y / H;
      for (var x = 0; x < W; x++) {
        var u = x / W, k = y * W + x;
        var dx = u - 0.5, dy = v - 0.5;
        var vig = 1 - (dx * dx * 0.9 + dy * dy * 1.3);
        var quiet = 1;
        if (band) {
          this.D[k] = u * 0.85 + (1 - v) * 0.15;
          vig = 1 - dx * dx * 0.6;
        } else if (portrait) {
          this.D[k] = u * 0.45 + (1 - v) * 0.55;
          quiet = 0.22 + 0.78 * smooth(0.36, 0.7, 1 - v);
        } else {
          this.D[k] = u * 0.6 + (1 - v) * 0.4;
          var qu = u / 0.62, qv = (1 - v) / 0.7, qd = Math.sqrt(qu * qu + qv * qv);
          quiet = 0.14 + 0.86 * smooth(0.55, 1.12, qd);
        }
        if (!band) quiet *= 0.3 + 0.7 * smooth(36, 110, y * cell); // calm strip under the header
        this.M[k] = (vig < 0.25 ? 0.25 : vig) * quiet;
      }
    }
  };

  Field.prototype.inject = function (dt) {
    var E = this.E, W = this.W, H = this.H, cell = this.cell;
    var decay = Math.exp(-dt / 0.3);
    for (var i = 0, n = E.length; i < n; i++) if (E[i] > 0.002) E[i] *= decay; else E[i] = 0;
    if (!this.ptr) return;
    var R = 120 / cell, a = this.last || this.ptr, b = this.ptr;
    var ax = a.x / cell, ay = a.y / cell, bx = b.x / cell, by = b.y / cell;
    var len = Math.hypot(bx - ax, by - ay), steps = Math.max(1, Math.ceil(len / (R * 0.4)));
    var moved = len > 0.3 ? 1 : 0.25;
    for (var s = 1; s <= steps; s++) {
      var cx = ax + (bx - ax) * s / steps, cy = ay + (by - ay) * s / steps;
      var x0 = Math.max(0, Math.floor(cx - R)), x1 = Math.min(W - 1, Math.ceil(cx + R));
      var y0 = Math.max(0, Math.floor(cy - R)), y1 = Math.min(H - 1, Math.ceil(cy + R));
      for (var y = y0; y <= y1; y++) {
        for (var x = x0; x <= x1; x++) {
          var d = Math.hypot(x - cx, y - cy) / R;
          if (d >= 1) continue;
          var e = (1 - d) * (1 - d) * 0.95 * moved, k = y * W + x;
          if (e > E[k]) E[k] = e;
        }
      }
    }
    this.last = { x: b.x, y: b.y };
  };

  Field.prototype.draw = function () {
    var W = this.W, H = this.H, cell = this.cell, T = this.T, buf = this.buf, E = this.E, M = this.M, D = this.D;
    var band = 0.6 - this.p * 0.45 + (this.o.bandShift || 0);
    var step = Math.floor(T * 12);
    var P = 7;
    var rip = this.ripples, nr = rip.length, wob = 0;
    for (var y = 0; y < H; y++) {
      var Y = y * cell, row = y * W, ty = (y & 7) << 3;
      for (var x = 0; x < W; x++) {
        var k = row + x, X = x * cell;
        // band edge, wobbling
        if (!(x & 1)) wob = (vnoise(X / 260 + 11, Y / 260 + T * 0.05) - 0.5) * 0.28;
        var w = smooth(band - 0.13, band + 0.13, D[k] + wob);
        var e = E[k], m = M[k];
        // noise: two octaves of drifting value noise plus a 12 Hz flicker (skipped where it cannot show)
        var nv = 0;
        if ((1 - w) * m > 0.03 || e > 0) {
          var n = vnoise(X / 95 + T * 0.07, Y / 95 - T * 0.045) * 0.66 + vnoise(X / 33 - T * 0.12 + 40, Y / 33 + T * 0.09) * 0.34;
          nv = (n - 0.41) * 2.5 + (hash(x, y, step) - 0.5) * 0.22;
          nv = nv < 0 ? 0 : nv > 1 ? 1 : nv;
        }
        // signal: ordered rows with a slow sine displacement, some carry packets
        var sv = 0;
        if (w > 0.005) {
          var amp = 0.5 + 2.6 * (1 - w);
          var yy = y + Math.sin(X / 170 + T * 0.8 + y * 0.075) * amp;
          var li = Math.floor(yy / P), fr = yy - li * P;
          var th = h1(li) > 0.62 ? 2 : 1;
          var core = fr < th ? 1 : fr < th + 0.9 ? 0.18 : 0;
          if (core > 0) {
            sv = core * (0.2 + 0.26 * h1(li + 101));
            if (h1(li + 37) > 0.55) {
              var sp = 70 + 150 * h1(li + 53), span = this.cw + 360;
              var head = ((T * sp + h1(li + 71) * 9000) % span) - 180;
              var dx = head - X, L = 70 + 120 * h1(li + 89);
              if (dx > 0 && dx < L) sv = Math.max(sv, core * (0.25 + 0.95 * (1 - dx / L) * (1 - dx / L)));
            }
          }
          sv *= w;
        }
        nv *= (1 - w) * (1 + 0.9 * w * (1 - w) * 4 * 0.5);
        // pointer turbulence and click ripples
        if (e > 0) {
          var tv = hash(x, y, step * 7 + 3);
          nv = Math.max(nv, e * tv * 1.3);
          sv *= 1 - e;
        }
        nv *= m;
        if (nr) {
          for (var r = 0; r < nr; r++) {
            var q = rip[r], dd = Math.hypot(X - q.x, Y - q.y) - q.r;
            if (dd > -24 && dd < 24) sv = Math.max(sv, Math.exp(-(dd * dd) / 90) * q.s * m);
          }
        }
        sv *= m < 0.5 ? 0.5 + m : 1;
        var val = sv + nv;
        if (val > THR[ty | (x & 7)]) {
          if (sv >= nv) { var a = sv > 1 ? 15 : (sv * 15) | 0; buf[k] = WHITE[a]; }
          else { var b = nv > 1 ? 15 : (nv * 15) | 0; buf[k] = BLUE[b]; }
        } else buf[k] = 0;
      }
    }
    this.ctx.putImageData(this.img, 0, 0);
  };

  Field.prototype.tick = function (dt) {
    this.T += dt;
    for (var i = this.ripples.length - 1; i >= 0; i--) {
      var q = this.ripples[i]; q.age += dt; q.r = q.age * 520; q.s = 0.8 * (1 - q.age / 1.5) * (1 - q.age / 1.5);
      if (q.age > 1.5) this.ripples.splice(i, 1);
    }
    this.inject(dt);
  };

  // ---- hero: live loop ----
  function mountHero(canvas) {
    var f = new Field(canvas, { time: 14 });
    var frame = canvas.parentNode;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    f.size(true);
    if (reduce) {
      f.draw();
      var rt;
      window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { f.size(); f.draw(); }, 150); });
      return f;
    }
    var running = false, visible = true, raf = 0, prev = 0, skip = false, slowRun = 0;
    function loop(now) {
      raf = requestAnimationFrame(loop);
      var dt = prev ? Math.min(0.05, (now - prev) / 1000) : 0.016;
      // when frames are slow, render every other one (30 fps)
      if (f.slow > 0 && (skip = !skip)) return;
      prev = now;
      var t0 = performance.now();
      f.tick(dt); f.draw();
      var ms = performance.now() - t0;
      // frame-time guard: a frame over 32 ms three times in a row = coarser cells
      if (ms > 32) { if (++slowRun >= 3 && f.q < 3) { f.q++; f.size(); slowRun = 0; } }
      else slowRun = 0;
      f.slow = ms > 14 ? Math.min(f.slow + 1, 30) : Math.max(f.slow - 1, 0);
    }
    function start() { if (running || !visible || document.hidden) return; running = true; prev = 0; raf = requestAnimationFrame(loop); }
    function stop() { running = false; cancelAnimationFrame(raf); }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; visible ? start() : stop(); }).observe(frame);
    }
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });

    function onScroll() {
      var r = frame.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
      if (Math.abs(p - f.p) < 0.002) return;
      f.p = p; f.size();
      canvas.style.opacity = String(1 - p * 0.9);
      if (!running) f.draw();
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    var rt;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { f.size(); if (!running) f.draw(); }, 120); });

    function local(ev) { var r = canvas.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }
    frame.addEventListener('pointermove', function (ev) { f.ptr = local(ev); if (!f.last) f.last = f.ptr; });
    frame.addEventListener('pointerleave', function () { f.ptr = null; f.last = null; });
    frame.addEventListener('pointerdown', function (ev) {
      var p = local(ev);
      if (f.ripples.length > 3) f.ripples.shift();
      f.ripples.push({ x: p.x, y: p.y, age: 0, r: 0, s: 1 });
    });
    f.draw();
    start();
    onScroll();
    return f;
  }

  // ---- still render (footer band, og image): one frame, no loop ----
  function renderStill(canvas, opts) {
    var f = new Field(canvas, opts);
    f.size(true); f.draw();
    return f;
  }

  window.SignalField = { mountHero: mountHero, renderStill: renderStill };

  function boot() {
    var hero = document.getElementById('field');
    if (hero) mountHero(hero);
    var band = document.getElementById('band');
    if (band) {
      var drawBand = function () { renderStill(band, { cell: window.innerWidth < 700 ? 3 : 4, band: true, time: 31, host: band, bandShift: -0.03 }); };
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { drawBand(); io.disconnect(); } }, { rootMargin: '400px 0px' });
        io.observe(band);
      } else drawBand();
      var bw = window.innerWidth, bt;
      window.addEventListener('resize', function () {
        if (window.innerWidth === bw) return; bw = window.innerWidth;
        clearTimeout(bt); bt = setTimeout(drawBand, 200);
      });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
