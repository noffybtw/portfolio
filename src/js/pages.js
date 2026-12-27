/* pages.js - the three pages of the foot, after core.js and list.js (YK.scene): the wall, the five pictures and the index of /projects/, the stream and the scenes of /how-i-work/, the line, the pile and the tools of /experience/.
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

  /* ---------- the wall: the picture under the pointer comes up, its neighbours come a little ---------- */
  var wall = one(".pp-wall");
  if (wall) (function () {
    var tiles = all(".pp-tiles a", wall).map(function (el) { return { el: el, k: 0, to: 0 }; }), say = one(".pp-say"), raf = 0, at = null;
    function step() {
      raf = 0; var moves = false;
      tiles.forEach(function (t) {
        t.k += (t.to - t.k) * .18; if (Math.abs(t.to - t.k) < .004) t.k = t.to; else moves = true;
        t.el.style.transform = t.k ? "translateY(" + (-14 * t.k).toFixed(2) + "px) scale(" + (1 + .34 * t.k).toFixed(4) + ")" : "";
        t.el.classList.toggle("is-near", t.k > .04);
      });
      if (moves) raf = requestAnimationFrame(step);
    }
    function aim(x, y) {
      var on = YK.motionOn(), hit = null;
      tiles.forEach(function (t) {
        if (x === null || !t.el.offsetWidth) { t.to = 0; return; }
        var w = t.el.offsetWidth, dx = (x - t.el.offsetLeft - w / 2) / w, dy = (y - t.el.offsetTop - t.el.offsetHeight / 2) / w, d = Math.sqrt(dx * dx + dy * dy * 1.6);
        t.to = on ? Math.pow(Math.max(0, 1 - d / 1.7), 2) : 0;
      });
      if (x !== null) tiles.forEach(function (t) { if (Math.abs(x - t.el.offsetLeft - t.el.offsetWidth / 2) <= t.el.offsetWidth / 2 && Math.abs(y - t.el.offsetTop - t.el.offsetHeight / 2) <= t.el.offsetHeight / 2) hit = t.el; });
      if (hit !== at) { if (at) at.classList.remove("is-at"); at = hit; if (at) { at.classList.add("is-at"); say.textContent = at.dataset.name; } say.classList.toggle("on", !!at); }
      if (!raf) raf = requestAnimationFrame(step);
    }
    wall.addEventListener("pointermove", function (e) { if (e.pointerType === "touch") return; var r = wall.getBoundingClientRect(); aim(e.clientX - r.left, e.clientY - r.top); });
    wall.addEventListener("pointerleave", function () { aim(null); });
    YK.onMotion(function (on) { if (!on) aim(null); });
  })();

  /* ---------- the five: the frame opens with the scroll, the picture in it settles against that and leans to the pointer; the drawing of the project plays when it is pointed at, on a touch screen when it stands in the middle ---------- */
  var pages = {};
  function drawing(url) {                                     // from the page of the project, fetched once
    return pages[url] = pages[url] || fetch(url).then(function (r) { if (!r.ok) throw r.status; return r.text(); }).then(function (html) { return new DOMParser().parseFromString(html, "text/html").querySelector("template[data-scene]"); }).catch(function () { delete pages[url]; });
  }
  var five = all(".pp-pic").map(function (a) { return { a: a, frame: one(".pp-frame", a), box: one(".pp-in", a), k: 1, x: 0, y: 0, tx: 0, ty: 0, raf: 0 }; });
  function lay(f) {
    f.frame.style.transform = f.k < 1 ? "scale(" + (.9 + .1 * f.k).toFixed(4) + ")" : "";
    f.box.style.transform = f.k < 1 || f.x || f.y ? "translate(" + f.x.toFixed(2) + "px," + f.y.toFixed(2) + "px) scale(" + (1 + .1 * (1 - f.k) + .03 * f.on).toFixed(4) + ")" : "";
  }
  five.forEach(function (f) {
    f.on = 0; var want = 0;
    function lean() {
      f.raf = 0; f.x += (f.tx - f.x) * .12; f.y += (f.ty - f.y) * .12; f.on += (want - f.on) * .12;
      var done = Math.abs(f.tx - f.x) + Math.abs(f.ty - f.y) < .05 && Math.abs(want - f.on) < .01; if (done) { f.x = f.tx; f.y = f.ty; f.on = want; }
      lay(f); if (!done) f.raf = requestAnimationFrame(lean);
    }
    function to(x, y, on) { f.tx = x; f.ty = y; want = on; if (!f.raf) f.raf = requestAnimationFrame(lean); }
    function play() { if (YK.motionOn()) drawing(f.a.href).then(function (tpl) { if (tpl && f.here) YK.scene(f.box, tpl); }); }
    f.a.addEventListener("pointerenter", function (e) { if (e.pointerType === "touch") return; f.here = true; play(); });
    f.a.addEventListener("pointermove", function (e) { if (e.pointerType === "touch" || !YK.motionOn()) return; var r = f.a.getBoundingClientRect(); to((.5 - (e.clientX - r.left) / r.width) * 16, (.5 - (e.clientY - r.top) / r.height) * 12, 1); });
    f.a.addEventListener("pointerleave", function (e) { if (e.pointerType === "touch") return; f.here = false; to(0, 0, 0); });
    YK.inView(f.a, function () { if (!mouse.matches) { f.here = true; play(); } }, function () { f.here = false; YK.sceneEnd(f.box); }, { threshold: .75 });
  });
  if (five.length) onScroll(function (h) {
    var on = YK.motionOn();
    five.map(function (f) { return f.a.getBoundingClientRect().top; }).forEach(function (top, i) { var f = five[i], k = on ? clamp((h - top) / (h * .62), 0, 1) : 1; k = 1 - (1 - k) * (1 - k); if (k !== f.k) { f.k = k; lay(f); } });
  });

  /* ---------- the index: filters, and the picture that comes along beside the pointer ---------- */
  var index = one(".pp-all");
  if (index) (function () {
    var rows = all(".pp-rows li"), buttons = all(".pp-filters button"), live = one("[data-shown]"), wide = window.matchMedia("(min-width: 1001px) and (hover: hover) and (pointer: fine)");
    function move(li, frames, way) { if (YK.motionOn() && li.animate) li.animate(frames, way); }
    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.dataset.filter, was = rows.map(function (li) { return li.hidden ? null : li.getBoundingClientRect().top; }), n = 0;
        buttons.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        rows.forEach(function (li) { li.hidden = id !== "all" && li.dataset.group !== id; });
        rows.map(function (li) { return li.hidden ? null : li.getBoundingClientRect().top; }).forEach(function (top, i) {
          if (top === null || top > window.innerHeight * 1.2) return;
          if (was[i] === null) move(rows[i], [{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "none" }], { duration: 480, delay: Math.min(n++, 8) * 35, easing: EASE, fill: "backwards" });
          else if (was[i] !== top) move(rows[i], [{ transform: "translateY(" + clamp(was[i] - top, -600, 600) + "px)" }, { transform: "none" }], { duration: 560, easing: EASE });
        });
        live.textContent = live.dataset.shown + " " + rows.filter(function (li) { return !li.hidden; }).length;
      });
    });
    /* rows come in one after the other; nothing is hidden before, so nothing can stay hidden */
    var turn = 0, last = 0, io = "IntersectionObserver" in window && new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; io.unobserve(e.target); if (e.boundingClientRect.top < window.innerHeight * .6) return;
        var t = performance.now(); turn = t - last > 90 ? 0 : turn + 1; last = t;
        move(e.target, [{ opacity: 0, transform: "translateY(26px)" }, { opacity: 1, transform: "none" }], { duration: 560, delay: Math.min(turn, 6) * 50, easing: EASE, fill: "backwards" });
      });
    });
    if (io) rows.forEach(function (li) { io.observe(li); });

    var box = document.createElement("div"), clip = box.appendChild(document.createElement("div")), now = null, raf = 0, x = 0, y = 0, tx = 0, ty = 0, set = false;
    box.className = "pp-float"; box.setAttribute("aria-hidden", "true"); index.appendChild(box);
    function glide() {
      raf = 0; var k = YK.motionOn() ? .16 : 1; x += (tx - x) * k; y += (ty - y) * k;
      if (Math.abs(tx - x) + Math.abs(ty - y) < .2) { x = tx; y = ty; } else raf = requestAnimationFrame(glide);
      box.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
    }
    function to(px, li) {                                     // under the line of the pointer (over it near the lower edge), so the words of that line stay free; always whole inside the window
      var r = index.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight;
      tx = clamp(px + 36, 24, window.innerWidth - w - 24) - r.left; if (px + 36 + w + 24 > window.innerWidth) tx = px - 36 - w - r.left;
      var l = li.getBoundingClientRect(); ty = (l.bottom + 14 + h + 16 > window.innerHeight ? l.top - 14 - h : l.bottom + 14) - r.top;
      if (!set) { set = true; x = tx; y = ty; } if (!raf) raf = requestAnimationFrame(glide);
    }
    function show(li) {
      if (li === now) return; var old = now, img = new Image(), up = old && rows.indexOf(li) < rows.indexOf(old) ? -1 : 1; now = li;
      img.alt = ""; img.src = li.dataset.pic; clip.appendChild(img);
      function done() { while (clip.children.length > 1 && clip.lastChild !== clip.firstChild && now === li) clip.removeChild(clip.firstChild); }
      if (!old || !box.classList.contains("on") || !YK.motionOn() || !img.animate) img.decode().then(done, done);
      else img.decode().then(function () { img.animate([{ transform: "translateY(" + up * 100 + "%)" }, { transform: "none" }], { duration: 480, easing: EASE }).onfinish = done; }, done);
      box.classList.add("on");
    }
    function hide() { box.classList.remove("on"); set = false; now = null; setTimeout(function () { if (!now) clip.textContent = ""; }, 260); }
    var list = one(".pp-rows");
    list.addEventListener("pointermove", function (e) { if (e.pointerType !== "mouse" || !wide.matches) return; var li = e.target.closest("li"); if (!li) return; to(e.clientX, li); show(li); });
    list.addEventListener("pointerleave", hide);
    list.addEventListener("focusin", function (e) { if (!wide.matches || !e.target.matches(":focus-visible")) return; var li = e.target.closest("li"), r = li.getBoundingClientRect(); to(r.left + r.width * .55, li); show(li); });
    list.addEventListener("focusout", hide);
    window.addEventListener("scroll", function () { if (now && !list.contains(document.activeElement)) hide(); }, { passive: true });
  })();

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

  /* ---------- the three scenes: each one is played once when it is seen, and again with its button ---------- */
  function player(scene, tell) {
    var runs = [], shown = false, seen = false, ready = false;
    function add(el, frames, start, long, easing) { if (el) runs.push(el.animate(frames, { delay: start, duration: long, easing: easing || EASE, fill: "backwards" })); }
    function stand() { runs.forEach(function (a) { a.cancel(); }); runs = []; scene.classList.remove("hw-wait"); }
    function play() { stand(); if (YK.motionOn() && scene.animate) tell(add); }
    all(".hw-task, .hw-check, .hw-end, .hw-step", scene).forEach(function (el) { el.setAttribute("data-m", ""); });
    if (YK.motionOn() && scene.animate && "IntersectionObserver" in window && scene.getBoundingClientRect().top > window.innerHeight * .8) scene.classList.add("hw-wait");
    YK.inView(scene, function () { seen = true; if (!shown) { shown = true; play(); } else runs.forEach(function (a) { if (a.playState === "paused") a.play(); }); }, function () { seen = false; runs.forEach(function (a) { if (a.playState === "running") a.pause(); }); }, { threshold: scene.offsetHeight > window.innerHeight * .8 ? .2 : .45 });
    YK.onMotion(function (on) { if (!on && !document.hidden) stand(); });
    one(".hw-again", scene).addEventListener("click", play);
  }
  var SHOW = [{ opacity: 0 }, { opacity: 1 }];
  var tellers = [
    function (add, s) {                                       // the door gives out one task after the other; the model is asleep until the sentence comes
      var door = one(".hw-door span", s).getBoundingClientRect(), tasks = all(".hw-lane:not(.is-model) .hw-task", s), say = one(".is-say", s), model = one(".is-model .hw-who", s), order = [tasks[0], tasks[1], say, tasks[2]], t = 200;
      add(model, [{ opacity: .35 }, { opacity: .35, offset: .92 }, { opacity: 1 }], 0, 2900, "linear");
      order.forEach(function (el) {
        var r = el.getBoundingClientRect(), x = Math.min(door.right + 14, window.innerWidth - 16 - r.width) - r.left, y = door.top + door.height / 2 - r.top - r.height / 2;      // beside the word, never on it
        add(el, [{ opacity: 0 }, { opacity: 1 }], t, 220, "linear");
        add(el, [{ transform: "translate(" + x + "px," + y + "px) scale(.8)" }, { transform: "translate(" + x + "px," + y + "px)", offset: .3 }, { transform: "none" }], t, 1000, "cubic-bezier(.5,0,.1,1)");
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
    },
    function (add, s) {                                       // written line by line, read with a light, the marked line comes back corrected, then it goes out
      var steps = all(".hw-step", s), ray = one(".hw-ray", s), marked = one(".is-marked", s), fresh = one(".is-new", s), t = 100;
      add(steps[0], SHOW, 0, 300, "linear");
      all(".hw-l", steps[0]).forEach(function (l, i) { add(l, [{ transform: "scaleX(0)" }, { transform: "none" }], t + i * 170, 520); });
      t = 1500; add(steps[1], SHOW, t, 300, "linear"); add(steps[1], [{ transform: "translateX(-12%)" }, { transform: "none" }], t, 640);
      add(ray, [{ transform: "translateY(-100%)" }, { transform: "translateY(65.5%)" }], t + 400, 1300, "cubic-bezier(.4,0,.3,1)");
      add(marked, [{ backgroundColor: getComputedStyle(one(".hw-l", s)).backgroundColor }, {}], t + 1500, 260, "linear"); add(marked, [{ transform: "none" }, { transform: "translateX(5%)", offset: .4 }, { transform: "none" }], t + 1500, 420);
      t = 3900; add(steps[2], SHOW, t, 300, "linear"); add(steps[2], [{ transform: "translateX(-12%)" }, { transform: "none" }], t, 640);
      add(fresh, [{ transform: "scaleX(0)" }, { transform: "none" }], t + 480, 620); add(one(".hw-mark", steps[2]), [{ transform: "scale(0)" }, { transform: "scale(1.12)", offset: .6 }, { transform: "none" }], t + 1000, 520);
      add(one(".hw-sheet", steps[2]), [{ transform: "none" }, { transform: "translateY(-5%)", offset: .45 }, { transform: "none" }], t + 1500, 900);
    }
  ];
  all(".hw-scene").forEach(function (s, i) { player(s, function (add) { tellers[i](add, s); }); });

  /* ---------- the line of the roles: it is as long as the reader has come ---------- */
  var line = one(".yr-line");
  if (line) (function () {
    var fill = document.createElement("i"), items = all("li", line); fill.setAttribute("aria-hidden", "true"); line.appendChild(fill); line.classList.add("is-live");
    onScroll(function (h) {
      var on = YK.motionOn() || document.hidden, r = line.getBoundingClientRect(), tops = items.map(function (li) { return li.getBoundingClientRect().top; }), y = h * .66;
      fill.style.transform = on ? "scaleY(" + clamp((y - r.top - 14) / Math.max(1, r.height - 14), 0, 1).toFixed(4) + ")" : "none";
      items.forEach(function (li, i) { li.classList.toggle("is-past", !on || tops[i] + 14 <= y); });
    });
  })();
  var axis = one(".yr-axis"); if (axis) YK.inView(axis, function () { axis.classList.add("yr-seen"); }, function () { axis.classList.remove("yr-seen"); }, { threshold: .1 });      // the points of today breathe only in the window

  /* five certificates from one pile */
  var certs = one(".yr-certs ul");
  if (certs) YK.arrived(certs, function (moves) {
    if (!moves) return; var li = all("li", certs), first = li[0].getBoundingClientRect(), flat = li[1].getBoundingClientRect().top - first.top > 8;
    li.forEach(function (el, i) {
      var r = el.getBoundingClientRect();
      el.animate([{ transform: flat ? "translateY(" + (18 + i * 6) + "px)" : "translate(" + (first.left - r.left + i * 5) + "px,0) rotate(" + (i - 2) * 1.6 + "deg)" }, { transform: "none" }], { duration: 760, delay: flat ? i * 50 : 180 + i * 70, easing: EASE, fill: "backwards" });
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: flat ? i * 50 : 0, easing: "linear", fill: "backwards" });
    });
  });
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
    var buttons = all(".yr-tools button"), list = one("ul", uses), items = all("li", uses), name = one("b", uses);
    function choose(b, quiet) {
      var slugs = b.dataset.uses.split(" "), n = 0;
      buttons.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); name.textContent = b.textContent; list.classList.toggle("is-few", slugs.length < 7);
      items.forEach(function (li) {
        li.hidden = slugs.indexOf(li.dataset.slug) < 0; if (li.hidden || quiet || !YK.motionOn() || !li.animate) return;
        li.animate([{ opacity: 0, transform: "translateY(16px) scale(.96)" }, { opacity: 1, transform: "none" }], { duration: 440, delay: Math.min(n++, 10) * 28, easing: EASE, fill: "backwards" });
      });
    }
    buttons.forEach(function (b) { b.addEventListener("click", function () { choose(b); }); });
    choose(buttons[0], true);
  })();
})();
