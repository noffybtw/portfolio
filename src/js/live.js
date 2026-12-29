/* live.js - the grains, the chat of nick! and the agents, the message that fills the contract, the exam at the gate, the strip of the video.
   A scene plays each time it comes into sight, once the light of the route has switched it on. Everything stands complete in the page;
   what is hidden for the play comes back when it ends, leaves the screen or motion is off. */
(function () {
  "use strict";
  var EASE = "cubic-bezier(.23,1,.32,1)";
  function all(sel, el) { return [].slice.call((el || document).querySelectorAll(sel)); }

  /* ---------- the grains of a scene: the light of the route breaks into them at the door, they fly to the outlines of what stands in the scene and go out there.
     The message of nick! travels as a small swarm of the same grains. One canvas for a scene, made when it is needed; without anything in the air it sleeps ---------- */
  YK.grains = function (sce) {
    if (sce.grains) return sce.grains;
    var c = document.createElement("canvas"), cv = null, bits = [], rnd = YK.rnd(7 + sce.offsetHeight), PAD = 60; c.className = "fx"; c.setAttribute("aria-hidden", "true"); c.style.visibility = "hidden"; sce.appendChild(c);      // an empty layer over the scene costs memory and lies on the words: it is there only while something flies
    function draw(now) {
      if (!cv) return; var x = cv.ctx, live = []; x.clearRect(0, 0, cv.w, cv.h);
      bits.forEach(function (b) {
        var t = now - b.t0; if (t > b.ms + b.hold) return; live.push(b); if (t < 0) return;
        var k = Math.min(1, t / b.ms), e = b.soft ? k * k * (3 - 2 * k) : 1 - Math.pow(1 - k, 3), u = Math.sin(e * Math.PI) * b.curl, dx = b.bx - b.ax, dy = b.by - b.ay;
        x.globalAlpha = b.a * Math.min(1, t / 80) * (t > b.ms ? 1 - (t - b.ms) / b.hold : 1);
        x.fillRect(b.ax + dx * e - dy * u + PAD, b.ay + dy * e + dx * u + PAD, b.s, b.s);
      });
      bits = live; if (!bits.length) me.none();
    }
    var loop = new YK.Loop(c, draw, function () { return bits.length ? 30 : 0; });
    function wake() { c.style.visibility = ""; if (!cv || Math.abs(cv.w - c.offsetWidth) > 1 || Math.abs(cv.h - c.offsetHeight) > 1) { cv = YK.canvas(c, 1.5); cv.ctx.fillStyle = "#fff"; } loop.kick(); }
    function edge(r) {                                        // a point on the outline of a thing
      var p = rnd() * 2 * (r.w + r.h), q = p < r.w ? [r.x + p, r.y] : p < 2 * r.w ? [r.x + p - r.w, r.y + r.h] : p < 2 * r.w + r.h ? [r.x, r.y + p - 2 * r.w] : [r.x + r.w, r.y + p - 2 * r.w - r.h], x = Math.max(r.x + r.r, Math.min(r.x + r.w - r.r, q[0])), y = Math.max(r.y + r.r, Math.min(r.y + r.h - r.r, q[1])), d = Math.sqrt((q[0] - x) * (q[0] - x) + (q[1] - y) * (q[1] - y));
      return d > r.r ? [x + (q[0] - x) * r.r / d, y + (q[1] - y) * r.r / d] : q;      // round the corner
    }
    var me = sce.grains = {
      at: function (el) { var b = sce.getBoundingClientRect(), k = b.width / sce.offsetWidth || 1, r = (el.getClientRects()[0] || el.getBoundingClientRect()); return { x: (r.left - b.left) / k, y: (r.top - b.top) / k, w: r.width / k, h: r.height / k }; },
      burst: function (fx, fy) {
        var wide = sce.offsetWidth, now = performance.now(), to = all(".tg, .tm, .asks button, .subs, .shelf i, .dl-doc, .dl-msg, .dl-back, .xm-d i, .xm-g, .mo-say svg, .mo-pics span, .mo-film", sce).map(function (e) { var b = me.at(e), c = getComputedStyle(e).borderTopLeftRadius; b.r = Math.min(b.w / 2, b.h / 2, c.indexOf("%") > 0 ? 999 : parseFloat(c) || 0); return b; }).filter(function (r) { return r.w && r.x < wide && r.x + r.w > 0; });
        if (sce.classList.contains("film")) to.push({ x: 0, y: 0, w: wide, h: sce.offsetHeight, r: 16 });
        var sum = 0; to.forEach(function (r) { sum += r.p = Math.sqrt(r.w + r.h); }); if (!sum) return;
        for (var i = 0; i < 320; i++) {
          var pick = rnd() * sum, n = 0; while (n < to.length - 1 && (pick -= to[n].p) > 0) n++;
          var q = edge(to[n]), far = Math.sqrt(Math.pow(q[0] - fx, 2) + Math.pow(q[1] - fy, 2)) / wide;
          bits.push({ ax: fx + (rnd() - .5) * 14, ay: fy + (rnd() - .5) * 14, bx: q[0], by: q[1], t0: now + rnd() * 160, ms: 380 + Math.min(1, far) * 420 + rnd() * 160, hold: 260 + rnd() * 420, curl: (rnd() - .5) * .5, s: rnd() < .3 ? 3 : 2, a: .55 + rnd() * .45 });
        }
        wake();
      },
      fly: function (a, b, ms, curl) {
        var now = performance.now();
        for (var i = 0; i < 46; i++) { var r = i < 8 ? 3 : 7; bits.push({ soft: true, ax: a[0] + (rnd() - .5) * r, ay: a[1] + (rnd() - .5) * r, bx: b[0] + (rnd() - .5) * r, by: b[1] + (rnd() - .5) * r, t0: now + i * 4.5, ms: ms, hold: 90 + rnd() * 160, curl: curl * (1 + (rnd() - .5) * .12), s: i < 8 ? 4 : i < 24 ? 3 : 2, a: 1 - i / 60 }); }
        wake();
      },
      none: function () { bits = []; if (cv) cv.ctx.clearRect(0, 0, cv.w, cv.h); c.style.visibility = "hidden"; },
      count: function () { return bits.length; }
    };
    YK.onMotion(function (yes) { if (!yes) me.none(); });
    return me;
  };
  function lit(el, fn) { var r = el.closest(".route"); if (!r || !document.querySelector(".rt") || el.classList.contains("lit")) fn(); else el.addEventListener("lit", fn, { once: true }); }
  function told(line, i) { if (!line) return; line.classList.toggle("goes", i >= 0); all("span", line).forEach(function (s, k) { s.classList.toggle("now", k === i); }); }      // the step that is happening now is bright

  /* ---------- nick!: one chat, three days. A button plays its day: the days before it stand above, the later ones have not come yet ---------- */
  (function () {
    var tg = document.querySelector(".tg"); if (!tg) return;
    var log = tg.querySelector(".tg-log"), list = log.firstElementChild, first = list.firstElementChild, dots = tg.querySelector(".tg-dots"), run = tg.querySelector(".tg-run"), dur = tg.querySelector(".tg-dur");
    var sce = tg.closest(".sce"), steps = tg.closest(".p").querySelector(".steps"), signs = all(".tm", sce), asks = all(".asks button"), timers = [], playing = false, started = false, day = 0, roll = null, moves = [];
    /* moments of the parts of each day in ms, then: dots, end. The voice note lasts its 4 seconds and is written down as it is spoken */
    var AT = [[0, 4850, 5010, 5170, 5330, 5490, 5650, 5810, 5970, 6350, 6750], [0, 0, 2000], [0, 0, 1900, 2350]], DOTS = [4300, 850, 850], SET = [7000, 2500, 2850], END = [7000, 3100, 3300];      // the last words are there and the chat settles; the steps beside it stay a little longer
    var AGENT = [4, 7, 0], LEAVES = [3500, 300, 300];         // who takes the message of the day, and when it leaves the phone
    var days = [[], [], []], n = 0;
    all(".tg-day, [data-p]", list).forEach(function (el) { if (el !== first) { if (el.classList.contains("tg-day")) n++; days[n].push([AT[n][days[n].length], el]); } });
    all("[data-w]", list).forEach(function (w, i) { days[0].push([500 + i * 270, w]); });

    function hold(d, from) { days[d].forEach(function (p) { p[1].classList.toggle(p[1].hasAttribute("data-w") ? "mute" : "soon", p[0] >= from); }); }
    function mark(i) { asks.forEach(function (b) { b.setAttribute("aria-pressed", +b.dataset.day === i ? "true" : "false"); }); }
    function down() { log.scrollTop = log.scrollHeight; }
    function fit() {                                          // the header never cuts a line in half, neither at rest nor while the bot is typing: the chat then ends a few pixels higher
      list.style.paddingBottom = ""; down();
      if (log.scrollTop < 1) return;
      var top = log.getBoundingClientRect().top, r = document.createRange(), lines = [], best = 0, least = 99;
      all("li", list).forEach(function (li) { r.selectNodeContents(li); [].forEach.call(r.getClientRects(), function (l) { if (l.height < 30 && l.bottom > top && l.top < top + 22) lines.push([l.top - top, l.bottom - top]); }); });
      for (var k = 0; k <= 21 && least; k += .5) {
        var cut = 0; lines.forEach(function (l) { if (l[0] - k < -.5 && l[1] - k > .5) cut = Math.max(cut, l[1] - k); });
        if (cut < least) { least = cut; best = k; }
      }
      if (best) { list.style.paddingBottom = parseFloat(getComputedStyle(list).paddingBottom) + best + "px"; down(); }
    }
    function rest() { moves.forEach(function (a) { a.cancel(); }); moves = []; fit(); }
    function sign(i) { signs.forEach(function (s) { s.classList.toggle("on", s.dataset.agent === String(i)); }); }
    function swarm(from, to, ms, curl) { var g = YK.grains(sce), a = g.at(from), b = g.at(to), right = a.x < b.x; g.fly(right ? [a.x + a.w - 6, a.y + a.h / 2] : [a.x + a.w / 2, a.y + a.h / 2], right ? [b.x + b.w / 2, b.y + b.h / 2] : [b.x + b.w - 8, b.y + b.h / 2], ms, curl); }
    function clear() { timers.forEach(clearTimeout); timers = []; playing = false; tg.classList.remove("talks"); dots.hidden = true; dur.textContent = "0:04"; if (roll) roll.cancel(); roll = null; }
    var slide = null;
    function grow(fn, el) {                                   // the new part pushes the older ones up, as in Telegram. A push still on its way ends here and the new one goes on from the place it had reached
      var y = first.getBoundingClientRect().top; fn(); if (slide) slide.cancel(); fit();
      var by = y - first.getBoundingClientRect().top;
      if (!list.animate) return;
      if (Math.abs(by) > 1) moves.push(slide = list.animate([{ transform: "translateY(" + by + "px)" }, { transform: "none" }], { duration: 260, easing: EASE }));
      moves.push(el.animate(el.tagName === "LI" ? [{ opacity: 0, transform: "scale(.92)" }, { opacity: 1, transform: "none" }] : [{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: EASE }));
    }
    function stand(i) {                                       // the chat as it is at the end of that day
      clear(); day = i; mark(i); sign(AGENT[i]); told(steps, -1);
      days.forEach(function (d, k) { hold(k, k > i ? 0 : Infinity); d.forEach(function (p) { p[1].style.width = ""; }); });
      rest();
    }
    function play(i) {
      stand(i); playing = true; sign(-1); told(steps, 0);
      days[i].forEach(function (p) { if (p[1].querySelector("[data-p]")) p[1].style.width = Math.ceil(p[1].getBoundingClientRect().width) + "px"; });      // the bubble keeps its width while the lines come
      hold(i, 0); rest();                                    // as it stood while it waited: the days before, no line cut in half
      function at(ms, fn) { timers.push(setTimeout(fn, ms + 120)); }
      days[i].forEach(function (p) {
        at(p[0], function () { if (p[1].hasAttribute("data-w")) p[1].classList.remove("mute"); else grow(function () { p[1].classList.remove("soon"); if (p[0]) dots.hidden = true; }, p[1]); });
      });
      if (!i) {
        at(300, function () { tg.classList.add("talks"); if (run.animate) roll = run.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)" }], { duration: 4000 }); });
        [0, 1, 2, 3].forEach(function (s) { at(300 + s * 1000, function () { dur.textContent = "0:0" + s; }); });
      }
      var asked = days[i].map(function (p) { return p[1]; }).filter(function (e) { return e.classList.contains("tg-me"); })[0] || list.querySelector(".tg-me"), who = signs.filter(function (s) { return s.dataset.agent === String(AGENT[i]); })[0];
      at(LEAVES[i], function () { swarm(asked, who, 560, -.16); });
      at(LEAVES[i] + 620, function () { sign(AGENT[i]); told(steps, 1); });
      at(LEAVES[i] + 1120, function () { swarm(who, asked, 520, -.16); });
      at(LEAVES[i] + 1700, function () { told(steps, 2); });
      at(DOTS[i], function () { tg.classList.remove("talks"); dur.textContent = "0:04"; grow(function () { dots.hidden = false; }, dots); });
      if (SET[i] < END[i]) at(SET[i], rest);
      at(END[i], function () { stand(i); });
    }
    function ask(i) { started = true; if (YK.motionOn()) play(i); else stand(i); }
    asks.forEach(function (b) { b.addEventListener("click", function () { ask(+b.dataset.day); }); });
    tg.querySelector(".tg-play").addEventListener("click", function () { ask(0); });
    ["wheel", "touchmove"].forEach(function (e) { log.addEventListener(e, function () { if (playing && document.activeElement === log) stand(day); }, { passive: true }); });      // the visitor reads back in the chat he has pressed: nothing pulls it down again

    stand(1); if (YK.motionOn()) { hold(1, 0); rest(); sign(-1); }                 // it starts with the short one: a wish and that it is done
    window.addEventListener("resize", YK.debounce(function () { if (!playing) rest(); }, 120));
    if (document.fonts) document.fonts.ready.then(function () { if (!playing) rest(); });
    var seen = false;
    function start() { if (seen && !started && YK.motionOn()) ask(1); }
    YK.inView(tg, function () { seen = true; lit(sce, function () { setTimeout(start, 500); }); }, function () { seen = false; if (playing) stand(day); log.blur(); }, { threshold: Math.min(.72, .8 * window.innerHeight / tg.offsetHeight) });      // the message has to be on the screen when it leaves
    YK.onMotion(function (yes) { if (yes || document.hidden && !playing) return; started = true; stand(day); });
  })();

  /* ---------- a scene plays when it comes into sight and has its light; the end of the play is the scene at rest, as it stands in the page ---------- */
  function scene(el, plan) {
    if (!el) return;
    var timers = [], on = false, seen = false, set = false;
    function stop() { timers.forEach(clearTimeout); timers = []; }
    function at(ms, fn) { timers.push(setTimeout(fn, ms)); }
    function rest() { stop(); if (on || set) plan.rest(); on = set = false; }
    function play() {
      if (on || !seen || !YK.motionOn()) return;
      on = true; plan.first();
      plan.cues.forEach(function (c) { at(c[0], c[1]); });
      if (plan.end) at(plan.end, rest);      // without it the last cue sees to the end itself
    }
    if (YK.motionOn() && el.closest(".route")) { set = true; plan.first(); }      // the first picture waits in the dark; the two numbers under its name stand there from the start
    YK.inView(el, function () { seen = true; lit(el, function () { setTimeout(play, 350); }); }, function () { seen = false; if (on || el.classList.contains("lit")) rest(); }, { threshold: Math.min(.5, .45 * window.innerHeight / el.offsetHeight) });
    YK.onMotion(function (yes) { if (!yes && (on || !document.hidden)) rest(); });
    return { at: at, stop: stop, rest: rest, playing: function () { return on; }, again: function () { rest(); play(); } };
  }

  /* ---------- Documents agent: every value flies from the message over the edge into its row, then a person presses OK: the visitor, or after six seconds the drawn pointer ---------- */
  (function () {
    var el = document.querySelector(".deal"); if (!el) return;
    var says = all(".dl-msg b", el), rows = all(".dl-r b", el), cur = el.querySelector(".cur"), ok = el.querySelector(".dl-ok i"), art = el.closest(".p"), steps = art.querySelector(".steps"), flies = [], cues = [], LAND = 900 + says.length * 420;
    function near(r) { var b = el.getBoundingClientRect(); return [r.left - b.left, r.top - b.top]; }
    says.forEach(function (s, i) {
      cues.push([500 + i * 420, function () {
        s.classList.add("on"); if (!i) told(steps, 1);
        var a = near(s.getClientRects()[0]), b = near(rows[i].getBoundingClientRect()), c = document.createElement("span"), up = Math.min(a[1], b[1]) - 26;
        c.className = "dl-fly"; c.textContent = s.textContent; c.style.fontSize = getComputedStyle(rows[i]).fontSize; el.appendChild(c); flies.push(c);
        function to(x, y, k) { return "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) rotate(" + k + "deg)"; }
        c.animate([{ transform: to(a[0], a[1], 0), opacity: 0 }, { transform: to(a[0], a[1], 0), opacity: 1, offset: .14 }, { transform: to((a[0] + b[0]) / 2, (up + (a[1] + b[1]) / 2) / 2, -3), opacity: 1, offset: .55 }, { transform: to(b[0], b[1], 0), opacity: 1 }], { duration: 820, easing: "cubic-bezier(.4,0,.2,1)" }).onfinish = function () { rows[i].classList.add("in"); s.classList.remove("on"); c.remove(); };
      }]);
    });
    var go = el.querySelector(".dl-btn"), heard = el.querySelector(".dl-told"), waits = false, run;
    function finish() {                                       // from the press on: the mark on the paper, the file back in the chat
      cur.classList.remove("down"); el.classList.remove("press"); el.classList.add("is-done");
      run.at(350, function () { el.classList.add("is-back"); });
    }
    function byItself() {
      var o = near(ok.getBoundingClientRect()); waits = false; el.classList.remove("waits");
      cur.style.transition = "none"; cur.style.transform = "translate(" + (o[0] - 90) + "px," + (o[1] + 60) + "px)"; cur.getBoundingClientRect(); cur.style.transition = "";
      cur.classList.add("on"); cur.style.transform = "translate(" + (o[0] + ok.offsetWidth * .5) + "px," + (o[1] + ok.offsetHeight * .55) + "px)";
      run.at(1050, function () { cur.classList.add("down"); el.classList.add("press"); });
      run.at(1200, finish); run.at(2200, function () { cur.classList.remove("on"); }); run.at(2600, run.rest);
    }
    cues.push([LAND + 100, function () {
      el.classList.add("is-ready", "waits"); told(steps, 2); waits = true; go.hidden = false; run.at(6000, byItself);
    }]);
    go.addEventListener("click", function () {
      if (!run.playing()) { heard.textContent = ""; run.again(); return; }      // it has kept the focus: once more from the start
      if (!waits) return;
      waits = false; run.stop(); el.classList.remove("waits"); el.classList.add("press");
      run.at(160, function () { el.classList.add("is-sent"); finish(); heard.textContent = heard.getAttribute("data-said"); });
      run.at(3200, run.rest);
    });
    go.addEventListener("blur", function () { if (!run.playing()) go.hidden = true; });
    run = scene(el, {
      first: function () { el.classList.add("plays"); heard.textContent = ""; if (el.classList.contains("lit")) told(steps, 0); },
      rest: function () { el.classList.remove("plays", "waits", "is-ready", "is-done", "is-back", "is-sent", "press"); waits = false; go.hidden = !(document.activeElement === go && YK.motionOn()); told(steps, -1); cur.classList.remove("on", "down"); flies.forEach(function (c) { c.remove(); }); flies = []; says.concat(rows).forEach(function (b) { b.classList.remove("on", "in"); }); },
      cues: cues
    });
  })();

  /* ---------- Agent Eval Harness: the same 20 questions twice. The first version stays behind the gate and the scene loses its colour, the reworked one goes through and the colour comes back out of the gate ---------- */
  (function () {
    var el = document.querySelector(".exam"); if (!el) return;
    var names = all(".xm-t span", el), ends = all(".xm-r span", el), num = el.querySelector(".xm-n b"), tiles = all(".xm-d i", el), gate = el.querySelector(".xm-up"), ball = el.querySelector(".xm-ball"), flood = el.querySelector(".flood"), rolls = [], sum = 0;
    function pick(list, i) { list.forEach(function (s, k) { s.classList.toggle("on", k === i); }); }
    function start(v) { sum = 0; num.textContent = 0; pick(names, v); pick(ends, -1); tiles.forEach(function (t) { t.classList.remove("in", "flip", "ok"); }); }
    function turn(t, v) { var ok = t.dataset.ok[v] === "1"; t.classList.toggle("ok", ok); t.classList.add("in", "flip"); if (ok) num.textContent = ++sum; }
    function pour(from, on) {                                 // the colour goes into the gate and comes out of it again
      var b = el.getBoundingClientRect(), g = gate.getBoundingClientRect();
      if (from) { el.classList.remove("full"); flood.style.transition = "none"; el.style.setProperty("--gx", Math.round(g.left + g.width / 2 - b.left) + "px"); el.style.setProperty("--gy", Math.round(g.bottom - b.top) + "px"); flood.getBoundingClientRect(); flood.style.transition = ""; }
      el.classList.toggle("drained", !on);
    }
    function roll(frames, ms, ease) { if (ball.animate) rolls.push(ball.animate(frames.map(function (f) { return f.length ? { transform: "translateX(" + f[0] + "px)", offset: f[1] } : { transform: "none" }; }), { duration: ms, easing: ease || EASE, fill: "forwards" })); }
    var cues = [], A = 350, STEP = 62, STOP = A + 20 * STEP + 200, B = STOP + 1900, PASS = B + 20 * STEP + 250;
    tiles.forEach(function (t, i) { cues.push([A + i * STEP, function () { turn(t, 0); }], [B + 150 + i * STEP, function () { turn(t, 1); }]); });
    cues.push([STOP - 250, function () { var to = gate.offsetLeft - ball.offsetWidth - 2; roll([[0, 0], [to, .42], [to * .35, .72], [to * .45, 1]], 900, "cubic-bezier(.4,0,.4,1)"); }],
      [STOP, function () { el.classList.add("shut"); pour(true, false); }], [STOP + 250, function () { pick(ends, 0); }],
      [B, function () { start(1); var to = gate.offsetLeft - ball.offsetWidth - 2; roll([[to * .45, 0], [0, 1]], 500); }],
      [PASS, function () { el.classList.remove("shut"); el.classList.add("open"); pour(false, true); }],
      [PASS + 200, function () { var end = new DOMMatrix(getComputedStyle(ball).transform), out = parseFloat(ball.dataset.out); roll([[end.m41, 0], [out, 1]], 900, "cubic-bezier(.3,0,.2,1)"); pick(ends, 1); }]);
    scene(el, {
      first: function () { rolls.forEach(function (a) { a.cancel(); }); rolls = []; ball.dataset.out = new DOMMatrix(getComputedStyle(ball).transform).m41; el.classList.add("plays"); start(0); roll([[0, 0], [0, 1]], 1); },
      rest: function () {
        rolls.forEach(function (a) { a.cancel(); }); rolls = []; el.classList.remove("plays", "shut", "open", "drained"); if (el.classList.contains("lit")) el.classList.add("full"); num.textContent = 18; pick(names, 1); pick(ends, 1);
        tiles.forEach(function (t) { t.classList.add("in"); t.classList.remove("flip"); t.classList.toggle("ok", t.dataset.ok[1] === "1"); });
      },
      cues: cues, end: PASS + 1500
    });
  })();

  /* ---------- Video pipeline: the strip is moved by the scroll (route.js), so is what happens on it: the sentence is spoken, its pictures come, the film runs ---------- */
  (function () {
    var el = document.querySelector(".movie"); if (!el) return;
    var words = all(".mo-say span", el), pics = all(".mo-pics span", el), wave = el.querySelector(".mo-run"), subs = all(".mo-film span", el), steps = el.closest(".p").querySelector(".steps"), was = "", gone = 0, seen = false;
    function part(list, k) { list.forEach(function (x, i) { x.classList.toggle("in", i < Math.round(k * list.length)); }); }
    function runs() { el.classList.toggle("runs", seen && gone > .78 && el.classList.contains("slides")); }
    YK.strip = function (said, q) {      // said: how much of the sentence is spoken, the strip still stands; q: how far the strip has gone
      if (said + " " + q === was) return; was = said + " " + q; gone = q;
      var on = el.classList.contains("slides"); el.classList.toggle("plays", on);
      var say = Math.max(.12, said), img = Math.max(0, Math.min(1, (q - .03) / .37));
      part(words, say); part(pics, img); wave.style.clipPath = on ? "inset(-10% " + ((1 - say) * 100).toFixed(1) + "% -10% 0)" : "";
      told(steps, on && seen ? q < .06 ? 0 : q < .74 ? 1 : 2 : -1); runs();
    };
    /* the words of the finished film come with its own bar, ten seconds a round */
    var bar = el.querySelector(".mo-bar i"); bar.addEventListener("animationiteration", function () { part(subs, 0); });
    var tick = 0; function speak() { tick = 0; if (!el.classList.contains("runs") || !YK.motionOn()) return; var w = bar.getBoundingClientRect().width / (bar.parentNode.getBoundingClientRect().width || 1); part(subs, Math.min(1, w * 1.6 + .05)); tick = setTimeout(speak, 200); }
    new MutationObserver(function () { if (!tick) speak(); }).observe(el, { attributes: true, attributeFilter: ["class"] });
    YK.inView(el, function () { seen = true; runs(); }, function () { seen = false; runs(); told(steps, -1); }, { threshold: .2 });
    YK.inView(el, function () { all("img", el).forEach(function (i) { i.loading = "eager"; }); }, null, { rootMargin: "120% 0px", threshold: 0 });      // the film waits outside the window, there a browser fetches nothing by itself: it slid in as an empty plate
  })();

  /* ---------- the page of a project, fetched once, and its figure in a box of its own: the styles of that page stay inside.
     It lies on the surface of the panel: the plates, borders and paddings it has on its own page are taken off ---------- */
  var pages = {};
  YK.page = function (url) {
    return pages[url] = pages[url] || fetch(url).then(function (r) { if (!r.ok) throw r.status; return r.text(); }).catch(function (e) { delete pages[url]; throw e; });
  };
  YK.figure = function (doc, into) {
    var fig = doc.querySelector(".ex-pics, .ex"), css = doc.querySelector('link[rel="stylesheet"]'); if (!fig || !css) return Promise.reject(0);
    var box = document.createElement("section"), root = box.attachShadow({ mode: "open" }), link = document.createElement("link"), mine = document.createElement("style"), wrap = document.createElement("div");
    link.rel = "stylesheet"; link.href = css.getAttribute("href");
    mine.textContent = ":host{display:block}.ex-body{padding:0;border-radius:0;background:none}.ex-pics{justify-content:flex-start;overflow:visible;margin:0;padding:0}.ex-pic:not(.is-phone){flex:0 1 var(--w)}.ex-shot{background:none;border-radius:10px}.chat li{background:var(--bubble)}.chat .c-user{background:var(--bubble-me)}.chat .c-note{background:none}@media(max-width:600px){.ex-pics:has(>:nth-child(2)){flex-wrap:wrap}.ex-pics>.ex-pic{width:100%;flex:1 1 100%}}";
    fig = document.importNode(fig, true); all("img", fig).forEach(function (i) { i.loading = "eager"; });
    wrap.hidden = true;      // it comes together with its styles: on a slow line the recording stood 1280 px wide in the panel of a phone until they were there, and without them no figure at all is better
    wrap.appendChild(fig); root.appendChild(link); root.appendChild(mine); root.appendChild(wrap); into.appendChild(box);
    return new Promise(function (ok, no) { link.onload = ok; link.onerror = no; }).then(function () { wrap.hidden = false; return box; });
  };
})();
