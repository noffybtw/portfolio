/* The agent node: 1 coordinator + 13 specialists as dark glass spheres, Canvas 2D, no libraries.
   main.js owns the one shared frame loop and calls YKNode.frame(t, pointer) while the hero is visible. */
(function () {
  var canvas = document.querySelector('.node');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  var W = 0, H = 0, dpr = 1, quality = 2; // 2 = full, 1 = fewer reflections and DPR 1
  var slow = 0, lastT = 0, skip = false;

  // fixed seed so the shape is the same on every visit
  var seed = 11;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  var N = 13, pts = [], golden = Math.PI * (3 - Math.sqrt(5));
  for (var i = 0; i < N; i++) {
    var y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = golden * i, d = 0.86 + rnd() * 0.26;
    pts.push({ x: Math.cos(th) * r * d, y: y * d * 0.92, z: Math.sin(th) * r * d, s: 0.17 + rnd() * 0.09, ph: rnd() * 6.283 });
  }
  var core = { x: 0, y: 0, z: 0, s: 0.44, ph: 0, core: true };

  // 6 neighbour links: the shortest pairs, each sphere used at most twice
  var pairs = [];
  for (var a = 0; a < N; a++) for (var b = a + 1; b < N; b++) {
    var dx = pts[a].x - pts[b].x, dy = pts[a].y - pts[b].y, dz = pts[a].z - pts[b].z;
    pairs.push([a, b, dx * dx + dy * dy + dz * dz]);
  }
  pairs.sort(function (p, q) { return p[2] - q[2]; });
  var links = [], used = {};
  for (var k = 0; k < pairs.length && links.length < 6; k++) {
    var p = pairs[k];
    if ((used[p[0]] || 0) < 2 && (used[p[1]] || 0) < 2) { links.push(p); used[p[0]] = (used[p[0]] || 0) + 1; used[p[1]] = (used[p[1]] || 0) + 1; }
  }

  var st = { ry: 0.6, rx: -0.18, tx: 0, ty: 0, spread: 1, sv: 0, target: 1 };

  function resize() {
    var rect = canvas.getBoundingClientRect();
    W = rect.width; H = rect.height;
    dpr = quality > 1 ? Math.min(2, window.devicePixelRatio || 1) : 1;
    canvas.width = Math.max(1, Math.round(W * dpr));
    canvas.height = Math.max(1, Math.round(H * dpr));
  }

  function project(q, sp, t) {
    var bob = q.core ? 1 : 1 + 0.035 * Math.sin(t * 0.0011 + q.ph);
    var x = q.x * sp * bob, y = q.y * sp * bob, z = q.z * sp * bob;
    var ry = st.ry + st.ty, rx = st.rx + st.tx;
    var c = Math.cos(ry), s = Math.sin(ry);
    var x1 = x * c + z * s, z1 = -x * s + z * c;
    c = Math.cos(rx); s = Math.sin(rx);
    var y1 = y * c - z1 * s, z2 = y * s + z1 * c;
    var R = W * 0.31, f = 3.4, kk = f / (f + z2);
    return { X: W / 2 + x1 * R * kk, Y: H / 2 + y1 * R * kk, Z: z2, r: q.s * R * kk, core: !!q.core };
  }

  function sphere(o) {
    var X = o.X, Y = o.Y, r = o.r;
    var near = Math.max(0, Math.min(1, (1.4 - o.Z) / 2.8)); // 0 far .. 1 near
    ctx.globalAlpha = 0.5 + near * 0.5;
    // body: dark tinted glass, almost clear in the middle so the type shows through
    var g = ctx.createRadialGradient(X - r * 0.2, Y - r * 0.25, r * 0.05, X, Y, r);
    g.addColorStop(0, 'rgba(22,26,28,0.42)');
    g.addColorStop(0.55, 'rgba(12,14,16,0.66)');
    g.addColorStop(0.88, 'rgba(7,8,9,0.9)');
    g.addColorStop(1, 'rgba(5,6,7,0.97)');
    ctx.beginPath(); ctx.arc(X, Y, r, 0, 6.2832); ctx.fillStyle = g; ctx.fill();
    if (quality > 1) {
      // lime-tinted reflection on the lower right
      g = ctx.createRadialGradient(X + r * 0.5, Y + r * 0.55, 0, X + r * 0.5, Y + r * 0.55, r * 0.85);
      g.addColorStop(0, 'rgba(210,246,55,0.26)');
      g.addColorStop(1, 'rgba(210,246,55,0)');
      ctx.fillStyle = g; ctx.fill();
      // soft cool reflection of the room on the upper left
      g = ctx.createRadialGradient(X - r * 0.35, Y - r * 0.4, 0, X - r * 0.35, Y - r * 0.4, r * 0.75);
      g.addColorStop(0, 'rgba(239,241,236,0.12)');
      g.addColorStop(1, 'rgba(239,241,236,0)');
      ctx.fillStyle = g; ctx.fill();
    }
    // thin bright rim
    var lw = Math.max(1, r * 0.035);
    ctx.lineWidth = lw;
    ctx.strokeStyle = 'rgba(239,241,236,0.26)';
    ctx.beginPath(); ctx.arc(X, Y, r - lw / 2, 0, 6.2832); ctx.stroke();
    // lime rim light on the side away from the key light
    ctx.lineWidth = Math.max(1.2, r * (o.core ? 0.05 : 0.06));
    ctx.strokeStyle = 'rgba(210,246,55,' + (0.55 + near * 0.4) + ')';
    ctx.beginPath(); ctx.arc(X, Y, r - ctx.lineWidth / 2, -0.25, 1.85); ctx.stroke();
    // specular highlight
    g = ctx.createRadialGradient(X - r * 0.38, Y - r * 0.44, 0, X - r * 0.38, Y - r * 0.44, r * 0.3);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.beginPath(); ctx.arc(X - r * 0.38, Y - r * 0.44, r * 0.3, 0, 6.2832); ctx.fillStyle = g; ctx.fill();
    ctx.globalAlpha = 1;
  }

  function draw(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var c = project(core, 1, t), list = [c], proj = [];
    for (var i = 0; i < N; i++) { var o = project(pts[i], st.spread, t); proj.push(o); list.push(o); }
    // lines first, so the glass sits on top of them; alpha by depth
    ctx.lineCap = 'round';
    for (i = 0; i < N; i++) {
      var o2 = proj[i], al = 0.1 + 0.32 * Math.max(0, Math.min(1, (1.2 - o2.Z) / 2.4));
      ctx.strokeStyle = 'rgba(183,188,182,' + al.toFixed(3) + ')'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(c.X, c.Y); ctx.lineTo(o2.X, o2.Y); ctx.stroke();
    }
    for (i = 0; i < links.length; i++) {
      var A = proj[links[i][0]], B = proj[links[i][1]], z = (A.Z + B.Z) / 2;
      ctx.strokeStyle = 'rgba(210,246,55,' + (0.12 + 0.3 * Math.max(0, Math.min(1, (1.2 - z) / 2.4))).toFixed(3) + ')';
      ctx.beginPath(); ctx.moveTo(A.X, A.Y); ctx.lineTo(B.X, B.Y); ctx.stroke();
    }
    list.sort(function (p, q) { return q.Z - p.Z; });
    for (i = 0; i < list.length; i++) sphere(list[i]);
  }

  var api = {
    still: reduce,
    burst: function () { st.sv += 0.11; },
    resize: function () { resize(); if (reduce) draw(0); },
    frame: function (t, ptr) {
      // frame-time guard: slow frames first drop reflections and DPR, then halve the frame rate
      if (lastT && quality > 0) {
        var dt = t - lastT;
        slow = dt > 32 && dt < 1000 ? slow + 1 : Math.max(0, slow - 1);
        if (slow > 3) { quality -= 1; slow = -20; resize(); }
      }
      lastT = t;
      if (quality === 0 && (skip = !skip)) return;
      st.ry += 0.0016;
      var rect = canvas.getBoundingClientRect(), cx = rect.left + W / 2, cy = rect.top + H / 2;
      var gx = 0, gy = 0, near = 0;
      if (fine && ptr.x > -900) {
        gx = Math.max(-1, Math.min(1, (ptr.x - cx) / (window.innerWidth / 2)));
        gy = Math.max(-1, Math.min(1, (ptr.y - cy) / (window.innerHeight / 2)));
        var d = Math.hypot(ptr.x - cx, ptr.y - cy) - W * 0.32;
        near = Math.max(0, Math.min(1, 1 - d / 180));
      } else {
        gx = Math.sin(t * 0.00042) * 0.45; gy = Math.cos(t * 0.00031) * 0.35; // idle drift on touch
      }
      st.ty += (gx * 0.55 - st.ty) * 0.06;
      st.tx += (-gy * 0.4 - st.tx) * 0.06;
      st.target = 1 + near * 0.34;
      st.sv += (st.target - st.spread) * 0.07;
      st.sv *= 0.8;
      st.spread += st.sv;
      draw(t);
    }
  };
  resize();
  draw(0);
  window.YKNode = api;
})();
