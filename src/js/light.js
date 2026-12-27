/* light.js - How I work: every bit of scrolling turns more light on (light.css), the scroll opens one rule after the other, a press on a title goes to its part,
   a mouse or a finger over the photo carries a lamp that burns behind him; without a mouse it walks along the wall by itself. Nothing runs while the section is off the screen. ?rule=1..3 holds one state (pictures, checks).
   YK.lamp() is that lamp, contact.js carries it over the street. */
(function () {
  "use strict";
  /* a lamp over a photo: `stage` listens, `frame` is the box the lamp lies in, its picture moves against it and so stands still; `lamp` may be several layers that go together.
     free(x) = may it burn at this place of the window. walk(x, y) puts it to a place of the frame while nobody holds it */
  YK.lamp = function (stage, frame, lamp, free) {
    var all = [].concat(lamp), held = false, x = 0, y = 0, tx = 0, ty = 0, raf = 0, last = 0, off = 0, lit = false;
    function move(t) {
      raf = 0; var k = 1 - Math.pow(.86, last ? Math.min(4, (t - last) / 16.7) : 1); last = t;
      x += (tx - x) * k; y += (ty - y) * k;
      var r = all[0].offsetWidth / 2, to = "translate(" + (x - r).toFixed(1) + "px," + (y - r).toFixed(1) + "px)", back = "translate(" + (r - x).toFixed(1) + "px," + (r - y).toFixed(1) + "px)";
      all.forEach(function (l) { l.style.transform = to; l.firstElementChild.style.transform = back; });
      if (Math.abs(tx - x) + Math.abs(ty - y) > .4) raf = requestAnimationFrame(move);
    }
    function light(cx, cy) {
      var r = frame.getBoundingClientRect(); clearTimeout(off);
      if (!free(cx, r)) { dark(); return; }
      held = true; aim(cx - r.left, cy - r.top);
    }
    function aim(ax, ay) {
      tx = ax; ty = ay;
      if (!lit) { lit = true; all.forEach(function (l) { l.classList.add("on"); }); if (getComputedStyle(all[0]).opacity < .05) { x = tx; y = ty; } }      // a lamp that is out comes on where the visitor is
      if (!raf) { last = 0; raf = requestAnimationFrame(move); }
    }
    function dark() { held = lit = false; all.forEach(function (l) { l.classList.remove("on"); }); }
    dark.walk = function (ax, ay) { if (!held) aim(ax, ay); };
    stage.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") light(e.clientX, e.clientY); }, { passive: true });
    stage.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") dark(); });
    function finger(e) { var t = e.touches[0]; if (t && !(e.target.closest && e.target.closest("button, input, textarea, a"))) light(t.clientX, t.clientY - 24); }
    stage.addEventListener("touchstart", finger, { passive: true }); stage.addEventListener("touchmove", finger, { passive: true });
    ["touchend", "touchcancel"].forEach(function (n) { stage.addEventListener(n, function () { clearTimeout(off); off = setTimeout(dark, 1200); }, { passive: true }); });
    return dark;
  };

  var sec = document.getElementById("rules"), stage = sec && sec.querySelector(".stage"), sc = sec && sec.querySelector(".sc"); if (!sc) return;
  var root = document.documentElement, low = window.matchMedia("(min-height: 560px)"), melt = sec.querySelector(".melt"), list = sec.querySelector("ul"), rules = [].slice.call(list.children);
  var hold = Math.min(3, Math.max(0, parseInt(YK.params.get("rule"), 10) || 0)), one = function (q) { return sc.querySelector(q); };
  var alone = window.matchMedia("(hover: none)"), stroll = 0, mid = 0, wide = 0, high = 0, live = false, near = false, now = 0, raf = 0, last = 0, head = 0, way = 1, dark = function () {};
  var post = one(".post"), gr = one(".gr"), fl = one(".fl"), rims = [].slice.call(sc.querySelectorAll(".rim")), pool = one(".pool"), moon = one(".moon-pic"), cloud = one(".cloud"), lit = one(".lit"), bks = [].slice.call(sc.querySelectorAll(".bk"));
  var parts = [post, gr, gr.firstElementChild, fl, fl.firstElementChild, pool, moon, cloud, lit].concat(rims, bks);

  function wanted() { return low.matches && root.classList.contains("has-motion") && !root.classList.contains("motion-off") && !root.classList.contains("photos-off"); }
  function show(n) {
    if (n === now) return;
    now = n; sec.setAttribute("data-rule", n);
    rules.forEach(function (li, i) { var b = li.querySelector("button"); if (b) { if (i + 1 === n) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); } });
  }
  /* ---------- the light. `shown` runs after the scroll and comes to rest on it, so a turn of a wheel is a movement and not a jump ---------- */
  var aim = 0, shown = -1;
  function seg(v, from, to) { v = Math.min(1, Math.max(0, (v - from) / (to - from))); return v * v * (3 - 2 * v) * .6 + v * .4; }
  function over(e, axis, t) { var at = 62.5 - 100 * t; e.style.transform = axis + "(" + at.toFixed(3) + "%)"; e.firstElementChild.style.transform = axis + "(" + (-1.6 * at).toFixed(3) + "%)"; }
  function see(e, yes) { var v = yes ? "" : "hidden"; if (e.style.visibility !== v) e.style.visibility = v; }
  /* t: below 0 the section is coming in and the street lamp warms up, 0..1 is the way through it */
  function paint(t) {
    var climb = seg(t, .08, .72), up = seg(t, .54, .80), him = seg(t, .86, .97);
    post.style.opacity = (.12 + .88 * seg(t, -.24, .06)).toFixed(3);
    over(gr, "translateX", seg(t, -.02, .40));
    over(fl, "translateY", climb);
    moon.style.opacity = up.toFixed(3); cloud.style.transform = "translateX(" + (-46 * seg(t, .5, .9)).toFixed(2) + "%)"; cloud.style.opacity = up.toFixed(3);
    rims.forEach(function (r) { r.style.opacity = (.8 * seg(t, .62, .84)).toFixed(3); });
    lit.style.opacity = (.03 + .04 * climb + .93 * him).toFixed(3);      // he stands before the light: a dark figure until the last steps of the way
    pool.style.opacity = him.toFixed(3);
    bks.forEach(function (b) { b.style.transform = "scale(" + (1.03 - .03 * Math.max(0, t)).toFixed(4) + ")"; });
    /* a layer nobody can see is not drawn: the lamp and the stones lie under the climbing light once it is up */
    see(post, climb < 1); see(gr, climb < 1 && t > -.02); see(fl, climb > 0); see(moon, up > 0); see(cloud, up > 0); see(pool, him > 0); rims.forEach(function (r) { see(r, t > .62); });
  }
  /* without a mouse the lamp goes by itself, a slow eight on the wall behind him; it goes out when the wall is lit */
  function walk(time) {
    stroll = 0; if (!live || !near || hold || !alone.matches || shown > .62 || YK.quality.level >= 2) { if (!live || !near || alone.matches) dark(); return; }
    var a = time / 2600; dark.walk(mid + Math.cos(a) * Math.min(wide, window.innerWidth) * .42, high * (.47 + .085 * Math.sin(2 * a)));
    stroll = requestAnimationFrame(walk);
  }
  function out() { if (!stroll && near && alone.matches) stroll = requestAnimationFrame(walk); }
  function step(time) {
    raf = 0; if (!live) return;
    shown = hold || shown < -.5 ? aim : shown + (aim - shown) * (1 - Math.pow(.86, last ? Math.min(4, (time - last) / 16.7) : 1)); last = time;      // the first picture counts as one step: its time can lie before the scroll that asked for it, and a step below zero would throw the light away from its goal
    if (Math.abs(aim - shown) < .0006) shown = aim;
    paint(shown);
    if (shown !== aim && near) raf = requestAnimationFrame(step);
  }
  function read(jump) {
    if (!live) return;
    out(); var r = sec.getBoundingClientRect(), t = (head - r.top) / way, part = Math.min(1, Math.max(0, t));
    show(hold || Math.min(3, 1 + Math.floor(part * 3)));
    aim = hold ? [0, .2, .58, 1][hold] : Math.max(-.3, Math.min(1, t));
    melt.style.setProperty("--up", Math.min(0, r.top - head).toFixed(0) + "px"); melt.style.setProperty("--dn", Math.max(0, r.bottom - head - stage.offsetHeight).toFixed(0) + "px");
    if (jump === true) { shown = aim; paint(aim); } else if (!raf) { if (shown === aim) return; last = 0; raf = requestAnimationFrame(step); }
  }
  function ask() { if (near && live) read(); }
  function measure() {
    head = parseFloat(getComputedStyle(stage).top) || 0; way = Math.max(1, sec.offsetHeight - stage.offsetHeight); wide = sc.offsetWidth; high = sc.offsetHeight; mid = window.innerWidth / 2 - sc.offsetLeft;      // the middle of the window in the photo
    list.style.setProperty("--th", Math.max.apply(0, rules.map(function (li) { return li.querySelector("p").offsetHeight; })) + "px");
  }
  function go(i) { window.scrollTo({ top: window.scrollY + sec.getBoundingClientRect().top - head + way * [.17, .5, .97][i], behavior: YK.motionOn() ? "smooth" : "instant" }); }

  /* the titles are buttons only while they lead somewhere */
  function set() {
    var on = wanted();
    if (on !== live) {
      live = on;
      rules.forEach(function (li, i) {
        var h = li.querySelector("h3"), text = h.textContent;
        if (!on) { h.textContent = text; return; }
        var b = document.createElement("button"); b.type = "button"; b.textContent = text; b.addEventListener("click", function () { go(i); });
        h.textContent = ""; h.appendChild(b);
      });
      if (!on) { now = 0; sec.removeAttribute("data-rule"); dark(); shown = -1; parts.forEach(function (e) { e.style.transform = e.style.opacity = e.style.visibility = ""; }); }      // without the way through it the square stands in full light
    }
    if (live) { if (!now) show(hold || 1); measure(); read(true); }
  }

  dark = YK.lamp(stage, sc, [].slice.call(sc.querySelectorAll(".lamp")), function (x, r) { return live && x >= Math.max(r.left, window.innerWidth > 900 ? .3 * window.innerWidth : 0) && x <= r.right; });      // the wide photo lies under the words too: over them no lamp, as over the form of Contact

  stage.setAttribute("data-cursor", "none");      // only the point: the glow round it (shell.css) would lie on him

  set();
  YK.inView(sec, function () { near = true; sec.classList.add("near-by"); read(true); }, function () { near = false; sec.classList.remove("near-by"); read(true); dark(); }, { rootMargin: "10% 0px", threshold: 0 });
  YK.inView(sec, function () { sc.querySelectorAll("img").forEach(function (i) { i.loading = "eager"; }); }, null, { rootMargin: "120% 0px", threshold: 0 });
  window.addEventListener("scroll", ask, { passive: true });
  window.addEventListener("resize", YK.debounce(set, 120));
  YK.onMotion(function () { if (!document.hidden) set(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (live) measure(); });
})();
