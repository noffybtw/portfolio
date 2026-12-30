/* hero.js - the first screen, the director of the grains (dust.js draws them).
   He gathers out of the lights of his photo, answers a mouse, a finger and a tap, comes apart when the page is scrolled on, and goes over into the other photo when the theme changes.
   The button: ten grains fly out of him and become the names of the agents, the light goes from one to the next until a person touches one.
   Before that the page opens: photo, headline, text, buttons, header in one movement (hero.css, class .intro of the page), the grains wake when the first half of it is over.
   Without motion, WebGL or data to spare the photo simply stands there and the names just appear.
   His place in each photo: attributes of .shot (tools/photos.py). Render aids: ?t=<seconds> freezes the gathering, ?loose=0..1 the leaving, ?agents=1 opens the names, with ?loose=0 also ?held=<seconds>: how long the chosen name has been held. */
(function () {
  "use strict";
  var hero = document.querySelector(".hero"); if (!hero) return;
  var photo = hero.querySelector(".hero-photo"), shots = [].slice.call(photo.querySelectorAll(".shot")), root = document.documentElement;
  var narrow = window.matchMedia("(max-width: 900px)"), small = window.matchMedia("(max-width: 600px)"), bar = document.querySelector(".site-header");
  var num = function (k) { return YK.params.has(k) ? parseFloat(YK.params.get(k)) : null; }, freeze = num("t"), loose = num("loose");

  function shot() { return shots.filter(function (s) { return s.offsetWidth > 0; })[0]; }        // the photo of the current theme
  /* the numbers of a photo: the wide one, or on a phone the ones of its upright frame (-s) */
  function nums(s, name) { return (small.matches && s.dataset[name + "S"] || s.dataset[name] || "").split(" ").map(parseFloat); }
  function inHero(r) { var h = hero.getBoundingClientRect(); return { x0: r.left - h.left, y0: r.top - h.top, x1: r.right - h.left, y1: r.bottom - h.top }; }
  function rel(el) { return inHero(el.getBoundingClientRect()); }
  /* where a photo lies in the hero, in px and without the zoom of the open names; fx, fy: a part of the photo in px */
  function lie(s) {
    var c = getComputedStyle(s), h = parseFloat(c.height), w = parseFloat(c.width);
    return { x: photo.offsetLeft + s.offsetLeft, y: photo.offsetTop + s.offsetTop, w: w, h: h, fx: function (x) { return x * w; }, fy: function (y) { return y * h; } };
  }
  function place(s, q) { var f = lie(s); return { x0: f.x + f.fx(q[0]), y0: f.y + f.fy(q[1]), x1: f.x + f.fx(q[2]), y1: f.y + f.fy(q[3]) }; }
  function loaded(im) {
    return new Promise(function (ok, no) { if (im.complete && im.naturalWidth) ok(); else { im.addEventListener("load", ok, { once: true }); im.addEventListener("error", no, { once: true }); } })
      .then(function () { return im.decode ? im.decode() : null; });
  }

  /* ---------- the grains ---------- */
  var E = null, off = false, spec = null, size = "", fig = null, asked = null, greet = false;          // off: this browser cannot draw them; asked: the photo he is on his way to; greet: he was not seen gathering, one wave is due
  function able(s) { return !!(s && s.dataset.grains && YK.dust && !off && !root.classList.contains("no-dust") && !YK.reduce.matches && !root.classList.contains("motion-off")); }
  function stands(soft) {                                                  // the cover goes away: from here on he is in the picture, or the canvas shows what is loose
    if (!soft) { hero.classList.add("him"); return; }
    hero.classList.add("him-late"); setTimeout(function () { hero.classList.add("him"); }, 700);
  }
  function grains(s) { return small.matches ? s.dataset.grainsS : s.dataset.grains; }
  function images(s) {
    return Promise.all([".patch", ".base"].map(function (n) { var im = s.querySelector(n); im.loading = "eager"; return loaded(im); }));
  }
  function describe(s) {
    var f = lie(s), q = nums(s, "box"), r = nums(s, "rows"), L = nums(s, "lights"), x0 = Math.max(0, Math.ceil(-s.offsetLeft)), y0 = Math.max(0, Math.ceil(-s.offsetTop)), view = [x0, y0, Math.floor(Math.min(f.w, photo.clientWidth - s.offsetLeft)) - x0, Math.floor(Math.min(f.h, photo.clientHeight - s.offsetTop)) - y0], lights = [], rows = [], i;
    for (i = 0; i < L.length; i += 2) { var x = f.fx(L[i]), y = f.fy(L[i + 1]); if (x > 0 && x < f.w && y > view[1] + 10 && y < view[1] + view[3] * .92) lights.push(x / f.w, y / f.h); }
    var top = f.fy(r[0]), full = f.fy(r[1]), bottom = Math.min(full, view[1] + view[3]), n = (r.length - 2) / 2;
    for (i = 0; i < 16; i++) { var k = 2 + 2 * Math.min(n - 1, Math.floor((i + .5) / 16 * (bottom - top) / (full - top) * n)); rows.push(f.fx(r[k]), f.fx(r[k + 1])); }
    return { host: s, size: [f.w, f.h], view: view, box: [f.fx(q[0]), f.fy(q[1]), f.fx(q[2]) - f.fx(q[0]), f.fy(q[3]) - f.fy(q[1])], top: top, bottom: bottom, rows: rows, x: f.x, y: f.y,
      plate: s.querySelector(".patch").currentSrc, him: grains(s), lights: lights, fill: nums(s, "fill")[0], land: small.matches ? 36000 : narrow.matches ? 70000 : 120000, grain: [small.matches ? 1.2 : 1.6, 2.6], reach: narrow.matches ? [46, 50] : [44, 70], wave: narrow.matches ? 64 : 90, glow: /^n/.test(s.dataset.set) ? 1 : 0 };
  }
  function key() { var s = shot(); return s ? [s.dataset.set, s.offsetWidth, s.offsetHeight, photo.clientHeight].join() : ""; }
  function engine() {
    if (!E && !off) E = YK.dust({ fixed: freeze != null || loose != null, held: function () { return num("held"); }, keep: YK.params.get("grains") === "keep", fail: function () { E = null; off = true; stands(); say(null); }, here: function () { hero.dataset.him = "1"; other(2500); ahead(); } });
    if (!E) { off = true; stands(true); }
    return E;
  }
  /* he is wanted in the photo that shows now; from = the photo he leaves. First the engine: a machine that cannot draw him never fetches his picture */
  function begin(from) {
    var s = shot(), late = false;
    if (!able(s)) { stands(); return; } asked = s;
    if (document.hidden && freeze == null) { document.addEventListener("visibilitychange", function () { begin(); }, { once: true }); return; }
    if (!engine()) return;
    var id = freeze == null ? setTimeout(function () { late = true; stands(true); }, from ? 1500 : 6000) : 0, next;          // a slow line: he does not wait for his grains, they come later and answer the finger
    E.load(null, grains(s)).catch(function () {});
    images(s).then(function () { if (E && s === shot()) return E.ready(next = describe(s)).then(function () {
      clearTimeout(id); if (!E || s !== shot()) return;
      Object.assign(next, describe(s)); E.to(next); spec = next; size = key(); measure();
      if (loose != null) { E.here(); E.release(loose); }
      else if (late || window.scrollY > fig.top - bar.offsetHeight && freeze == null) { E.here(); greet = late; follow(); }
      else { greet = !from && freeze == null && fig.bottom > window.scrollY + window.innerHeight; E.gather({ from: from && Object.assign({}, from, { dx: from.x - next.x, dy: from.y - next.y }), quick: !!from, at: freeze }); }
      stands(); lead(); again();
    }); }).catch(function () { clearTimeout(id); stands(true); });
  }
  function measure() {
    var s = shot(); if (!s || !s.dataset.rows) return; var f = lie(s), r = nums(s, "rows"), y = hero.getBoundingClientRect().top + window.scrollY + f.y;
    fig = { top: y + f.fy(r[0]), bottom: Math.min(y + f.fy(r[1]), y + f.h) };
    var b = place(s, nums(s, "him")), at = hero.querySelector(".him-spot").style; at.left = b.x0 - photo.offsetLeft + "px"; at.top = b.y0 - photo.offsetTop + "px"; at.width = b.x1 - b.x0 + "px"; at.height = b.y1 - b.y0 + "px";
  }
  /* he leaves: it starts when his hair comes near the header, so that it is seen, and is over while his shoes are still on the screen. The scrolling leads the wind, a page that stands still never leaves him half gone */
  var calm = 0;
  function follow() {
    if (!E || !fig || loose != null) return;
    var head = bar.offsetHeight, vh = window.innerHeight, a = Math.max(24, fig.top - head - vh * .14), b = Math.max(a + (fig.bottom - fig.top) * .75, fig.bottom - head - vh * .3);
    var r = isOpen ? 0 : (window.scrollY - a) / (b - a); E.release(r);
    clearTimeout(calm); if (r > 0 && r < 1) calm = setTimeout(function () { if (E) E.release(r > .3 ? 1 : 0); }, 140);      // the page stands still: the wind brings to an end what the scrolling began, no grain hangs in the air
    if (greet && spec && !isOpen && window.scrollY < a && fig.bottom < window.scrollY + vh) greet = !E.wave(spec.box[0] + spec.box[2] / 2, spec.bottom);      // a phone shows half of him at first: the wave runs up when all of him is there
  }
  var near = false;                                                       // the photo was in view since the names opened: the button brings it there first, only then scrolling away closes them
  window.addEventListener("scroll", function () { follow(); if (!isOpen || !narrow.matches) return; if (!away()) near = true; else if (near) set(false); }, { passive: true });

  /* ---------- a mouse, a finger ---------- */
  function into(x, y) { var r = spec.host.getBoundingClientRect(), k = r.width / spec.size[0]; return [(x - r.left) / k, (y - r.top) / k]; }
  function onHim(p, pad) {
    var f = lie(spec.host), r = nums(spec.host, "rows"), n = (r.length - 2) / 2, i = Math.floor((p[1] - spec.top) / (f.fy(r[1]) - spec.top) * n); if (i < -1 || i > n || p[1] > spec.bottom + pad) return false;
    i = Math.min(n - 1, Math.max(0, i)); return p[0] > f.fx(r[2 + 2 * i]) - pad && p[0] < f.fx(r[3 + 2 * i]) + pad;
  }
  function touch(x, y) { if (!E || !spec) return; var p = into(x, y); if (onHim(p, 40)) E.point(p[0], p[1]); else E.point(); }
  function lift() { if (E) E.point(); }
  hero.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") touch(e.clientX, e.clientY); }, { passive: true });
  hero.addEventListener("pointerleave", lift);
  ["touchstart", "touchmove"].forEach(function (n) { hero.addEventListener(n, function (e) { touch(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true }); });
  ["touchend", "touchcancel"].forEach(function (n) { hero.addEventListener(n, lift, { passive: true }); });

  /* ---------- the agents ---------- */
  var block = document.getElementById("agents"), items = [].slice.call(block.querySelectorAll("li")), meet = hero.querySelector(".meet"), btn = meet.querySelector("button"), cap = meet.querySelector(".meet-cap");
  var isOpen = false, tour = 0, turn = -1, home = 0, curves = [], beams = [], mark = 0, FLY = .72, STEP = .07;          // tour: a timeout, then an interval, clearTimeout ends both
  items.forEach(function (li) { var b = document.createElement("button"), t = li.querySelector("b"); b.type = "button"; b.className = "who"; li.insertBefore(b, t); b.appendChild(t); });
  function say(li) {
    cap.textContent = li ? li.querySelector("span").textContent : cap.dataset.rest;
    items.forEach(function (x) { x.classList.toggle("on", x === li); x.firstElementChild.setAttribute("aria-pressed", x === li); });
    block.classList.toggle("one", !!li); hero.classList.toggle("job-near", !!(li && li.near)); if (!li) clearTimeout(home);
    var i = items.indexOf(li); if (E && li && beams[i]) E.sign(i, beams[i], mark, dots(li)); else if (E) E.sign();
  }
  /* what an agent does, as a sign: 700 places along the path of data-sign (24 x 24), a little beside the line so that it has a body */
  function dots(li) {
    if (li.dots) return li.dots;
    var p = document.createElementNS("http://www.w3.org/2000/svg", "path"), n = 700, rnd = YK.rnd(items.indexOf(li) + 7), out = li.dots = new Uint16Array(2 * n); p.setAttribute("d", li.dataset.sign);
    for (var i = 0, all = p.getTotalLength(); i < n; i++) { var q = p.getPointAtLength(all * ((i * .618034) % 1)); out[2 * i] = (q.x + (rnd() + rnd() - 1) * .4) / 24 * 65535; out[2 * i + 1] = (q.y + (rnd() + rnd() - 1) * .4) / 24 * 65535; }
    return out;
  }
  /* once round the ring: from the name over his head over to the other one, down there, and up again on the first side. seat number 0 is the lowest one of the first side: in that order the names come */
  function tourOf(k) { var h = items.length / 2; return k === 0 ? 0 : k <= h ? h + k - 1 : 2 * h - k; }
  function seatOf(i) { var h = items.length / 2; return i < h ? h - 1 - i : i; }
  function walk() {                                                       // the light goes from name to name by itself
    clearTimeout(tour); turn = -1;
    var next = function () { if (!YK.motionOn()) return; do turn = (turn + 1) % items.length; while (items[tourOf(turn)].hidden); say(items[tourOf(turn)]); };
    next(); tour = setInterval(next, 2400);
  }
  function pick(li) { if (!isOpen || li.classList.contains("on") && cap.getAttribute("aria-live") === "polite") { clearTimeout(home); return; } clearTimeout(tour); clearTimeout(home); cap.setAttribute("aria-live", "polite"); say(li); }

  function hits(a, b, m) { return a.x0 < b.x1 + m && a.x1 > b.x0 - m && a.y0 < b.y1 + m && a.y1 > b.y0 - m; }
  function lines(el) { var g = document.createRange(); g.selectNodeContents(el); return [].map.call(g.getClientRects(), inHero); }
  /* where he really stands, in slices of the outline: a name keeps clear of head, shoulders and arms */
  function body(s) {
    var q = nums(s, "him"), b = place(s, q), f = lie(s), cx = f.x + f.fx(q[4]), h = b.y1 - b.y0, day = /^d/.test(s.dataset.set), head = h * (day ? .105 : .055), neck = b.y0 + h * (day ? .25 : .15);
    return { all: b, cx: cx, head: { x0: cx - head, x1: cx + head, y0: b.y0, y1: neck }, trunk: { x0: b.x0, x1: b.x1, y0: neck, y1: b.y1 } };
  }
  /* his head as it stands on the screen: body() does not know the zoom of the open names on a phone */
  function shown(s, z) { var h = body(s).head, f = lie(s), X = function (x) { return f.x + z.x + (x - f.x) * z.k; }, Y = function (y) { return f.y + z.y + (y - f.y) * z.k; }; return { head: { x0: X(h.x0), x1: X(h.x1), y0: Y(h.y0), y1: Y(h.y1) } }; }
  function slices(s) { var f = lie(s), r = nums(s, "rows"), n = (r.length - 2) / 2, y = f.y + f.fy(r[0]), h = f.fy(r[1]) - f.fy(r[0]), out = []; for (var i = 0; i < n; i++) out.push({ x0: f.x + f.fx(r[2 + 2 * i]), x1: f.x + f.fx(r[3 + 2 * i]), y0: y + h * i / n, y1: y + h * (i + 1) / n }); return out; }
  /* the lit tower of the night photo (parts of the frame): no name lies on it */
  var TOWER = [[.678, .17, .708, .449], [.656, .448, .733, .673]];
  function put(li, x, y, left) { li.classList.toggle("left", left); li.style.transform = "translate(" + Math.round(x) + "px," + Math.round(y) + "px)"; li.at = { x: x, y: y, left: left }; }
  /* ten names round him, four fifths of a ring that is open at his feet: the first one of each side stands at the crown, the others go down on both sides at even steps of the oval. Every sign forms over its own name, the line of words stands under it.
     Its height is what the window leaves, its width is tried from wide to narrow: a name gives way only if its place is taken, the ring where they give way least wins */
  var OPEN = 144 * Math.PI / 180;
  function oval(a, b, n) {                                                // n places from the crown to the foot of one side, the same way apart: [x, y] from the middle, the angle from the crown
    var first = OPEN / (2 * n - 1), way = [[first, 0]], out = [], i, k;
    for (i = 1; i <= 90; i++) { var t = first + (OPEN - first) * i / 90, q = way[i - 1]; way.push([t, q[1] + Math.hypot(a * (Math.sin(t) - Math.sin(q[0])), b * (Math.cos(t) - Math.cos(q[0])))]); }
    for (k = i = 0; k < n; k++) { while (i < 90 && way[i][1] < way[90][1] * k / (n - 1) - .01) i++; out.push([a * Math.sin(way[i][0]), -b * Math.cos(way[i][0]), way[i][0]]); }
    return out;
  }
  function* wide(s, care) {                                                // care: how much a name gives way so that its line of words stands beside it
    var B = body(s), W = hero.clientWidth, side = parseFloat(getComputedStyle(hero).paddingRight), sizes = items.map(function (li) { return { w: li.offsetWidth, h: li.offsetHeight }; });
    var end = W - (W > 2600 ? 96 : side) + 10, spans = items.map(function (li) { var e = li.querySelector("span"); e.style.width = LINE + "px"; return e; }), tall = spans.map(function (e) { return e.scrollHeight; });      // a very wide window: he stands at its right, beside the shell of the page
    seat();
    var low = rel(hero.querySelector(".hero-bottom")).y0 - 8, top = bar.offsetHeight + 40, door = rel(meet), M = 32;       // over every name its sign has to fit, clear of the header
    var ghost = meet.insertBefore(cap.cloneNode(), cap); ghost.removeAttribute("aria-live"); ghost.style.cssText = "position:absolute;left:0;right:0;visibility:hidden";      // the line over the button grows upwards: the longest one has its room, too
    door.y0 = rel(cap).y1 - Math.max.apply(0, items.map(function (li) { ghost.textContent = li.querySelector("span").textContent; return ghost.offsetHeight; })); meet.removeChild(ghost);
    var words = lines(hero.querySelector("h1")).concat(lines(hero.querySelector(".hero-lead")), [].map.call(hero.querySelectorAll(".hero-live, .hero-actions a, .hero-bottom > *"), rel)).map(function (r) { r.x1 += 22; return r; });      // the bottom line, too: in a low window the words of Research lay on the clock (light, 1280 x 720)
    var man = slices(s).map(function (r) { return { x0: r.x0 - 12, y0: r.y0, x1: r.x1 + 12, y1: r.y1 }; });
    var fixed = [B.head, door].concat(man, words, s.dataset.set === "n" ? TOWER.map(function (q) { return place(s, q); }) : []);
    var half = Math.ceil(items.length / 2), f = lie(s), A = arm(s, { jobs: 1 }), from = [true, false].map(function (left) { return items.slice(0, half).map(function (li, k) { var p = A.at(k, half, left); return { x: p.x + f.x, y: p.y + f.y }; }); });
    var over = Math.max(top + 22, B.head.y0 - 42), foot = Math.min(low - 92, door.y0 - 28), best = null;
    /* a name that had to give way keeps the room for the sign over it, too: signs and letters of two names never lie on each other */
    function type(b, left) { return { x0: b.x0 + (left ? 0 : 13), x1: b.x1 - (left ? 13 : 0), y0: b.y0 + 9, y1: b.y0 + 35 }; }
    function sign(b, left) { return { x0: left ? b.x1 - 21 - M : b.x0 + 21, x1: left ? b.x1 - 21 : b.x0 + 21 + M, y0: b.y0 - 6 - M, y1: b.y0 - 6 }; }
    function line(b, left, i) { return { x0: left ? b.x1 - 21 - LINE : b.x0 + 21, x1: left ? b.x1 - 21 : b.x0 + 21 + LINE, y0: b.y0 + UNDER, y1: b.y0 + UNDER + tall[i] }; }      // where its line of words wants to stand
    for (var lift of [0, 26, 52, 78, 104, 130, 156]) { var crown = over - lift, high = (foot - crown) / (Math.cos(OPEN / (2 * half - 1)) - Math.cos(OPEN)); if (crown < top + 22) continue;      // a low window leaves little room beside him: then the crown of the ring stands higher
    for (var wider of [1.45, 1.35, 1.25, 1.15, 1.05, .95, .86, .78, .7, .62]) { yield; (function (k) {
      var ring = oval(k * high, high, half), taken = [], letters = [], signs = [], spots = [], sum = Math.abs(k - 1.1) * 30 + lift * .5;
      for (var j = 0; j < half; j++) for (var r = 0; r < 2; r++) {
        var i = j + r * half, w = sizes[i].w, h = sizes[i].h, t = ring[j], here = null, out = t[0] - w / 2 * Math.max(0, Math.cos(t[2]));       // where its inner end stands: up on the shoulder of the ring it is the middle of the name that lies on it
        if (best && sum >= best.sum) return;
        var solid = fixed.concat(taken), floor = crown + high * Math.cos(OPEN / (2 * half - 1)) + t[1] - h / 2;
        for (var dy = -6; dy <= 14; dy++) {
          var y = floor + dy * 8; if (y < top || y + h > low) continue;
          var row = solid.filter(function (q) { return y < q.y1 + 4 && y + h > q.y0 - 4; });                    // only what lies at this height: the search runs while the visitor waits for the first name
          var base = Math.abs(dy) * 1.3 + (!j && r && spots[0] ? Math.abs(y - spots[0].b.y0) : 0) + (j && spots[i - 1] && y < spots[i - 1].b.y0 + 10 ? 60 : 0), mid = y + h / 2;      // beside the name before it the two streams would cross: down is the way
          if (here && here.cost <= base) continue;
          for (var dx = -7; dx <= 22; dx++) {
            var d = out + dx * 8 - 9, x = r ? B.cx + d : B.cx - d - w, cost = base + Math.abs(dx);
            if (d < 8 || x + w > end || x < side || here && here.cost <= cost || row.some(function (q) { return x < q.x1 + 4 && x + w > q.x0 - 4; })) continue;
            var b = { x0: x, y0: y, x1: x + w, y1: y + h };
            var own = type(b, !r), mine = sign(b, !r); if (signs.some(function (q) { return hits(own, q, 3); }) || letters.some(function (q) { return hits(mine, q, 3); })) continue;
            cost += 110 * Math.max(0, strain(from[r][j], { x: r ? x + 21 + M / 2 : b.x1 - 21 - M / 2, y: mid - 28 - M / 2 }, r ? x + 6 : b.x1 - 6, mid - 14, !r) - .16);      // room for its stream beside him
            if (words.some(function (q) { return hits(mine, q, 1); })) cost += 200;                                // the sign over it stands on no text and no button (Czech, light, 1440 x 900: the sign of Web lay on the headline)
            if (here && here.cost <= cost) continue;
            var talk = line(b, !r, i); if (talk.x1 > end || talk.x0 < side || talk.y1 > low || fixed.some(function (q) { return hits(talk, q, 1); })) cost += care;      // better a step aside than a line that has to go over the button
            if (j && spots[i - 1] && hits(own, spots[i - 1].talk, AIR)) cost += care; if (here && here.cost <= cost) continue;
            here = { cost: cost, b: b, talk: talk };
          }
        }
        spots[i] = here; sum += here ? here.cost : 900; if (!here) continue;
        taken.push(here.b); letters.push(type(here.b, !r)); signs.push(sign(here.b, !r)); if (r && spots[j]) sum += Math.abs(spots[j].b.y0 - here.b.y0) * .1;
      }
      if (!best || sum < best.sum) best = { sum: sum, spots: spots };
    })(wider); } }
    items.forEach(function (li, i) {
      var q = best.spots[i]; li.hidden = !q; if (!q) return; put(li, q.b.x0, q.b.y0, i < half);
    });
    s.style.removeProperty("--open"); mark = M;
    var busy = words.map(function (r) { return { x0: r.x0, y0: r.y0, x1: r.x1 - 12, y1: r.y1 }; }).concat(slices(s), [rel(btn)]);
    return { jobs: function () { jobs(busy, side, end); }, k: 1, x: 0, y: 0 };
  }
  /* the job line stands under its name, clear of the frame that the pointer draws round it (8 px wider than the name on both sides, 2 px higher): at the edge of the name, or moved and narrower where the text, he, another name or the stream into its sign is in the way.
     No room there: beside the frame, on the outer side, as far from it as the name is on the inside. No room there either: it stays over the button */
  var UNDER = 56, BESIDE = 26, LINE = 240, AIR = 12;      // AIR: from the words of one name to the letters of the next one
  function jobs(busy, side, end) {
    var spans = items.map(function (li) { li.near = false; return li.querySelector("span"); });
    var rows = items.map(function (li) { return li.hidden || !li.at ? null : { x0: li.at.x, x1: li.at.x + li.offsetWidth, y0: li.at.y + 9, y1: li.at.y + 35 }; });      // the letters of the names
    [LINE, 224, 208, 192, 168].forEach(function (w) {
      spans.forEach(function (e, i) { if (!items[i].near) e.style.width = w + "px"; });
      var high = spans.map(function (e) { return e.scrollHeight; });
      items.forEach(function (li, i) {
        if (li.near || li.hidden || !li.at) return;
        var own = li.at.left ? li.offsetWidth - 21 - w : 21, mid = (li.offsetWidth - w) / 2, to = li.at.left ? 1 : -1, y = li.at.y + UNDER, others = rows.filter(function (r, k) { return r && k !== i; });
        [own, own - 12 * to, own - 24 * to, own + 12 * to, own + 24 * to, mid, li.at.left ? 21 : li.offsetWidth - 21 - w, null].some(function (dx) {
          if (dx === null) { dx = own = li.at.left ? -w - BESIDE : li.offsetWidth + BESIDE; y = li.at.y + (li.offsetHeight - high[i]) / 2; }
          var b = { x0: li.at.x + dx, y0: y, x1: li.at.x + dx + w, y1: y + high[i] };
          if (b.x0 < side || b.x1 > end || busy.some(function (r) { return hits(b, r, 1); }) || others.some(function (r) { return hits(b, r, AIR); }) || li.trail.some(function (q) { return hits(b, q, 1); })) return false;
          spans[i].style.top = y - li.at.y + "px"; spans[i].style.left = dx + "px"; spans[i].style.textAlign = dx === mid ? "center" : (Math.abs(dx - own) < 25) === li.at.left ? "right" : "left"; return li.near = true;
        });
      });
    });
  }
  /* a phone, a tablet: the same ring. The first pair stands over his hair with the place of their signs between them, four names go down on each side on a calm arc that keeps the same distance to his outline. The photo moves and grows as little as the names need */
  var FORMS = [[2.5, 3.4, 0], [2.5, 3.4, 14], [2.5, 3.4, 28], [4, 4.6, 0], [4, 4.6, 10], [4, 4.6, 20], [4, 4.6, 30], [4, 4.6, 40], [2.5, 3.4, 42], [2.5, 3.4, 56], [2.5, 3.4, 70], [4, 4.6, 54], [4, 4.6, 70]];       // the row where the arc is widest, its half height in rows, how much wider than his outline needs
  function* round(s, care) {                                               // care: how much the ring gives way downwards so that the signs of the first two stand clear of the soft upper edge of the photo
    var f = lie(s), W = photo.clientWidth, H = photo.clientHeight, ox = s.offsetLeft, oy = s.offsetTop, r = nums(s, "rows"), n = (r.length - 2) / 2, half = Math.ceil(items.length / 2), high = 44, edge = W <= 600 ? 10 : 28, clear = 9, best = null;
    var wds = items.map(function (li) { return li.offsetWidth; }), top = f.fy(r[0]), tall = f.fy(r[1]) - top, l = [], rr = [], i;
    r.slice(2).forEach(function (v, i) { (i % 2 ? rr : l).push(f.fx(v)); });
    var axis = (Math.min.apply(0, l) + Math.max.apply(0, rr)) / 2, hair = (l[0] + rr[0]) / 2, foot = H - (cap.offsetHeight + 22), from = [];
    for (var k of [1, 1.06, 1.12, 1.18, 1.24, 1.3, 1.36, 1.42]) {
      var tx = Math.min(0, Math.max(W - k * f.w, W / 2 - axis * k)) - ox, cx = (axis + hair) / 2 * k + tx + ox;
      for (var up = 0; up <= 1.001; up += .125) {
        var ty = Math.min(-oy, H - oy - k * f.h) * (1 - up) + -oy * up, hy = oy + ty + top * k;          // hy: his hair on the screen
        if (hy < 30 || hy > H * .62) continue;
        yield;
        var A = arm(s, { x: tx, y: ty, k: k }); for (i = 0; i < 2 * half; i++) { var p = A.at(i % half, half, i < half); from[i] = { x: p.x * k + tx + ox, y: p.y * k + ty + oy }; }
        var tight = Math.max(0, A.all * k * .085 - Math.min(Math.hypot(from[1].x - from[0].x, from[1].y - from[0].y), Math.hypot(from[half + 1].x - from[half].x, from[half + 1].y - from[half].y))) * 240;          // the places on his arm need room between them
        [46, 50, 54, 58, 62].forEach(function (step) {
          var M = Math.min(24, step - 26);
          for (var y0 = M + 22; y0 + step * (half - 1) + high / 2 < foot; y0 += 9) {          // over the first two names their signs have to fit, too, clear of the header
            var need = [];                                                 // how far his outline reaches at the height of each name
            for (i = 0; i < 2 * half; i++) {
              var y = y0 + i % half * step; need[i] = 6;
              for (var c = Math.max(0, Math.floor((y - 17 - hy) / tall / k * n)); c < n && hy + tall * k * c / n < y + 17; c++) need[i] = Math.max(need[i], i < half ? cx - l[c] * k - tx - ox : rr[c] * k + tx + ox - cx);
            }
            FORMS.forEach(function (form) {
              var more = form[2] * Math.min(W <= 600 ? 1.8 : 3, Math.max(1, (W - 400) / 90));
              var cost = tight + Math.max(0, M + 39 - y0) * care + Math.max(0, y0 + 24 - hy) * 12 + (k - 1) * 190 + Math.abs(axis * k + tx + ox - W / 2) * (W <= 600 ? 1.1 : .25) + (W <= 600 ? 0 : hy * .4) - step * 2 + Math.abs(y0 - (hy - 34)) * (form[0] === 2.5 ? .5 : .12), arc = [0, 0], j, side;
              if (best && cost - more * .7 >= best.cost) return;
              for (side = 0; side < 2; side++) for (j = 1; j < half; j++) arc[side] = Math.max(arc[side], (need[side * half + j] + clear) / Math.sqrt(1 - Math.pow((j - form[0]) / form[1], 2)));
              cost += Math.abs(arc[0] - arc[1]) * .4 + (arc[0] + arc[1]) * .25 - more * (form[0] === 2.5 && W <= 600 ? 0 : .7); arc[0] += more; arc[1] += more;
              var spots = [], apart = function (side, j) { return arc[side] * Math.sqrt(1 - Math.pow((j - form[0]) / form[1], 2)); }, crown = [0, half].map(function (q, side) { return Math.max(apart(side, 0), need[q] + clear); }), least = Infinity, wing = 0;
              for (var out = 0; out <= 48; out += 4) {                       // the two at the crown stand a little further apart if their streams need it to come up between him and them, both by the same step
                var sum = out + [0, half].reduce(function (sum, q, side) {
                  var d = crown[side] + out; if (out && d + wds[q] > (side ? W - edge - cx : cx - edge)) return Infinity;
                  return sum + 600 * Math.max(0, strain(from[q], { x: side ? cx + d + 12 : cx - d - 12, y: y0 - 15 - M / 2 }, side ? cx + d - 6 : cx - d + 6, y0 - 10, !side) - .2);
                }, 0);
                if (sum < least) { least = sum; wing = out; }
              }
              crown = crown.map(function (d) { return d + wing; }); cost += least * .1;
              for (var q = 0; q < items.length; q++) {
                if (best && cost >= best.cost) return;                       // it only gets worse from here
                side = q >= half ? 1 : 0; j = q % half; var d = j ? apart(side, j) : crown[side], bent = -9, held = -9;
                var x = side ? cx + d : cx - d - wds[q], over = side ? x + wds[q] - (W - edge) : edge - x;
                if (over > 0) cost += 60 + over * 200;
                var e = { x: side ? x + 12 : x + wds[q] - 12, y: y0 + j * step - 15 - M / 2 };
                for (var m = j; m < half; m++) {               // its stream passes the inner ends of the names below, too
                  var d2 = m === j ? d - 6 : apart(side, m) - 10;
                  var by = strain(from[q], e, side ? cx + d2 : cx - d2, y0 + m * step - 10, !side); bent = Math.max(bent, by); cost += 200 * Math.max(0, by - .12);
                }
                for (m = 0; m < j; m++) held = Math.max(held, strain(from[q], e, from[q - j + m].x, from[q - j + m].y, !!side));      // and outside of the places above its own: both at once, or it would cross their streams
                cost += 600 * Math.max(0, bent + held + .04);
                spots.push({ x: x, y: y0 + j * step - high / 2, left: !side });
              }
              if (!best || cost < best.cost) best = { cost: cost, k: k, x: tx, y: ty, step: step, spots: spots };
            });
          }
        });
      }
    }
    mark = Math.min(24, best.step - 26);
    items.forEach(function (li, q) { li.hidden = li.near = false; put(li, best.spots[q].x + photo.offsetLeft, best.spots[q].y + photo.offsetTop, best.spots[q].left); });
    s.style.setProperty("--open", "translate(" + best.x.toFixed(1) + "px," + best.y.toFixed(1) + "px) scale(" + best.k + ")");
    return best;
  }
  /* where the streams leave him: the places of one side lie evenly along his outline, from the shoulder to the hand. Both ends come out of his outline: the shoulder is the first slice with two thirds of his greatest width, the hand the last one before he gets narrow.
     z: how the open names have moved the photo; on a phone his lower part melts into the page, there the last place is where he can still be seen. If too little of the arm is left, the first place goes up the slope of the shoulder, never into the head. All in px of the photo */
  function arm(s, z) {
    var f = lie(s), r = nums(s, "rows"), n = (r.length - 2) / 2, top = f.fy(r[0]), row = (f.fy(r[1]) - top) / n, w = [], a = 0, ways = [];
    for (var i = 0; i < n; i++) w.push(r[3 + 2 * i] - r[2 + 2 * i]);
    var most = Math.max.apply(0, w), b = w.indexOf(most); while (w[a] < .68 * most) a++; while (b + 1 < n && w[b + 1] >= .92 * most) b++;
    var y0 = top + row * (a + .5), hand = top + row * (b + .5), low = (photo.clientHeight - s.offsetTop - z.y - 92) / z.k, y1 = z.jobs ? hand : Math.min(hand, low), neck = body(s).head.y1 - f.y + row * .3, all = Math.min(top + row * n, low + 60 / z.k) - top;
    function x(y, left) { var q = Math.min(n - 1.001, Math.max(0, (y - top) / row - .5)), i = Math.floor(q), c = left ? 2 : 3; return f.fx(r[c + 2 * i] + (r[c + 2 * i + 2] - r[c + 2 * i]) * (q - i)); }
    var part = 0; for (i = Math.round((neck - top) / row); i < n && top + row * i < y1 + all * .05; i++) part += row * f.fx(Math.min(w[i], most / 4));      // an arm: the outer quarter of him from the neck to the hand. 8 % of it go, by what one sees on the screen: how much a patch shows follows from the light behind him and the size of the picture
    return { part: part * (/^n/.test(s.dataset.set) ? small.matches ? .069 : .085 : small.matches ? .078 : .071), all: all, at: function (k, m, left) {
      var way = ways[left ? 0 : 1];
      if (!way) {                                                           // up from the hand: [height, length of the outline so far]
        way = ways[left ? 0 : 1] = []; var step = row / 6, len = 0, px = x(y1, left);
        for (var y = y1; way.length < 2 || y >= neck && (y >= y0 || len < all * .36); y -= step) { var qx = x(y, left); if (y < y1) len += Math.hypot(qx - px, step); way.push([y, len]); px = qx; }
      }
      var end = way[way.length - 1][1], to = end * (1 - (m > 1 ? k / (m - 1) : .5)), j = 1; while (j < way.length - 1 && way[j][1] < to) j++;
      var p = way[j - 1], q = way[j], v = p[0] + (q[0] - p[0]) * Math.min(1, Math.max(0, (to - p[1]) / (q[1] - p[1]))); return { x: x(v, left), y: v };
    } };
  }
  function signAt(li, at, d, desk) { return { x: at.left ? at.x + li.offsetWidth - d : at.x + d, y: at.y + li.offsetHeight / 2 - (desk ? 28 : 15) - mark / 2 }; }       // the middle of the sign over a name, d from its inner end
  /* how far a way from p has to bend round the inner end of its own name to reach the sign over it, as a share of its length (below 0: there is that much room): a name stands so that this stays small */
  function strain(p, e, inner, low, left) {
    var dx = e.x - p.x, dy = e.y - p.y, L = dx * dx + dy * dy, t = Math.min(.95, ((inner - p.x) * dx + (low - p.y) * dy) / L), off = ((inner - p.x) * (left ? -dy : dy) + (low - p.y) * (left ? dx : -dx)) / L;
    return t <= .1 ? -9 : off / (4 * t * (1 - t));
  }
  function cross(a, b) {
    function side(p, q, r) { return (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x); }
    for (var i = 1; i < a.length; i++) for (var j = 1; j < b.length; j++) if (side(a[i - 1], a[i], b[j - 1]) * side(a[i - 1], a[i], b[j]) < 0 && side(b[j - 1], b[j], a[i - 1]) * side(b[j - 1], b[j], a[i]) < 0) return true;
    return false;
  }
  /* everything the search below looks at. As long as this stays the same, the places found last time are the right ones */
  var known = "", gone = [], cutout = "";
  function state(s) {
    var at = ["h1", ".hero-lead", ".hero-actions", ".hero-bottom", ".meet"].map(function (q) { var r = rel(hero.querySelector(q)); return [r.x0, r.y0, r.x1, r.y1].map(Math.round); });
    return [key(), s.offsetLeft, s.offsetTop, hero.clientWidth, cap.offsetHeight, btn.textContent, !!(E && spec && spec.host === s)].concat(items.map(function (li) { return li.offsetWidth; }), at).join();
  }
  /* places for the names, and for each one the way of its grain: from his body in an arc to the dot. This is the heavy part of the press, so it is done ahead, in a quiet moment after he has gathered or when the pointer comes to the button */
  var ahead = YK.debounce(function () {
    if (isOpen || document.hidden || E && !hero.dataset.him) return;
    delete hero.dataset.names; var g = hunt = search(), idle = window.requestIdleCallback || function (fn) { setTimeout(fn, 0); };
    idle(function step(dl) { if (hunt !== g) return; var t = performance.now(); do { if (g.next().done) { hunt = null; hero.dataset.names = "1"; return; } } while (performance.now() - t < 5 || dl && !dl.didTimeout && dl.timeRemaining() > 3); idle(step, { timeout: 200 }); }, { timeout: 200 });
  }, 1500);
  /* The search in small steps: a tenth of a second and more of pure counting, on a phone the page would stand still for it. ahead(): some milliseconds of it in every quiet moment.
     ring(): somebody waits for the names, all steps at once; a search that is already on its way is brought to its end and not begun anew, the next one only looks whether everything still stands as it did. data-names: the places are ready */
  var hunt = null;
  function ring() { var g = hunt; hunt = null; if (g) while (!g.next().done); g = search(); while (!g.next().done); hero.dataset.names = "1"; }
  function* search(again) {
    var s = shot(), care = again || 0; if (!s || !s.dataset.rows) return;
    items.forEach(function (li) { li.hidden = false; });
    var now = state(s); if (now === known) { items.forEach(function (li, i) { li.hidden = gone[i]; }); hole(s); return; }
    var z = yield* narrow.matches ? round(s, [30, 14, 4][care]) : wide(s, [16, 5, 0][care]), f = lie(s), r = nums(s, "rows"), n = (r.length - 2) / 2, top = f.fy(r[0]), tall = f.fy(r[1]) - top;
    var fx = function (x) { return (x - f.x - z.x) / z.k; }, fy = function (y) { return (y - f.y - z.y) / z.k; };
    curves = items.map(function (li, i) {
      if (li.hidden || !li.at) return null;
      var x = fx(li.at.x + (li.at.left ? li.offsetWidth - 11.5 : 11.5)), y = fy(li.at.y + li.offsetHeight / 2), v = Math.min(.8, Math.max(.2, (y - top) / tall + .1)), j = Math.min(n - 1, Math.floor(v * n)), a = f.fx(r[2 + 2 * j]), b = f.fx(r[3 + 2 * j]);
      var px = li.at.left ? a + (b - a) * .3 : b - (b - a) * .3, py = top + tall * v, d = Math.hypot(x - px, y - py);
      return [px, py, px + (x - px) * .45, Math.min(py, y) - d * (.16 + .05 * (i % 3)), x, y];
    });
    /* the sign stands over the frame of the pointer, on a phone (no frame) nearer. The stream leaves him at a place of its own: the highest name takes the highest place, so no stream crosses another one */
    var A = arm(s, z), B = shown(s, z), stand = [], keep = function (x0, y0, x1, y1, cost) { stand.push({ x0: x0, y0: y0, x1: x1, y1: y1, cost: cost }); }, H = B.head, w = (H.x1 - H.x0) * .16;
    items.forEach(function (o) { if (o.hidden || !o.at) return; var a = o.at.x, b = a + o.offsetWidth, l = o.at.left; o.word = { x0: a + (l ? 3 : 19), y0: o.at.y + 10, x1: b - (l ? 19 : 3), y1: o.at.y + 34 }; keep(a + (l ? 10 : 5), o.at.y + 14, b - (l ? 5 : 10), o.at.y + 30, .5); keep(o.word.x0, o.word.y0, o.word.x1, o.word.y1, 6); });
    keep(H.x0 - 6, H.y0 - 6, H.x1 + 6, H.y1, .7); keep(H.x0 + w, H.y0, H.x1 - w, H.y1, 9);
    function* ways(d) {                                                      // answers how much is in the way of the worst one
      beams = []; var worst = 0;
      for (var left of [true, false]) {
        var mine = items.filter(function (li) { return !li.hidden && li.at && li.at.left === left; }).sort(function (p, q) { return p.at.y - q.at.y; }), all = [];
        for (var k = 0; k < mine.length; k++) { yield; all.push(paths(mine[k], k, mine.length, left, d)); }
        /* the ways of one side as a fan: every bend of a name with the best bend of the one above it that it does not cross; the smallest sum of the whole side wins */
        for (k = 1; k < all.length; k++) {
          yield; var above = all[k - 1].sort(function (a, b) { return a.sum - b.sum; });
          all[k].forEach(function (q) {
            for (var i = 0, least = Infinity; i < above.length && above[i].sum < least; i++) { var o = above[i], over = cross(o.trail, q.trail) ? 6 : 0; if (o.sum + over < least) { least = o.sum + over; q.up = o; q.over = over; } }
            q.sum = q.cost + least;
          });
        }
        var q = all.length && all[all.length - 1].reduce(function (a, b) { return b.sum < a.sum ? b : a; });
        for (k = mine.length - 1; k >= 0; k--, q = q.up) { mine[k].trail = q.trail.slice(1).map(function (v) { return { x0: v.x - 10, x1: v.x + 10, y0: v.y - 8, y1: v.y + 8 }; }); beams[items.indexOf(mine[k])] = mine[k].way = q.way; worst = Math.max(worst, q.cost + (q.over || 0)); }
      }
      return worst;
    }
    /* one soft bend: the middle of the way lies up to a quarter of the distance beside the straight line, better a tenth. It goes over no word and not over his face */
    function paths(li, k, m, left, d) {
      var p = A.at(k, m, left), e = signAt(li, li.at, d, z.jobs), x = fx(e.x), y = fy(e.y), real = E && E.edge(p.y, left ? -1 : 1), out = []; if (real != null) p.x = real;
      var dx = x - p.x, dy = y - p.y, nx = left ? -dy : dy, ny = left ? dx : -dx;
      for (var b = -5, fine = z.jobs ? .5 : .25; b <= 8; b += fine) for (var a = .35; a < .96; a += .12) {      // on a phone all streams of a side pass one narrow place: smaller steps there. The hand is half in the pocket or in the fade of the photo: a tenth more
        var off = b * .06, cost = Math.abs(b - 3.4) * .07 + Math.abs(a - .5) * .3, v = [p.x, p.y, p.x + dx * a + nx * off, p.y + dy * a + ny * off, x, y, left ? -1 : 1, A.part * (k === m - 1 ? 1.1 : 1)], hit = [], trail = [];
        for (var i = 0; i <= 25; i++) {
          var t = i / 25, u = 1 - t, X = f.x + z.x + z.k * (u * u * v[0] + 2 * t * u * v[2] + t * t * x), Y = f.y + z.y + z.k * (u * u * v[1] + 2 * t * u * v[3] + t * t * y); trail.push({ x: X, y: Y });
          for (var n = 0; n < stand.length; n++) { var q = stand[n]; if (!hit[n] && X > q.x0 && X < q.x1 && Y > q.y0 && Y < q.y1) { hit[n] = 1; cost += q.cost; } }
        }
        trail.unshift({ x: trail[0].x + (left ? 80 : -80), y: trail[0].y + 20 }); out.push({ cost: cost, sum: cost, way: v, trail: trail });      // it begins inside him: the stream of a lower place passes outside of a higher one
      }
      return out;
    }
    var at = [21 + mark / 2, 21, 12], got = [];                             // names over his shoulders: the signs stand nearer to the dots if a stream had to go over letters or through another one, all of them or none
    do got.push(yield* ways(at[got.length])); while (got[got.length - 1] > 2 && !z.jobs && got.length < 3);
    if (got.length === 3 && Math.min(got[0], got[1]) <= got[2]) yield* ways(at[got[0] <= got[1] ? 0 : 1]);
    if (care < 2 && (Math.min.apply(0, got) > 2 || z.jobs && (items.some(function (li) { return li.hidden; }) || Math.abs(items[0].at.y - items[items.length / 2].at.y) > 16))) { yield* search(care + 1); return; }      // a low window or a narrow phone has no room for everything: first ten names on clean ways, then the rest
    curves.forEach(function (c, i) { if (c && beams[i]) { c[0] = beams[i][0]; c[1] = beams[i][1]; } });        // the grain that becomes the name comes out of the same place
    if (z.jobs) z.jobs();
    mark /= z.k; known = now; gone = items.map(function (li) { return li.hidden; });
    hole(s);
  }
  function hole(s) { if (cutout === known || !s.dataset.grains || !isOpen && !E) return; cutout = known; shade(s, nums(s, "box"), lie(s)); }      // searched ahead without grains (less motion, no graphics card): his outline is fetched with the press, not before
  function shade(s, q, f) {                                               // the photo steps back, he does not: his outline is cut out of the shade
    var el = s.querySelector(".veil"), v = el.style, x0 = f.fx(q[0]), y0 = f.fy(q[1]), h = f.fy(q[3]) - y0;
    v.setProperty("--him", "url(" + grains(s) + ")"); v.setProperty("--him-at", (x0 - el.offsetLeft).toFixed(1) + "px " + y0.toFixed(1) + "px"); v.setProperty("--him-size", (f.fx(q[2]) - x0).toFixed(1) + "px " + h.toFixed(1) + "px");
  }
  function lead() { if (E) curves.forEach(function (c, i) { E.fly(i, isOpen ? c : null, -99); }); }
  function veil() {
    if (!E) return; var c = getComputedStyle(root).getPropertyValue("--bg").trim(), v = parseInt(c.slice(1), 16), k = isOpen ? parseFloat(getComputedStyle(hero).getPropertyValue("--back")) : 0;
    E.veil([(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255], k);
  }
  function away() { var r = photo.getBoundingClientRect(), h = bar.offsetHeight; return r.top < h - r.height * .3 || r.top > window.innerHeight - r.height * .45; }
  function set(on) {
    if (on === isOpen) return; isOpen = on; clearTimeout(tour); cap.setAttribute("aria-live", "off"); say(null);
    var play = !!E && YK.motionOn() && freeze == null;
    if (on) { near = !away(); ring(); follow(); }
    items.forEach(function (li, i) { li.style.setProperty("--d", (on && play ? .12 + seatOf(i) * STEP + FLY * .72 : 0) + "s"); });
    if (play) { lift(); curves.forEach(function (c, i) { if (c) E.fly(i, c, on ? .12 + seatOf(i) * STEP : seatOf(i) * .025, !on); }); }
    hero.classList.toggle("is-open", on); veil();
    btn.setAttribute("aria-expanded", on); btn.textContent = btn.getAttribute(on ? "data-close" : "data-open");
    if (on && YK.motionOn()) tour = setTimeout(walk, 1000 * (play ? .5 + items.length * STEP + FLY : .8));
    if (!on) follow();
  }
  btn.addEventListener("click", function () {
    set(!isOpen); if (!isOpen || !narrow.matches) return;                // the photo, the line and the button come into view together
    var r = photo.getBoundingClientRect(), h = bar.offsetHeight, over = meet.getBoundingClientRect().bottom + 12 - r.top - (window.innerHeight - h), to = r.top - h + Math.max(0, over);
    window.scrollBy({ top: to, behavior: YK.reduce.matches ? "auto" : "smooth" });
  });
  ["pointerenter", "focus"].forEach(function (n) { btn.addEventListener(n, function () { if (!isOpen) ring(); }); });
  document.addEventListener("keydown", function (e) { if (e.key !== "Escape" || !isOpen) return; var inside = block.contains(document.activeElement); set(false); if (inside) btn.focus({ preventScroll: true }); });
  document.addEventListener("click", function (e) {
    if (E && spec && hero.contains(e.target) && !e.target.closest("a, button")) { var p = into(e.clientX, e.clientY); if (onHim(p, 4)) E.wave(p[0], p[1]); }
    if (isOpen && !e.target.closest(".meet, .agents li, .site-header, .pv")) set(false);
  });
  items.forEach(function (li) {
    li.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") pick(li); });
    li.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse" && isOpen) { clearTimeout(home); home = setTimeout(function () { if (isOpen) say(null); }, 220); } });       // the way to the next name is no leaving
    li.firstElementChild.addEventListener("click", function () { pick(li); });
    li.firstElementChild.addEventListener("focus", function () { if (this.matches(":focus-visible")) pick(li); });
  });

  /* ---------- the local time, in words ---------- */
  var local = hero.querySelector(".local");
  function lastSunday(y, m) { var e = new Date(Date.UTC(y, m + 1, 0, 1)); return e.setUTCDate(e.getUTCDate() - e.getUTCDay()); }       // 01:00 UTC, when Europe changes its clocks
  function tick() {                                                     // by hand: the time zone tables of Intl cost a tenth of a second at the start
    var n = Date.now(), y = new Date(n).getUTCFullYear(), summer = n >= lastSunday(y, 2) && n < lastSunday(y, 9);
    local.textContent = local.dataset.text.replace("{t}", new Date(n + (summer ? 2 : 1) * 36e5).toISOString().slice(11, 16));
  }
  tick(); setInterval(tick, 20000);                                      // at once and not in a quiet moment: the words beside the names have to know where it stands

  /* ---------- the photo of the other theme is fetched before it is needed, but never while he gathers ---------- */
  var once = false;
  function fetchOther() {
    if (once) return; once = true;
    shots.forEach(function (s) {
      if (!/^(n|d)$/.test(s.dataset.set) || s === shot()) return;
      if (!able(s) || !E) { s.querySelector(".base").loading = "eager"; return; }
      images(s).then(function () { if (E) return E.load(s.querySelector(".patch").currentSrc, grains(s)); }).catch(function () { once = false; });
    });
  }
  function other(ms) { if (!(navigator.connection && navigator.connection.saveData)) setTimeout(fetchOther, ms); }
  document.querySelectorAll(".theme").forEach(function (b) { ["pointerenter", "focus", "pointerdown"].forEach(function (n) { b.addEventListener(n, fetchOther, { once: true }); }); });
  function afterPage() { other(6000); ahead(); }
  if (document.readyState === "complete") afterPage(); else window.addEventListener("load", afterPage);      // the parts of the page may start after the window is loaded (YK.task)

  function again() { if (isOpen) { ring(); lead(); veil(); var li = items.filter(function (x) { return x.classList.contains("on"); })[0]; if (li) say(li); } else { hunt = null; seat(); ahead(); } }
  function seat() {                                                       // the button stands clear of the arm at its own height, where the window is narrow the line over it breaks earlier
    var s = shot(); if (!s || !s.dataset.him || narrow.matches) return; var end = hero.clientWidth - parseFloat(getComputedStyle(hero).paddingRight), foot = rel(meet).y1;
    var x = Math.min(end - 170, slices(s).reduce(function (x, r) { return r.y1 > foot - 130 && r.y0 < foot ? Math.max(x, r.x1) : x; }, 0) + 28); meet.style.setProperty("--meet-x", Math.round(x) + "px"); meet.style.setProperty("--meet-w", Math.floor(end - x) + "px");
  }
  function changed() {                                                    // another photo or another size of the window
    measure(); if (key() === size) { again(); return; }
    var s = shot();
    if (!spec) { if (E && s !== asked) begin(); }                          // the engine is still on its way
    else if (E && able(s) && s === spec.host) { spec = describe(s); E.to(spec); size = key(); E.here(); follow(); } else if (E && s !== spec.host) { E.still(); size = ""; begin(); }
    again();
  }
  window.addEventListener("themechange", function () {
    var old = E && spec && window.scrollY < fig.top && !isOpen ? spec : null; if (E && able(shot())) hero.classList.remove("him", "him-late");
    size = ""; if (able(shot())) begin(old || undefined); else stands(); measure(); again();
  });
  window.addEventListener("resize", YK.debounce(changed, 150));
  YK.onMotion(function (on) {
    if (document.hidden) return;
    if (!on) { stands(); if (E) E.still(); clearTimeout(tour); } else if (E && spec) { E.here(); follow(); lead(); } else if (able(shot()) && !off) begin();
  });
  /* ---------- the opening ----------
     The page is dressed for it before its first picture (inline script in home_hero.html). The photo waits for its file, at most 0.9 s; at the end the class goes and nothing of the opening is left */
  var intro = root.classList.contains("intro"), pace = root.classList.contains("intro-again") ? .5 : 1;
  function open() {
    if (!intro) return; var s = shot(), went = false;
    function go() { if (went) return; went = true; hero.classList.add("go"); setTimeout(function () { root.classList.remove("intro", "intro-again"); if (isOpen) again(); }, 1300 * pace); }
    if (s) loaded(s.querySelector(".base")).then(go, go); setTimeout(go, 900);
  }
  requestAnimationFrame(function () { setTimeout(function () {
    open(); seat(); measure(); var s = shot(); if (able(s)) images(s).catch(function () {});
    requestAnimationFrame(function () { setTimeout(begin, intro ? 420 * pace : 0); });      // the text is painted and on its way first: waking the graphics card takes 0.4 s on Windows
    if (YK.params.has("agents")) (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () { set(true); });
  }, 0); });
})();
