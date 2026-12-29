/* case.js - the project page: recordings play only on screen, the picture moves once, the title travels to the next page, the picture to the list and back */
(function () {
  "use strict";
  var YK = window.YK;

  function roll(v) {
    var on = false;
    function play() {
      if (!v.src) v.src = v.dataset.src;
      var p = v.play(); if (p) p.catch(function () {});          // refused autoplay leaves the poster
    }
    YK.inView(v, function () { on = true; if (YK.motionOn()) play(); }, function () { on = false; v.pause(); }, { threshold: .35 });
    YK.onMotion(function (yes) { if (yes && on) play(); else v.pause(); });
    v.addEventListener("click", function () { if (v.paused) play(); else v.pause(); });
  }

  /* the large picture of the project: its one movement when it is seen, again under the pointer (YK.scene in list.js) */
  function still(box) {
    var tpl = document.querySelector("template[data-scene]"), id; if (!tpl) return;
    YK.inView(box, function () { id = setTimeout(YK.scene, 700, box, tpl); }, function () { clearTimeout(id); YK.sceneEnd(box); }, { threshold: .4 });
    box.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") YK.scene(box, tpl); });
    YK.onMotion(function (yes) { if (!yes) YK.sceneEnd(box); });
  }

  /* the map of the team: a grain leaves Telegram, passes the coordinator and lights the role; it goes round by itself until a role is pressed */
  function team(sec) {
    var map = sec.querySelector(".tm-map"), grain = map.querySelector(".tm-grain"), tg = map.querySelector(".tm-tg .tm-node"), hub = map.querySelector(".tm-hub .tm-node");
    var rows = [].slice.call(map.querySelectorAll(".tm-roles li")), paths = [].slice.call(map.querySelectorAll(".tm-fan path")), svg = map.querySelector(".tm-fan"), say = sec.querySelector("[role=status]");
    var run = null, timer = 0, seen = false, own = false, turn = 0, order = [1, 4, 0, 6, 2, 8, 3, 5, 7];
    var keys = rows.map(function (li, i) {
      var b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-pressed", "false");
      while (li.firstChild) b.appendChild(li.firstChild);
      li.appendChild(b);
      b.addEventListener("click", function () { own = true; clearTimeout(timer); say.textContent = say.dataset.sent.replace("{r}", b.querySelector("b").textContent); send(i); });
      return b;
    });
    function light(i) {
      rows.forEach(function (li, k) { li.classList.toggle("is-lit", k === i); keys[k].setAttribute("aria-pressed", k === i); paths[k].classList.toggle("is-lit", k === i); });
      if (i >= 0) svg.firstElementChild.appendChild(paths[i]);      // on top of the others
    }
    function way(i) {                                                 // the points of the road, in the box of the map
      var m = map.getBoundingClientRect(), at = function (el) { var r = el.getBoundingClientRect(); return [r.left - m.left + r.width / 2, r.top - m.top + r.height / 2]; };
      var pts = [at(tg), at(hub)], f = svg.getBoundingClientRect(), k, q;
      if (f.width) { var len = paths[i].getTotalLength(); for (k = 0; k <= 24; k++) { q = paths[i].getPointAtLength(len * k / 24); pts.push([f.left - m.left + q.x / 100 * f.width, f.top - m.top + q.y / 900 * f.height]); } }
      else { var r = rows[i].getBoundingClientRect(), x = r.left - m.left, y = r.top - m.top + r.height / 2; pts.push([x, y], [x + 22, y]); }
      return pts;
    }
    function send(i) {
      if (run) { run.onfinish = null; run.cancel(); run = null; }
      if (!YK.motionOn() || !grain.animate) { light(i); return; }
      light(-1);
      var pts = way(i), far = [0], k;
      for (k = 1; k < pts.length; k++) far.push(far[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
      run = grain.animate(pts.map(function (p, n) { return { transform: "translate(" + p[0] + "px," + p[1] + "px)", opacity: 1, offset: far[n] / far[far.length - 1] }; }), { duration: 700, easing: "cubic-bezier(.45,0,.25,1)" });
      run.onfinish = function () { run = null; light(i); };
      setTimeout(function () { if (run) hub.animate([{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }], { duration: 320 }); }, 230);
    }
    function round() {
      clearTimeout(timer); if (own || !seen || !YK.motionOn()) return;
      send(order[turn++ % order.length]); timer = setTimeout(round, 2800);
    }
    YK.inView(map, function () { seen = true; timer = setTimeout(round, 500); }, function () { seen = false; clearTimeout(timer); }, { threshold: .25 });
    YK.onMotion(function (yes) { if (yes) { round(); return; } clearTimeout(timer); if (run) run.finish(); });
    runs(sec.querySelector(".tm-runs"));
  }

  /* the real count of runs, the same truth as on the home page (pulse.js); without it nothing is said. Its room is kept (case.css) and closes only below the window: nothing jumps under the eyes of a reader */
  function runs(box) {
    function none() { if (box.getBoundingClientRect().top >= window.innerHeight) box.hidden = true; }
    fetch("/api/pulse.json", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (data) {
      if (!data || !data.day) return none();
      var day = function (t) { return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Prague" }).format(t); }, now = Date.now(), today = day(now), n = 0, say = box.dataset.today;
      if (data.day === today && data.runs > 0) n = data.runs;
      else { n = data.day === today ? data.yesterday : (data.day === day(now - 864e5) && now - Date.parse(data.at) < 18e5 ? data.runs : 0); say = box.dataset.yesterday; }
      if (!(n > 0)) return none();
      box.querySelector("b").textContent = say.replace("{n}", n.toLocaleString(YK.lang)).replace("{runs}", n === 1 ? box.dataset.one : box.dataset.many);
      box.classList.remove("waits");
    }).catch(none);
  }

  /* the chat of the first screen arrives once, message by message */
  function talk(li, i) {
    if (YK.motionOn() && li.animate) li.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: 250 + i * 420, easing: "cubic-bezier(.23,1,.32,1)", fill: "backwards" });
  }

  function init() {
    var h1 = document.querySelector(".c-copy h1"), next = document.querySelector(".c-n");
    if (!h1) return;
    YK.vt(h1, "p-title");
    /* opened from the gallery /projects/, «All projects» leads back to it: as a step back, so the place and the filter are as they were; after «next» to the address of the gallery */
    var back = document.querySelector(".c-back"), all = (/^\/cs\//.test(location.pathname) ? "/cs" : "") + "/projects/", from = "", place = null;
    try { var ref = new URL(document.referrer); if (ref.origin === location.origin) from = ref.pathname; place = JSON.parse(sessionStorage.getItem("yk-place")); } catch (e) {}
    if (back && (from === all || /\/work\//.test(from) && place && /\/projects\/$/.test(place.page))) {
      back.href = all;
      if (from === all) back.addEventListener("click", function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button || history.length < 2 || location.hash) return; e.preventDefault(); history.back(); });
    }
    /* on the way to the next project its name becomes the title of the page */
    next.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button || !YK.motionOn()) return;
      YK.vt(h1); YK.vt(next.querySelector("b"), "p-title");
    });
    window.addEventListener("pageshow", function (e) { if (e.persisted) { YK.vt(next.querySelector("b")); YK.vt(h1, "p-title"); } });
    /* the picture that travels: the large one, on the pages of the five main projects the real thing that stands in its place */
    var pic = document.querySelector(".c-pic > div"), shots = document.querySelectorAll(".c-panel .ex-shot"), real = shots.length === 1 ? shots[0] : document.querySelector(".c-panel");
    var onward = next.querySelector(".c-np");
    YK.onward = next.dataset.slug;
    YK.picOf = function (slug, leaving) {
      if (slug === YK.onward) return { el: onward };
      if (leaving && pic && pic.sc) { YK.sceneEnd(pic); pic.sc.style.display = "none"; }      // the photograph goes, not a moment of the drawing
      return pic ? { el: pic } : real && { el: real, mix: true };
    };
    window.addEventListener("pageshow", function (e) { if (e.persisted && pic && pic.sc) pic.sc.style.display = ""; });
    document.querySelectorAll("video.loop").forEach(roll);
    document.querySelectorAll(".c-pic > div").forEach(still);
    document.querySelectorAll(".tk > ol > li").forEach(talk);
    document.querySelectorAll(".tm").forEach(team);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
