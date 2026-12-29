/* ask.js - the button of the assistant: a head of grains that breathes, blinks and turns to the pointer, beside it one word.
   YK.head(canvas)   draws such a head, look(x, y) turns it (-1..1); the panel has two more
   YK.ask            {at, btn, place(), side(), clear()} for the panel and the line that speaks first (src/ask/panel.js), which is fetched when the page rests, when the pointer or a finger comes near, or for ?ask= */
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
    function pace() { return Math.abs(to[0] - now[0]) + Math.abs(to[1] - now[1]) > .02 ? 30 : loop.heavy ? 0 : 12; }      // breathing needs a fifth of a pixel per picture: a head at rest must not keep the whole screen busy; where a picture costs a tenth of a second it does not breathe at all, it only turns
    var loop = new YK.Loop(c, draw, pace); loop.kick(); loop.still();
    window.addEventListener("resize", function () { size = 0; if (!YK.motionOn()) loop.still(); });
    return { look: function (x, y) { to = [Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y))]; if (loop.asleep) loop.kick(); } };
  };
  var head = YK.head(btn.lastElementChild);
  window.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") return; var x = e.clientX - innerWidth + 50, y = e.clientY - innerHeight + 50;
    head.look(x / 500, y / 400); if (!got && Math.hypot(x, y) < 320) fetchIt().catch(function () {});
  }, { passive: true });

  /* the words, and what one can press or fill in, that lie in a part of the window: a list of boxes. It is asked while the page is scrolled, so it must cost next to nothing:
     a list of what carries words near the window, made while the page rests or after three windows of way, in between only the boxes of that list (elementsFromPoint on a grid took 50 to 500 ms on a slow machine) */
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
    function frame(e) {                                       // what the parents of an element let through of it: a chat, a strip of film
      var k = { left: -1e5, right: 1e5, top: -1e5, bottom: 1e5 }, q;
      for (e = e.parentElement; e && e !== document.body; e = e.parentElement) if (getComputedStyle(e).overflow !== "visible") { q = e.getBoundingClientRect(); k = { left: Math.max(k.left, q.left), right: Math.min(k.right, q.right), top: Math.max(k.top, q.top), bottom: Math.min(k.bottom, q.bottom) }; }
      return k;
    }
    around().forEach(function (e) {
      var c = e.getBoundingClientRect(), k; if (!c.width || c.right <= l || c.left >= r || c.bottom <= t || c.top >= b) return;
      if (e.checkVisibility ? !e.checkVisibility({ opacityProperty: true, visibilityProperty: true, checkOpacity: true, checkVisibilityCSS: true }) : getComputedStyle(e).visibility !== "visible") return;
      k = frame(e); if (e.matches(PRESS) && (c.width < 300 || c.height < 120)) add(c, k);      // of a whole picture or card that can be pressed only the words count
      [].forEach.call(e.childNodes, function (n) { if (n.nodeType !== 3 || !n.data.trim()) return; var q = document.createRange(); q.selectNodeContents(n); [].forEach.call(q.getClientRects(), function (c) { add(c, k); }); });
    });
    return out;
  }
  function free(all, l, t, r, b) { return !all.some(function (c) { return c.right > l && c.left < r && c.bottom > t && c.top < b; }); }
  function clear(l, t, r, b) { return free(ground(l, t, r, b), l, t, r, b); }

  /* where it stands: whole, on free ground, as low as possible in the lower part of the window. Up to 1000 px the word always comes along and the whole button fades while a finger scrolls;
     on a computer the disc has the margin of the page for itself and only gives way when something slides under it. For a field it leaves */
  var ask = YK.ask = { at: at, btn: btn, place: place, side: side, clear: clear }, small = window.matchMedia("(max-width: 1000px)"), rest = 0, up = 0;
  function side() { var s = getComputedStyle(btn); return { r: window.innerWidth - parseFloat(s.right), b: window.innerHeight - parseFloat(s.bottom) + up, d: btn.offsetWidth, w: word.offsetWidth, up: up }; }
  function set(state, has) { at.dataset.at = state; at.classList.toggle("has-word", !!has); }
  function place(must) {                                      // must: it has the keyboard, so it has to stand somewhere
    var f = document.activeElement, s = side(), all, first = small.matches ? s.w : s.d, was = at.dataset.at, u;
    must = must === true || f === btn && btn.matches(":focus-visible");
    if (ask.open || f && f.matches(FIELD) && !at.contains(f)) { set("away"); return; }
    all = ground(s.r - s.w - 8, window.innerHeight * .5, s.r + 2, window.innerHeight);
    var high = window.scrollY < window.innerHeight / 2; if (!high) first = s.d;      // the word stands on the first screen only, further down the round face alone keeps to the margin
    function slot(w) { for (var v = 0; s.b - v - s.d - 4 > window.innerHeight * .5; v += 4) if (free(all, s.r - w - 4, s.b - v - s.d - 4, s.r + 2, s.b - v + 4)) return v; return -1; }
    u = slot(first); if (u < 0 && small.matches) u = slot(first = s.d); if (u < 0) { if (!must) { set("away"); return; } u = 0; first = s.d; }
    if (u !== up && was === "out") { set("away"); clearTimeout(rest); rest = setTimeout(place, 260); if (!must) return; }      // it goes as a whole and comes back as a whole, it never flies over the page
    if (u !== up) { up = u; at.style.setProperty("--up", u + "px"); btn.getBoundingClientRect(); }
    set("out", high && (first === s.w || free(all, s.r - s.w - 8, s.b - u - s.d - 4, s.r - s.d, s.b - u + 4)));
  }
  function soon() { clearTimeout(rest); rest = setTimeout(function () { place(); rest = setTimeout(place, 900); }, 280); }      // twice: words that come in with the scroll stand still a little later
  var busy = 0, from = window.scrollY;
  window.addEventListener("scroll", function () {
    moved = performance.now(); soon(); if (at.dataset.at !== "out" || btn.matches(":focus-visible")) return;
    if (small.matches) { if (Math.abs(window.scrollY - from) > 8) set("away"); return; }
    at.classList.remove("has-word"); if (!busy) busy = setTimeout(function () { busy = 0; var s = side(); if (at.dataset.at === "out" && !clear(s.r - s.d - 4, s.b - up - s.d - 4, s.r + 2, s.b - up + 4)) set("away"); }, 150);
  }, { passive: true });
  window.addEventListener("touchstart", function () { from = window.scrollY; }, { passive: true });
  ["resize", "load", "focusin", "focusout", "click"].forEach(function (n) { window.addEventListener(n, soon); });
  setInterval(function () {                                   // a chat that plays by itself, a word that comes in: it gives way, and does not come down again before the next scroll
    var s = side(), w = at.classList.contains("has-word") ? s.w : s.d; if (at.dataset.at === "out" && !document.hidden && !clear(s.r - w - 2, s.b - up - s.d - 2, s.r + 1, s.b - up + 2)) place();
  }, 1000);
  place();

  /* ---------- the panel ---------- */
  function fetchIt() {
    if (!got && !ask.texts) { ask.texts = fetch(at.dataset.texts); ask.texts.catch(function () { ask.texts = null; }); }      // both at once: the first press must not wait for one after the other
    return got = got || new Promise(function (ok, no) {
      var s = document.createElement("script"); s.src = at.dataset.panel; s.onload = ok; s.onerror = function () { got = null; no(); }; document.head.append(s);
    });
  }
  function open(id) { fetchIt().then(function () { ask.show(id); }, function () { location.hash = "contact"; }); }      // no panel: the form is the way
  ["pointerenter", "touchstart", "focus"].forEach(function (n) { btn.addEventListener(n, function () { fetchIt().catch(function () {}); }, { passive: true }); });
  btn.addEventListener("click", function () { open(); });
  /* the page has come to rest: the first press must not wait for the line */
  function calm() { if (!(navigator.connection && navigator.connection.saveData)) (window.requestIdleCallback || setTimeout)(function () { fetchIt().catch(function () {}); }, { timeout: 3000 }); }
  if (document.readyState === "complete") setTimeout(calm, 1500); else window.addEventListener("load", function () { setTimeout(calm, 1500); });

  var want = YK.params.get("ask"); if (want !== null) open(want);
})();
