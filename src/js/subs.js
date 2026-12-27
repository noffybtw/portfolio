/* subs.js - Subtitle Translator: the film plays while it is on the screen, the subtitle in it is alive.
   A cursor shows one word and saves it, again and again: the word lifts off, flies to the saved words and stays there. When the visitor points or taps, the line is theirs.
   Play / Pause in its corner stops both and wins over «Pause motion» and reduced motion. */
(function () {
  "use strict";
  var film = document.querySelector(".film"); if (!film) return;
  var video = film.querySelector("video"), btn = document.querySelector(".film-btn"), subs = film.querySelector(".subs"), line = film.querySelector(".sub");
  var tip = film.querySelector(".tip"), note = film.querySelector(".tip-n"), shelf = film.querySelector(".shelf"), kept = shelf.querySelector("i"), cur = film.querySelector(".cur");
  var words = [].slice.call(film.querySelectorAll(".sw")), first = words.filter(function (w) { return w.classList.contains("on"); })[0];
  var shown = first, mine = false, finger = window.matchMedia("(hover: none)").matches, flyer = null, lit = false, timers = [];
  function size() { return film.getBoundingClientRect().width / film.offsetWidth || 1; }      // the film grows while it is scrolled in (route.js): a place on the screen is not yet a place in the film

  /* ---------- the word and its box ---------- */
  function place() {                                          // over the word, inside the picture, above both rows of the line
    var b = subs.getBoundingClientRect(), f = film.getBoundingClientRect(), r = shown.getBoundingClientRect(), k = size(), half = (tip.offsetWidth / 2 + 12) * k;
    var x = Math.max(f.left + half, Math.min(r.left + r.width / 2, f.right - half));
    tip.style.setProperty("--x", Math.round((x - b.left) / k) + "px");
  }
  function hide() { tip.classList.remove("on"); if (shown) shown.classList.remove("on"); shown = null; }
  function show(w) {
    if (shown && shown !== w) shown.classList.remove("on");
    shown = w; w.classList.add("on");
    tip.children[0].textContent = w.textContent; tip.children[1].textContent = w.getAttribute("data-t");
    note.textContent = note.getAttribute("data-" + (w.classList.contains("saved") ? "drop" : "save") + (finger ? "-m" : ""));
    place(); tip.classList.add("on");
  }
  function save(w, yes) { w.classList.toggle("saved", yes); w.setAttribute("aria-pressed", yes ? "true" : "false"); }
  function press(w) {
    var yes = !w.classList.contains("saved"); save(w, yes); show(w);
    keep(yes ? w : null, YK.motionOn());
  }
  function keep(w, fly) {                                     // the word goes to the saved words, or its place there is empty
    if (flyer) { flyer.cancel(); flyer = null; }
    if (!w) { shelf.classList.add("none"); return; }
    kept.children[0].textContent = w.textContent; kept.children[1].textContent = w.getAttribute("data-t");
    if (!fly || !kept.animate) { shelf.classList.remove("none"); return; }
    shelf.classList.add("none");
    var k = size(), f = film.getBoundingClientRect(), a = w.getBoundingClientRect(), b = kept.getBoundingClientRect(), c = document.createElement("span"), px = parseFloat(getComputedStyle(w).fontSize), x = (a.left - f.left) / k, y = (a.top - f.top) / k, tx = (b.left - f.left) / k + 16, ty = (b.top - f.top) / k + 9;
    c.className = "sw-fly"; c.textContent = w.textContent; c.style.fontSize = px + "px"; film.appendChild(c);
    flyer = c.animate([{ transform: "translate(" + x + "px," + y + "px)" }, { transform: "translate(" + (x - 6) + "px," + (y - 30) + "px) scale(1.12)", offset: .24 }, { transform: "translate(" + (x + (tx - x) * .55) + "px," + (y + (ty - y) * .8) + "px) scale(" + (1 + 17 / px) / 2 + ") rotate(-4deg)", offset: .68 }, { transform: "translate(" + tx + "px," + ty + "px) scale(" + 17 / px + ")" }], { duration: 820, easing: "cubic-bezier(.4,0,.2,1)" });
    flyer.onfinish = function () { shelf.classList.remove("none"); c.remove(); flyer = null; }; flyer.oncancel = function () { c.remove(); };
  }

  /* ---------- the cursor shows it ---------- */
  function drop() { timers.forEach(clearTimeout); timers = []; }
  function at(ms, fn) { timers.push(setTimeout(fn, ms)); }
  function point(x, y) { cur.style.transform = "translate(" + Math.round(x) + "px," + Math.round(y) + "px)"; }
  function round() {
    drop(); hide(); save(first, false); keep(null);
    var k = size(), f = film.getBoundingClientRect(), w = f.width / k, h = f.height / k;
    if (!cur.classList.contains("on")) { cur.style.transition = "none"; point(w * .72, h * .56); cur.getBoundingClientRect(); cur.style.transition = ""; }
    at(60, function () { cur.classList.add("on"); var g = size(), f = film.getBoundingClientRect(), r = first.getBoundingClientRect(); point((r.left - f.left + r.width * .6) / g, (r.top - f.top + r.height * .62) / g); });
    at(860, function () { show(first); });
    at(3200, function () { cur.classList.add("down"); });
    at(3320, function () { cur.classList.remove("down"); press(first); });
    at(5600, function () { point(w * .8, h * .62); });
    at(5900, function () { hide(); });
    at(6500, function () { cur.classList.remove("on"); });
    at(8600, round);
  }
  function rest() { drop(); cur.classList.remove("on", "down"); if (!mine) { save(first, false); keep(first); show(first); } }      // stopped: the word stands explained, and among the saved ones

  function take() {
    if (mine) return;
    mine = true; drop(); cur.classList.remove("on", "down"); save(first, false); keep(null); tip.setAttribute("aria-live", "polite");
  }
  function word(e) { return e.target.closest ? e.target.closest(".sw") : null; }
  line.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse" || !(mine || e.movementX || e.movementY)) return;      // the page moving under a still mouse is not a visitor
    finger = false; take(); var w = word(e); if (w && w !== shown) show(w);
  }, { passive: true });
  line.addEventListener("pointerleave", function (e) { if (mine && e.pointerType === "mouse") hide(); });
  line.addEventListener("click", function (e) {
    var w = word(e); if (!w) return;
    finger = e.pointerType === "touch";
    var ready = shown === w; take();
    if (ready || e.pointerType === "mouse") press(w); else show(w);
  });
  film.addEventListener("click", function (e) { if (mine && !subs.contains(e.target)) hide(); });
  /* one stop for the Tab key, the arrows walk along the line */
  line.addEventListener("focusin", function (e) { var w = word(e); if (w && w.matches(":focus-visible")) { finger = false; take(); words.forEach(function (x) { x.tabIndex = x === w ? 0 : -1; }); show(w); } });
  line.addEventListener("focusout", function (e) { if (!line.contains(e.relatedTarget) && mine && !finger) hide(); });
  line.addEventListener("keydown", function (e) {
    var i = words.indexOf(e.target); if (i < 0) return;
    var to = e.key === "ArrowRight" ? words[i + 1] : e.key === "ArrowLeft" ? words[i - 1] : null;
    if (to) { e.preventDefault(); to.focus(); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); press(e.target); }
    else if (e.key === "Escape") hide();
  });

  /* ---------- the film ---------- */
  var near = false, wish = null, goes = false;
  function wanted() { return wish === null ? YK.motionOn() : wish && !document.hidden; }
  function load() {
    [["src", "webm"], ["mp4", "mp4"]].forEach(function (f) {
      var s = document.createElement("source"); s.src = video.getAttribute("data-" + f[0]); s.type = "video/" + f[1]; video.appendChild(s);
    });
    video.load();
  }
  function say() { btn.textContent = btn.getAttribute(goes ? "data-pause" : "data-play"); }
  function sync() {
    var go = near && (lit || wish) && wanted();
    if (go) {
      if (!video.firstChild) load();
      var p = video.play(); if (p) p.catch(function () {});      // battery saver: the picture stays, the subtitle still answers
      if (!goes && !mine) at(500, round);
    } else { video.pause(); if (goes) rest(); }
    goes = go; say();
  }
  video.muted = true; btn.hidden = false;
  video.addEventListener("playing", function () { video.classList.add("on"); });
  btn.addEventListener("click", function () { wish = !goes; near = near || wish; sync(); });
  function light() { lit = true; sync(); }
  if (!film.closest(".route")) lit = true; else film.addEventListener("lit", light, { once: true });
  YK.inView(film, function () { near = true; sync(); }, function () { near = false; sync(); }, { threshold: .25 });
  YK.onMotion(function () { if (!document.hidden && !YK.motionOn()) wish = null; sync(); });
  window.addEventListener("resize", YK.debounce(function () { if (shown) place(); }, 120), { passive: true });
  if (finger) note.textContent = note.getAttribute("data-save-m");
  place(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (shown) place(); });
})();
