/* pages.js - the three pages of the foot, after core.js and list.js (YK.scene): the gallery of /projects/, the stream and the scenes of /how-i-work/, the line, the certificates and the tools of /experience/ (their signs: signs.js).
   Everything stands finished in the HTML. What runs here runs only in the window and only while something may move (YK.motionOn) */
(function () {
  "use strict";
  var EASE = "cubic-bezier(.23,1,.32,1)", root = document.querySelector(".sp"); if (!root) return;
  function all(sel, el) { return [].slice.call((el || root).querySelectorAll(sel)); }
  function one(sel, el) { return (el || root).querySelector(sel); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  var mouse = window.matchMedia("(hover: hover) and (pointer: fine)");

  /* one listener for everything that follows the scroll: fn(height of the window) runs once per picture, and once more when the movement is switched */
  var follow = [], due = 0;
  function run() { due = 0; follow.forEach(function (fn) { fn(window.innerHeight); }); }
  function ask() { if (!due) due = requestAnimationFrame(run); }
  function onScroll(fn) { if (!follow.length) { window.addEventListener("scroll", ask, { passive: true }); window.addEventListener("resize", ask); YK.onMotion(ask); } follow.push(fn); ask(); }

  /* ---------- the gallery: every card is one picture that can play the drawing of its project (YK.scene) ---------- */
  var cards = all(".pp-card").map(function (li, i) { return { i: i, li: li, a: one("a", li), frame: one(".pp-frame", li), box: one(".pp-in", li), big: !!li.closest(".pp-big"), k: 1, x: 0, y: 0, tx: 0, ty: 0, on: 0, want: 0, raf: 0 }; });
  var large = cards.filter(function (c) { return c.big; });

  /* who plays: one at a time. The card under the pointer or with the focus goes first; else the large ones in the window take turns, and where nothing can point, a small one plays once when it comes to the middle */
  var next = 0;                                               // not before this moment
  if (cards.length && !(navigator.connection && navigator.connection.saveData)) (function () {
    var now = null, at = null, last = -1, since = 0, id = 0, soon = large[1];      // soon: the short film plays first, beside nick! it would wait a quarter of a minute for its turn
    function load(c) {                                        // the drawing lies in the page of the project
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
      if (small.length) { if (!small[0].tpl) return null; small[0].once = true; return small[0]; }      // the left one is waited for
      if (soon && last < 0 && part(soon) >= .6 && (soon.tpl || soon.asked)) return soon.tpl ? soon : null;
      var list = turns(); return after(list) || list[0];
    }
    function step() {
      clearTimeout(id); var t = performance.now(), sc = now && now.box.sc, c;
      if (!YK.motionOn()) { if (now) YK.sceneEnd(now.box); now = null; return; }
      if (now && (!sc || !sc.runs || (at ? at !== now : part(now) < .3 || t - since > 9200))) {      // 9200: the page that glides on and on has come to its end once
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

  /* the large ones: the frame opens with the scroll, the picture in it settles against that and leans to the pointer */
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

  /* the filters are for all cards: the ones that stay glide to their new places, the others come up. The choice is kept with this entry of the history, so a step back finds the page as it was left */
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
      (function open() { ask(); if (performance.now() < end) requestAnimationFrame(open); })();                // the frames open on the way to their new places
      live.textContent = live.dataset.shown + " " + cards.filter(function (c) { return !c.li.hidden; }).length;
      history.replaceState(Object.assign({}, history.state, { filter: id }), "");
    }
    buttons.forEach(function (b) { b.addEventListener("click", function () { choose(b); }); });
    var kept = history.state && history.state.filter, b = kept && kept !== "all" && buttons.filter(function (x) { return x.dataset.filter === kept; })[0]; if (b) choose(b, true);

    /* what lies further down comes up a little when it is reached; nothing is hidden before, so nothing can stay hidden */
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

  /* a picture that is pressed grows into the page of its project (core.js) and comes back to its card: the photograph goes, not a moment of the drawing and not the words on it */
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

  /* ---------- the stream: loose dots come in on the left, behind each rule they stand in better order, behind the last one they leave in rows ---------- */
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
        var light = .2 + d.r * .4; light += (.92 - light) * o; if (d.out) light *= 1 - b;                     // what does not pass the second rule does not go on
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

  /* ---------- the first two scenes: each one is played once when it is seen, and again with its button ---------- */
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
    function (add, s) {                                       // the door gives out one task after the other; the model is asleep until the sentence comes
      var low = window.innerWidth <= 600, tasks = all(".hw-lane:not(.is-model) .hw-task", s), say = one(".is-say", s), model = one(".is-model .hw-who", s), order = low ? [tasks[0], tasks[1], say, tasks[2]] : [tasks[2], tasks[1], say, tasks[0]], t = 200;
      all("svg, b", model).forEach(function (x) { add(x, [{ opacity: .35 }, { opacity: .35, offset: .92 }, { opacity: 1 }], 0, 2900, "linear"); });      // the sentence beside them stays readable
      add(one(".is-asleep", model), [{ opacity: 1 }, { opacity: 1, offset: .92 }, { opacity: 0 }], 0, 2900, "linear"); add(one(".is-awake", model), [{ opacity: 0 }, { opacity: 0, offset: .96 }, { opacity: 1 }], 0, 3000, "linear");
      order.forEach(function (el) {
        /* each comes along its own row, out of the line of the door, on a phone from the right: the far places are filled first, so nothing on its way crosses a word or another task (29.12.2026) */
        var r = el.getBoundingClientRect(), x = low ? window.innerWidth - 16 - r.right : el.closest(".hw-lane").getBoundingClientRect().left + 2 - r.left;
        add(el, [{ opacity: 0 }, { opacity: 1 }], t, 220, "linear");
        add(el, [{ transform: "translateX(" + x + "px) scale(.8)" }, { transform: "translateX(" + x + "px)", offset: .3 }, { transform: "none" }], t, 1000, "cubic-bezier(.5,0,.1,1)");
        add(el.querySelector("i"), [{ transform: "scaleX(0)" }, { transform: "none" }], t + 900, 700);
        if (el === say) add(one("svg", model), [{ transform: "none" }, { transform: "scale(1.5) rotate(45deg)", offset: .4 }, { transform: "rotate(90deg)" }], t + 900, 900);
        t += 900;
      });
    },
    function (add, s) {                                       // check after check, the red one ends the run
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

  /* ---------- "Break it": one value leaves the contract; seen for the first time, the story tells itself once ---------- */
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

  /* ---------- the visitor's turn ---------- */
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

  /* ---------- the third rule: an agent writes, the visitor reviews, then it ships. The page holds the finished review; with motion it starts empty ---------- */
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
      ids.push(setTimeout(function () {                    // the agent corrects it: the line under it goes first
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

  /* ---------- the line of the roles: it is as long as the reader has come ---------- */
  var line = one(".yr-line");
  if (line) (function () {
    var fill = document.createElement("i"), items = all(":scope > li", line); fill.setAttribute("aria-hidden", "true"); line.appendChild(fill); line.classList.add("is-live");
    onScroll(function (h) {
      var on = YK.motionOn() || document.hidden, r = line.getBoundingClientRect(), tops = items.map(function (li) { return li.getBoundingClientRect().top; }), y = h * .66;
      fill.style.transform = on ? "scaleY(" + clamp((y - r.top - 14) / Math.max(1, r.height - 14), 0, 1).toFixed(4) + ")" : "none";
      items.forEach(function (li, i) { li.classList.toggle("is-past", !on || tops[i] + 14 <= y); });
    });
  })();
  var axis = one(".yr-axis"); if (axis) YK.inView(axis, function () { axis.classList.add("yr-seen"); }, function () { axis.classList.remove("yr-seen"); }, { threshold: .1 });      // the points of today breathe only in the window
  /* the thin line over the months: the bars that ran in the month under the pointer are lit, their work shows below */
  if (axis) (function () {
    var needle = one(".yr-needle", axis), tag = one("b", needle), rows = all(".yr-row", axis), then = one(".yr-then"), month = one("b", then), items = all("li", then);
    function num(s) { return +s.slice(0, 4) * 12 + +s.slice(5, 7) - 1; }
    function text(m) { return ("0" + (m % 12 + 1)).slice(-2) + "/" + Math.floor(m / 12); }
    var from = rows.map(function (r) { return num(r.dataset.from); }), a = Math.min.apply(null, from), late = from.indexOf(Math.max.apply(null, from));
    var b = Math.round(a + (from[late] - a) * 100 / +rows[late].dataset.x), at = b - 1, slots = [];      // the end of the line, as build.py drew it
    rows.forEach(function (r, i) {      // two jobs of the same time get two places, two that never ran together share one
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
    function place(f, gliding) {      // the run moves it by transform, so that nothing counts as jumping
      needle.style.left = gliding ? "100%" : f * 100 + "%"; needle.style.transform = gliding ? "translateX(" + ((f - 1) * axis.clientWidth).toFixed(1) + "px)" : "";
      needle.classList.toggle("is-start", f < .06); needle.classList.toggle("is-end", f > .94);
    }
    function pick(f, gliding) {
      place(f, gliding); axis.classList.add("is-picking");
      show(a + Math.min(b - a - 1, Math.floor(f * (b - a))));
    }
    var home = 1, wait = 0, frame = 0, ran = false;
    function rest() { place(home); axis.classList.remove("is-picking"); show(b - 1); }
    /* once, when the chart comes into sight: one slow run from the first month to now; the first touch ends it */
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

  /* the certificates lie on one pile (css, .is-pile) until they are seen. Then they are dealt to their places one after the other, each sign gathers when its plate has landed, and at the end one band of light runs over all five */
  var certs = one(".yr-certs ul");
  if (certs) (function () {
    var li = all("li", certs), runs = [], fns = [], seen = false, state = "";       // state: "" they stand, "pile", "deal"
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
  /* the words of the languages fill up to their level */
  all(".yr-word").forEach(function (w) {
    var span = one("span", w), i = one("i", w);
    YK.arrived(w, function (moves) {
      if (!moves) return; var way = { duration: 1100, delay: 120, easing: "cubic-bezier(.5,0,.1,1)", fill: "backwards" };
      span.animate([{ transform: "translateX(-100%)" }, {}], way); i.animate([{ transform: "translateX(100%)" }, {}], way);
    });
  });
  /* tools: the projects built with the chosen one */
  var uses = one(".yr-uses");
  if (uses) (function () {
    var buttons = all(".yr-tools dl button"), list = one("ul", uses), items = all("li", uses), name = one("b", uses), rest = one(".yr-all", uses), FIRST = 6, chosen = null;      // six pictures one can read; the others after a press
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
