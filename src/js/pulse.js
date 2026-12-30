/* pulse.js - the living line under the lead of the first screen: how often the agents went to work today and when the last time was.
   /api/pulse.json {"day", "runs", "yesterday", "last", "at", "hours", "hours_yesterday"} comes from his server; whole numbers and times are read, everything else is thrown away; {"runs": null} says that there are no numbers now. The room of the line is kept (hero.css), so without data simply nothing stands there.
   It comes when the opening of the page is over, then the last step of the count is seen once: the digits that change roll from n - 1 to n. Asked again every minute as long as somebody looks, "ago" is counted anew every 15 s.
   The same numbers make the day of the agents under "I use what I build." (.day, home.css): every run of today one grain in its hour, yesterday faint behind it, under it the busiest hour or the hour under the pointer. Its room is kept as well; without the hours it closes, but only while nobody sees it */
(function () {
  "use strict";
  var p = document.querySelector(".hero-live"); if (!p || !window.fetch) return;
  var EASE = "cubic-bezier(.23,1,.32,1)", MIN = 6e4, FRESH = 20 * MIN, NIGHT = 30 * MIN, root = document.documentElement, say = p.dataset;
  var data = null, was = null, now = [], open = !root.classList.contains("intro"), asked = 0, pause = MIN;      // was: what stands there, now: the movements under way

  /* ---------- the data ---------- */
  function whole(v) { return typeof v === "number" && v >= 0 && v < 1e6 && v % 1 === 0 ? v : -1; }
  function time(v) { return typeof v === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/.test(v) ? Date.parse(v) : NaN; }
  function byHour(a) { return Array.isArray(a) && a.length === 24 && a.every(function (n) { return whole(n) >= 0; }) ? a : null; }
  function clean(o) {
    var d = !!o && { hours: byHour(o.hours), before: byHour(o.hours_yesterday), day: /^\d{4}-\d\d-\d\d$/.test(o.day) ? String(o.day) : "", runs: whole(o.runs), yesterday: whole(o.yesterday), last: time(o.last), at: time(o.at) };
    return d && d.day && d.runs >= 0 && d.at ? d : null;
  }
  var prague = null;
  function dayOf(t) {                                         // the date in Czechia
    prague = prague || new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Prague", year: "numeric", month: "2-digit", day: "2-digit" });
    return prague.format(t).split("/").reverse().join("-");
  }
  function before(day) { return new Date(Date.parse(day + "T12:00:00Z") - 864e5).toISOString().slice(0, 10); }
  function ago(ms) { var m = Math.floor(Math.max(0, ms) / MIN); return m < 1 ? say.just : m < 60 ? say.min.replace("{t}", m) : say.hour.replace("{t}", Math.floor(m / 60)); }

  /* what is true at this moment: the sentence and its number, or nothing */
  function truth() {
    if (!data) return null;
    var t = Date.now(), today = dayOf(t);
    if (data.day === today && data.runs) {
      return Math.abs(t - data.at) < FRESH && data.last ? { key: "now", n: data.runs, ago: ago(t - data.last) } : { key: "today", n: data.runs };      // old data: when the last one was is not known
    }
    var n = data.day === today ? data.yesterday : data.day === before(today) && t - data.at < NIGHT ? data.runs : 0;      // counted long before midnight: that day was not over yet
    return n > 0 ? { key: "yesterday", n: n } : null;
  }

  /* ---------- the sentence ---------- */
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function figure(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, YK.lang === "cs" ? "\u00a0" : ","); }
  function rest() { now.splice(0).forEach(function (a) { a.finish(); }); }
  function digits(n, from, delay) {                           // from: the number before it, its other digits leave upwards while the new ones come from below
    var box = el("span"), a = figure(n), b = from === null ? a : figure(from);
    while (b.length < a.length) b = " " + b;
    a.split("").forEach(function (c, i) {
      if (c === b[i]) { box.appendChild(document.createTextNode(c)); return; }
      var d = el("span", "lv-d"), up = el("b", "", c), old = el("i", "", b[i]), o = { duration: 420, delay: delay, easing: EASE, fill: "both" };
      d.appendChild(up); d.appendChild(old); box.appendChild(d);
      now.push(old.animate([{ transform: "none" }, { transform: "translateY(-100%)" }], o));
      var run = up.animate([{ transform: "translateY(100%)" }, { transform: "none" }], o); now.push(run);
      run.onfinish = function () { d.textContent = c; };
    });
    return box;
  }
  function words(s) { return say[s.key].replace("{runs}", s.n === 1 ? say.one : say.runs).split("|").map(function (x) { return x.trim().replace("{ago}", s.ago || ""); }); }
  function draw(s, from, delay) {
    rest(); p.textContent = ""; was = s; if (!s) return;
    var parts = words(s), seen = el("span", "lv");
    p.appendChild(el("span", "vh", parts.join(" ").replace("{n}", figure(s.n)))); seen.setAttribute("aria-hidden", "true");
    parts.forEach(function (x, i) {
      var part = el("span", "lv-p"), cut = x.split("{n}"); if (i) seen.appendChild(document.createTextNode(" "));
      part.appendChild(document.createTextNode(cut[0])); if (cut.length > 1) { part.appendChild(digits(s.n, from, delay)); part.appendChild(document.createTextNode(cut[1])); }
      seen.appendChild(part);
    });
    p.appendChild(seen);
  }
  function show() {
    if (!open) return;
    var s = truth(), moves = YK.motionOn() && !!p.animate;
    if (JSON.stringify(s) === JSON.stringify(was)) return;
    if (!s || !was) {                                         // it comes
      var counts = s && s.key !== "yesterday"; draw(s, moves && counts ? s.n - 1 : null, 620);
      if (s && moves) { now.push(p.animate([{ transform: "translateY(14px)" }, {}], { duration: 520, easing: EASE })); now.push(p.animate([{ opacity: 0 }, {}], { duration: 240, easing: "linear" })); }
      return;
    }
    if (s.n === was.n && s.key === was.key) {                 // only the time has gone on: a digit under way is left alone
      var last = p.querySelector(".lv-p:last-child"), all = p.querySelector(".vh"); last.textContent = last.textContent.replace(was.ago, s.ago); all.textContent = all.textContent.replace(was.ago, s.ago); was = s; return;
    }
    draw(s, moves && s.n > was.n && s.key !== "yesterday" && was.key !== "yesterday" ? was.n : null, 0);
  }

  /* ---------- the day of the agents ---------- */
  var fig = document.querySelector(".day"), sky = fig && fig.querySelector("canvas"), today = null, past = null, landed = null, falls = {}, frame = 0, seen = false, box = null, form = null, over = -1, old = false;
  var NONE = new Array(24).fill(0);
  function hourNow() { return +new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Prague", hour: "2-digit", hourCycle: "h23" }).format(Date.now()); }
  function sum(a, from, n) { return a.slice(from, from + n).reduce(function (s, v) { return s + v; }, 0); }
  /* columns of one hour, of two where an hour is too narrow for grains; two or three grains side by side over two thirds of a column. A busy day: smaller grains and more of them side by side, the strip keeps its height (home.css), nothing under it moves */
  function shape() {
    var w = sky.clientWidth, per = w / 24 < 24 ? 2 : 1, col = w * per / 24, small = w < 600, use = col * (small ? .76 : .68), high = sky.clientHeight - 10, most = 1;
    for (var k = 0; k < 24; k += per) most = Math.max(most, sum(today, k, per), sum(past, k, per));
    var across = Math.max(2, Math.min(3, Math.floor(use / (small ? 6 : 11)))), pitch = 0;
    for (var n = across; n < 24; n++) { var fit = Math.min(13, use / n, high / Math.ceil(most / n)); if (fit > pitch * 1.05) { pitch = fit; across = n; } }
    if (!form || form.w !== w) box = null;
    form = { w: w, per: per, col: col, across: across, pitch: pitch }; fig.querySelector(".day-two").hidden = per < 2;
  }
  function paint(time) {
    frame = 0; if (!today || !sky.clientWidth) return;
    shape(); if (!box) box = YK.canvas(sky);
    var x = box.ctx, w = box.w, h = box.h, per = form.per, col = form.col, across = form.across, pitch = form.pitch, r = pitch * .39, ground = h - 6, now = hourNow(), busy = false;
    x.clearRect(0, 0, w, h); x.fillStyle = getComputedStyle(fig).color;
    function at(c, i) { return [col * (c + .5) - across * pitch / 2 + (i % across + .5) * pitch, ground - (Math.floor(i / across) + .5) * pitch]; }
    function grain(px, py, alpha) { x.globalAlpha = alpha; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }
    for (var c = 0; c < 24 / per; c++) {
      var first = c * per, lit = over === c, here = now >= first && now < first + per, before = sum(past, first, per), j = 0;
      if (lit) { x.globalAlpha = .08; x.fillRect(col * c + 1, 0, col - 2, h); }
      x.globalAlpha = lit || here ? 1 : .3; x.fillRect(col * c + 2, h - (lit || here ? 2 : 1), col - 4, lit || here ? 2 : 1);
      for (var i = 0; i < before; i++) { var q = at(c, i); if (i >= sum(today, first, per) || !landed) grain(q[0], q[1], lit ? .55 : .32); }
      for (var k = first; k < first + per; k++) for (var n = 0; n < today[k]; n++, j++) {
        if (!landed) continue;
        var p = at(c, j), f = falls[k + "." + n], t = 1;
        if (f !== undefined) { if (!f.from) f.from = time + f.wait; t = Math.max(0, Math.min(1, (time - f.from) / f.ms)); if (t < 1) busy = true; else delete falls[k + "." + n]; }
        if (t < 1 && j < before) grain(p[0], p[1], .32);
        if (t > 0) grain(p[0], -r + (p[1] + r) * (1 - Math.pow(1 - t, 4)), Math.min(1, t * 3));
      }
    }
    if (busy) frame = requestAnimationFrame(paint);
  }
  function repaint() { if (!frame) frame = requestAnimationFrame(paint); }
  function land() {                                           // what has not been seen yet falls into its hour, the newest one last
    if (!today || !seen || !sky.clientWidth) return;
    var fresh = [];
    today.forEach(function (n, k) { for (var i = landed ? landed[k] : 0; i < n; i++) fresh.push(k + "." + i); });
    if (YK.motionOn()) fresh.forEach(function (id, i) { var last = i === fresh.length - 1; falls[id] = { wait: last ? (i ? 800 : 250) : i / fresh.length * 600, ms: last ? 700 : 500 }; });
    landed = today.slice(); repaint();
  }
  /* what only the strip knows: the busiest hour, or the hour under the pointer */
  function runs(n) { return figure(n) + "\u00a0" + (n === 1 ? fig.dataset.run : fig.dataset.runs); }
  function span(from, n) { return fig.dataset.at.replace("{a}", from + ":00").replace("{b}", from + n + ":00"); }
  function caption() {
    if (!today) return;
    var d = fig.dataset, text = "";
    if (over >= 0) {
      var from = over * form.per, t = sum(today, from, form.per), b = sum(past, from, form.per), says = [];
      if (old || sum(past, 0, 24)) says.push(d.onYesterday.replace("{n}", runs(b)));
      if (!old && from <= hourNow()) says.push(d.onToday.replace("{n}", says.length ? figure(t) : runs(t)));
      text = span(from, form.per) + ": " + (says.join(", ") || d.onToday.replace("{n}", runs(t)));
    } else {
      var own = !old && today.filter(Boolean).length >= 10, list = own || !sum(past, 0, 24) ? today : past, top = Math.max.apply(null, list);
      if (top) text = (list === today ? d.busyToday : d.busyYesterday).replace("{hour}", span(list.indexOf(top), 1)).replace("{n}", runs(top));
    }
    var line = fig.querySelector(".day-now"); if (line.textContent !== text) line.textContent = text;
  }
  /* its place opens and closes only below the window: whoever has come so far never sees the projects jump. Not now: the next look, in 15 s, tries again */
  function room(on) {
    if (fig.hidden === !on) return;
    if ((fig.hidden ? fig.previousElementSibling.getBoundingClientRect().bottom : fig.getBoundingClientRect().top) >= window.innerHeight) fig.hidden = !on;
  }
  function day(s) {
    if (!fig) return;
    var d = data, fits = s && d && d.hours && d.before, same = fits && d.day === dayOf(Date.now());
    fig.classList.toggle("waits", !fits); room(!!fits); if (!fits) { today = landed = null; falls = {}; over = -1; return; }
    var next = same ? d.hours : NONE;
    if (today && next.some(function (n, k) { return n < today[k]; })) landed = null;      // midnight: a new day
    today = next; past = same ? d.before : d.day === before(dayOf(Date.now())) ? d.hours : NONE; old = !same;
    caption(); land(); repaint();
  }
  function point(c) { if (c === over) return; over = c; caption(); repaint(); }
  if (fig) {
    YK.inView(fig, function () { seen = true; land(); }, function () { seen = false; }, { threshold: .4 });
    if (window.ResizeObserver) new ResizeObserver(function () { box = null; if (today && sky.clientWidth) { shape(); if (over >= 24 / form.per) over = -1; caption(); } land(); repaint(); }).observe(sky);
    var under = function (e) { if (form) point(Math.max(0, Math.min(24 / form.per - 1, Math.floor((e.clientX - sky.getBoundingClientRect().left) / form.col)))); };
    sky.addEventListener("pointermove", under); sky.addEventListener("pointerdown", under);
    sky.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch") point(-1); });      // a finger leaves when it is lifted: its hour stays until a press elsewhere
    document.addEventListener("pointerdown", function (e) { if (e.target !== sky) point(-1); });
    window.addEventListener("beforeprint", function () { if (today) { landed = today.slice(); falls = {}; point(-1); paint(0); } });
  }

  /* ---------- asking ---------- */
  function ask() {
    if (navigator.onLine === false) return;
    asked = Date.now();
    fetch("/api/pulse.json", { cache: "no-cache" }).then(function (r) {
      if (r.ok) return r.json().then(function (o) { pause = MIN; return o; }, function () { pause *= 2; });
      pause = r.status === 404 ? Infinity : pause * 2;        // a place without this file is not asked again, a server in trouble less and less often
    }).then(function (o) { data = clean(o); show(); setTimeout(function () { day(truth()); }); }, function () { pause *= 2; });      // no numbers: the line goes; no connection: it stays and grows old
  }
  function tick() { if (document.hidden) return; show(); day(truth()); if (Date.now() - asked > pause - 1000) ask(); }
  setInterval(tick, 15000); document.addEventListener("visibilitychange", tick);
  YK.onMotion(function (on) { if (!on) { rest(); falls = {}; if (today) { landed = today.slice(); repaint(); } } });
  new MutationObserver(function () { if (today) repaint(); }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  if (!open) {
    var eye = new MutationObserver(function () { if (root.classList.contains("intro")) return; eye.disconnect(); open = true; show(); });
    eye.observe(root, { attributes: true, attributeFilter: ["class"] });
  }
  ask();
})();
