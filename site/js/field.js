/* Signal field: flowing signal rows with ultramarine packets; dithered noise at the edges resolves into signal
   as the first screen scrolls away. Canvas 2D into a low-res buffer (one cell = one canvas pixel),
   8x8 Bayer threshold to 1-bit, scaled up with crisp pixels. 30 fps cap, pauses off-screen, on hidden tabs,
   under reduced motion and with "Pause motion". */
(function () {
  'use strict';
  var canvas = document.getElementById('field');
  if (!canvas || !canvas.getContext) return;

  var BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38,
    60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25,
    15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
  var THR = new Float32Array(64), i;
  for (i = 0; i < 64; i++) THR[i] = (BAYER[i] + 0.5) / 64;

  // seeded value-noise lattice: every load starts from the same picture
  var LAT = new Float32Array(65536), seed = 0x2f6b4a1d;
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

  var LE = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
  function pack(r, g, b, a) { return LE ? ((a << 24) | (b << 16) | (g << 8) | r) >>> 0 : ((r << 24) | (g << 16) | (b << 8) | a) >>> 0; }
  var ROW = new Uint32Array(16), PK = new Uint32Array(16), NZ = new Uint32Array(16);
  for (i = 0; i < 16; i++) {
    ROW[i] = pack(0xf2, 0xf3, 0xf7, Math.round(255 * (0.11 + 0.31 * i / 15)));
    PK[i] = pack(0x5a, 0x6b, 0xff, Math.round(255 * (0.45 + 0.55 * i / 15)));
    NZ[i] = pack(0x4b, 0x5d, 0xff, Math.round(255 * (0.2 + 0.45 * i / 15)));
  }

  var ctx = canvas.getContext('2d', { alpha: true });
  var host = canvas.parentNode;
  var W = 0, H = 0, cell = 0, cw = 0, ch = 0, q = 0, img, buf, M, D, E;
  var T = 9, P = 0, ptr = null, last = null;
  var fine = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
  var rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

  function baseCell() { return window.innerWidth < 700 ? 3 : 4; }

  function size(force) {
    var c = baseCell() + q;
    var w = host.clientWidth, h = host.clientHeight;
    if (!force && c === cell && w === cw && h === ch) return;
    cell = c; cw = w; ch = h;
    W = Math.max(1, Math.ceil(w / c)); H = Math.max(1, Math.ceil(h / c));
    canvas.width = W; canvas.height = H;
    img = ctx.createImageData(W, H);
    buf = new Uint32Array(img.data.buffer);
    E = new Float32Array(W * H);
    M = new Float32Array(W * H);  // intensity mask: quiet behind the text
    D = new Float32Array(W * H);  // distance from the edges: 0 = edge (noise), 1 = centre (signal)
    var portrait = w < h * 0.9;
    for (var y = 0; y < H; y++) {
      var v = y / H;
      for (var x = 0; x < W; x++) {
        var u = x / W, k = y * W + x;
        var ex = Math.min(u, 1 - u) * 2, ey = Math.min(v, 1 - v) * 2;
        D[k] = Math.min(ex * 1.25, ey * 1.6, 1);
        var quiet;
        if (portrait) {
          quiet = 0.2 + 0.8 * (1 - smooth(0.0, 0.2, v - 0.12) * (1 - smooth(0.82, 0.95, v)));
          quiet = Math.max(quiet, smooth(0.7, 1, u) * 0.55);
        } else {
          // the statement sits low-left, the ID card low-right
          var inText = smooth(0.12, 0.28, v) * (1 - smooth(0.86, 0.95, v)) * (1 - smooth(0.62, 0.78, u));
          var inCard = smooth(0.62, 0.7, v) * smooth(0.6, 0.66, u);
          quiet = 1 - 0.8 * Math.max(inText, inCard);
        }
        quiet *= 0.25 + 0.75 * smooth(30, 96, y * c); // calm strip under the header
        M[k] = quiet;
      }
    }
  }

  function inject(dt) {
    var decay = Math.exp(-dt / 0.35), n = E.length;
    for (var k = 0; k < n; k++) if (E[k] > 0.002) E[k] *= decay; else E[k] = 0;
    if (!ptr) return;
    var R = 110 / cell, a = last || ptr, b = ptr;
    var ax = a.x / cell, ay = a.y / cell, bx = b.x / cell, by = b.y / cell;
    var len = Math.hypot(bx - ax, by - ay), steps = Math.max(1, Math.ceil(len / (R * 0.4)));
    var moved = len > 0.3 ? 1 : 0.2;
    for (var s = 1; s <= steps; s++) {
      var cx = ax + (bx - ax) * s / steps, cy = ay + (by - ay) * s / steps;
      var x0 = Math.max(0, Math.floor(cx - R)), x1 = Math.min(W - 1, Math.ceil(cx + R));
      var y0 = Math.max(0, Math.floor(cy - R)), y1 = Math.min(H - 1, Math.ceil(cy + R));
      for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
        var d = Math.hypot(x - cx, y - cy) / R;
        if (d >= 1) continue;
        var e = (1 - d) * (1 - d) * 0.9 * moved, k2 = y * W + x;
        if (e > E[k2]) E[k2] = e;
      }
    }
    last = { x: b.x, y: b.y };
  }

  function draw() {
    var band = 0.42 - P * 0.5, step = Math.floor(T * 10), RP = 9, wob = 0;
    for (var y = 0; y < H; y++) {
      var Y = y * cell, row = y * W, ty = (y & 7) << 3;
      for (var x = 0; x < W; x++) {
        var k = row + x, X = x * cell;
        if (!(x & 1)) wob = (vnoise(X / 240 + 7, Y / 240 + T * 0.04) - 0.5) * 0.34;
        var w = smooth(band - 0.16, band + 0.16, D[k] + wob);
        var e = E[k], m = M[k];
        var nv = 0;
        if ((1 - w) * m > 0.03 || e > 0) {
          var n = vnoise(X / 90 + T * 0.06, Y / 90 - T * 0.04) * 0.66 + vnoise(X / 31 - T * 0.11 + 40, Y / 31 + T * 0.08) * 0.34;
          nv = (n - 0.47) * 2.1 + (hash(x, y, step) - 0.5) * 0.2;
          nv = nv < 0 ? 0 : nv > 1 ? 1 : nv;
          nv *= (1 - w) * 0.8;
        }
        // streams: rows displaced by slow sines, some carry packets
        var sv = 0, pk = 0;
        if (w > 0.005) {
          var amp = 1.2 + 3.2 * (1 - w);
          var yy = y + Math.sin(X / 210 + T * 0.55 + y * 0.05) * amp + Math.sin(X / 90 - T * 0.3) * 0.8;
          var li = Math.floor(yy / RP), fr = yy - li * RP;
          var core = fr < 1 ? 1 : fr < 1.8 ? 0.25 : 0;
          if (core > 0 && h1(li + 7) > 0.18) {
            // dashed strokes: gaps move along the row
            var dash = ((X + T * (40 + 60 * h1(li + 13)) + h1(li) * 999) % 46);
            sv = dash < 30 ? core * (0.5 + 0.3 * h1(li + 101)) : 0;
            if (h1(li + 37) > 0.5) {
              var sp = 90 + 170 * h1(li + 53), span = cw + 400;
              var head = ((T * sp + h1(li + 71) * 9000) % span) - 200;
              var dx = head - X, L = 60 + 140 * h1(li + 89);
              if (dx > 0 && dx < L) pk = core * (1 - dx / L) * (1 - dx / L);
            }
          }
          sv *= w; pk *= w;
        }
        if (e > 0) {
          nv = Math.max(nv, e * hash(x, y, step * 7 + 3) * 1.2);
          sv *= 1 - e; pk *= 1 - e * 0.5;
        }
        nv *= m; sv *= m; pk *= 0.35 + 0.65 * m;
        var val = sv + nv + pk, th = THR[ty | (x & 7)];
        if (val > th) {
          if (pk > 0.08 && pk * 1.6 >= sv) buf[k] = PK[pk > 1 ? 15 : (pk * 15) | 0];
          else if (sv >= nv) buf[k] = ROW[sv >= 1 ? 15 : (sv * 15) | 0];
          else buf[k] = NZ[nv > 1 ? 15 : (nv * 15) | 0];
        } else buf[k] = 0;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  function still() { return (rm && rm.matches) || document.documentElement.classList.contains('still'); }

  var running = false, visible = true, raf = 0, prev = 0, slowRun = 0;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (prev && now - prev < 32) return;  // 30 fps cap
    var dt = prev ? Math.min(0.06, (now - prev) / 1000) : 0.033;
    prev = now;
    var t0 = performance.now();
    T += dt; inject(dt); draw();
    // frame guard: three frames over 32 ms in a row = coarser cells
    if (performance.now() - t0 > 32) { if (++slowRun >= 3 && q < 3) { q++; size(); slowRun = 0; } } else slowRun = 0;
  }
  function start() { if (running || !visible || document.hidden || still()) return; running = true; prev = 0; raf = requestAnimationFrame(loop); }
  function stop() { running = false; cancelAnimationFrame(raf); }
  function sync() { if (still()) { stop(); draw(); } else start(); }

  size(true); draw();
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) start(); else stop(); }).observe(host);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
  document.addEventListener('motionchange', sync);
  if (rm && rm.addEventListener) rm.addEventListener('change', sync);

  var sq = 0;
  function onScroll() {
    if (sq) return;
    sq = requestAnimationFrame(function () {
      sq = 0;
      var r = host.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height * 0.8)));
      if (Math.abs(p - P) < 0.003) return;
      P = p;
      canvas.style.opacity = String(1 - p * 0.7);
      if (!running) draw();
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  var rt, lw = window.innerWidth;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      if (window.innerWidth === lw && Math.abs(host.clientHeight - ch) < 120) return; // phone toolbar resize
      lw = window.innerWidth; size(true); draw();
    }, 150);
  });
  if (fine) {
    host.addEventListener('pointermove', function (ev) { var r = canvas.getBoundingClientRect(); ptr = { x: ev.clientX - r.left, y: ev.clientY - r.top }; if (!last) last = ptr; });
    host.addEventListener('pointerleave', function () { ptr = null; last = null; });
  }
  onScroll();
  start();
})();
