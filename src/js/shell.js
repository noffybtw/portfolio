/* shell.js - what lies round every page.
   YK.hint(name, show, ms)  one hint at a time: show(done) is called ms after this call or as soon as the hint before it is gone; "lang" always speaks first.
                            show calls done() when its hint has left; a show without a parameter keeps the place for 8 s. Returns a function that takes the hint back. */
(function () {
  "use strict";
  var d = document.documentElement;

  /* ---------- one hint at a time ---------- */
  var hints = [], speaks = false, first = false, timer = 0;      // first: the language still has to speak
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

  /* ---------- reading line: follows the finger, so it is no movement of its own and stays with "Pause motion" ---------- */
  var line = document.querySelector(".rline"), room = 1, asked = 0;
  function read() { asked = 0; var p = Math.max(0, Math.min(1, window.scrollY / room)); line.style.setProperty("--p", p.toFixed(4)); line.classList.toggle("on", room > 40 && p > .001); }
  function ask() { if (!asked) asked = requestAnimationFrame(read); }
  function size() { room = Math.max(1, d.scrollHeight - window.innerHeight); ask(); }
  window.addEventListener("scroll", ask, { passive: true }); window.addEventListener("resize", size); window.addEventListener("load", size);
  if (window.ResizeObserver) new ResizeObserver(size).observe(document.body); size();

  /* ---------- the language: offered once, the choice is kept (base.html reads it before the page is painted) ---------- */
  var card = document.querySelector(".read"), KEEP = "yk-lang", SEEN = "yk-lang-seen";
  function keep(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  document.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest("a[hreflang]"); if (a) { keep(KEEP, a.getAttribute("hreflang")); keep(SEEN, "1"); } });
  var known = true; try { known = !!(localStorage.getItem(KEEP) || localStorage.getItem(SEEN)); } catch (e) {}
  if (card && !known) YK.hint("lang", function (done) {
    if (window.scrollY > window.innerHeight * .5) { done(); return; }      // already reading: nobody is asked any more, the header still has both languages
    var likely = "en", all = navigator.languages || [navigator.language || ""], i, id = 0, gone = false;
    for (i = 0; i < all.length; i++) { if (/^(cs|sk)/i.test(all[i])) { likely = "cs"; break; } if (/^en/i.test(all[i])) break; }
    card.setAttribute("data-likely", likely); card.hidden = false;
    var box = card.querySelector("div"), sw = document.querySelector(".header-actions .lang");
    /* under the switch in the header, on a phone at the bottom; where a word or a button of the first screen stands there, it goes beside the word or over the button */
    function hang() {
      card.style.left = card.style.bottom = ""; var r = sw ? sw.getBoundingClientRect() : {}, b = box.getBoundingClientRect(), c = card.getBoundingClientRect(), W = card.offsetWidth, most = d.clientWidth - W - 12;
      if (r.width) card.style.left = Math.round(Math.min(r.left + r.width / 2 - (b.left - c.left) - b.width / 2, most)) + "px";
      var x = card.offsetLeft, y = card.offsetTop, H = card.offsetHeight, under = [].map.call(document.querySelectorAll(".hero :is(h1 .w, .hero-lead, .btn, .hero-bottom > *)"), function (e) { return e.getBoundingClientRect(); }).filter(function (q) { return q.width && q.left < x + W + 10 && q.right > x - 10 && q.top - 10 < y + H && q.bottom + 4 > y; });
      if (!under.length) return;
      if (r.width) card.style.left = Math.round(Math.min(most, Math.max.apply(0, under.map(function (q) { return q.right; })) + 16)) + "px";
      else card.style.bottom = Math.round(window.innerHeight - Math.min.apply(0, under.map(function (q) { return q.top; })) + 12) + "px";
    }
    hang(); window.addEventListener("resize", hang);
    card.classList.add("on");
    function leave() {
      if (gone) return; gone = true; clearTimeout(id); keep(SEEN, "1"); window.removeEventListener("scroll", past); window.removeEventListener("resize", hang); document.removeEventListener("click", busy);
      if (card.contains(document.activeElement)) { var b = document.querySelector(".brand"); if (b) b.focus({ preventScroll: true }); }
      card.classList.remove("on"); setTimeout(function () { card.hidden = true; }, 500); done();
    }
    function past() { if (window.scrollY > window.innerHeight * .5) leave(); }
    function busy(e) { if (e.target.closest && e.target.closest(".meet-btn")) leave(); }
    function wait() { clearTimeout(id); id = setTimeout(function () { if (card.matches(":hover") || card.contains(document.activeElement)) wait(); else leave(); }, 8000); }
    wait(); setTimeout(function () { keep(SEEN, "1"); }, 1500); window.addEventListener("scroll", past, { passive: true }); document.addEventListener("click", busy);
    box.querySelector("button").addEventListener("click", function () { keep(KEEP, YK.lang); leave(); });
    card.querySelector(".read-x").addEventListener("click", leave);
    card.addEventListener("keydown", function (e) { if (e.key === "Escape") leave(); });
  }, d.classList.contains("intro") ? 1500 : 700);      // the page has opened first

  /* ---------- pointer ---------- */
  var cur = document.querySelector(".ptr"), fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  if (!cur || !cur.animate) return;
  var dot = cur.querySelector(".ptr-dot"), ring = cur.querySelector(".ptr-ring"), glow = cur.querySelector(".ptr-glow"), word = ring.firstElementChild;
  var NATIVE = 'input:not([type="submit"]):not([type="button"]):not([type="checkbox"]):not([type="radio"]), textarea, select, dialog, iframe, video[controls], audio, [contenteditable], [role="dialog"], .pv, [data-cursor="native"]';
  var PRESS = 'a[href], button, summary, label, [role="button"], [role="tab"], input';
  var on = false, met = false, x = 0, y = 0, at = null, as = "", hit = null, big = false, raf = 0, last = 0, stale = false, toned = 0, pulls = [];
  var S = [0, 0, 36, 36, 18], V = [0, 0, 0, 0, 0], GOAL = [0, 0, 36, 36, 18];      // the ring: middle x, y, width, height, corner

  /* what the pointer is at this place: the nearest element upwards that says something decides */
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
  /* the point is as light or dark as the writing under it, the ring as the writing round it: so both show on night, paper and buttons */
  function tone() { if (!at || !at.isConnected) return; cur.classList.toggle("dark", !light(at)); ring.classList.toggle("dark", !light(hit && hit.parentElement || at)); }

  /* ---------- the comet: moved fast the point stretches along its way, the ring folds into it and it leaves a tail and fine grains that are gone within half a second. Slow movement knows nothing of it ---------- */
  var heat = 0, speed = 0, when = 0, was = 0, way = [1, 0], px = 0, py = 0, tail = [], dust = [], cv = null, cx = null, drawn = null, D = 1;
  function head() { var a = heat ? Math.atan2(way[1], way[0]) : 0; dot.style.transform = "translate(" + x + "px," + y + "px)" + (heat ? " rotate(" + a.toFixed(3) + "rad) translateX(" + (-12 * heat).toFixed(2) + "px) scale(" + (1 + 3 * heat).toFixed(3) + "," + (1 - .22 * heat).toFixed(3) + ")" : ""); }
  function sow(X, Y) {        // grains along the way since the last event
    var l = tail[tail.length - 1]; if (!l || !heat) return; var dx = X - l.x, dy = Y - l.y, len = Math.hypot(dx, dy), n = Math.min(60, len / 1.9 * heat), i, k, off, v; if (len < 1) return;
    n = Math.floor(n + Math.random()); if (dust.length > 420) return;
    for (i = 0; i < n; i++) { k = Math.random(); off = (Math.random() + Math.random() - 1) * 8; v = Math.random() * 150 * heat; dust.push({ x: l.x + dx * k - dy / len * off, y: l.y + dy * k + dx / len * off, vx: dx / len * v - dy / len * off * 5, vy: dy / len * v + dx / len * off * 5, t: 0, life: .18 + Math.random() * Math.random() * .32, s: 1 + Math.random() * 1.7, ink: cur.classList.contains("dark") }); }
  }
  function wipe() { heat = speed = 0; tail = []; dust = []; if (cv) { cv.hidden = true; if (drawn) { cx.clearRect(drawn[0], drawn[1], drawn[2], drawn[3]); drawn = null; } } cur.classList.remove("fast"); }
  function comet(now, real, whole) {
    var dx = x - px, dy = y - py, took = when > was ? Math.max(.004, (when - was) / 1000) : whole, want, i, p, k; px = x; py = y; was = when;          // the way and its time both come from the events of the mouse: a page that stutters takes nobody's slow hand for a fast one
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
    /* the tail: one tapered band from the head back along the way */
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
      /* free in the air the ring stretches a little along its way */
      var fast = hit || as === "open" ? 0 : Math.min(.28, Math.hypot(V[0], V[1]) / 5200), turn = fast > .01 ? Math.atan2(V[1], V[0]) : 0, w = Math.max(8, S[2]), t = Math.max(8, S[3]);
      ring.style.width = w.toFixed(1) + "px"; ring.style.height = t.toFixed(1) + "px"; ring.style.borderRadius = Math.max(0, S[4]).toFixed(1) + "px";      // the box is alone in its layer (contain: strict): nothing else is laid out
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
    var rests = !at && (!met || e.type === "pointerover" || e.clientX === x && e.clientY === y); met = true; x = e.clientX; y = e.clientY; when = e.timeStamp; if (rests) return;      // a page that appears under a resting mouse gets events too: the normal pointer stays until the place changes
    cur.hidden = false;
    if (x >= d.clientWidth || y >= window.innerHeight) { show(false); at = null; return; }      // over the scroll bar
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

  /* a press throws a few grains off */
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
