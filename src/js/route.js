/* route.js - the line through the projects, the depth of the scenes, the project that opens in place.
   The line swings from every scene to the door of the next one; its bright copy lies in a box that slides open, so scrolling moves layers and paints nothing.
   When the light of the line reaches a door it breaks into grains (YK.grains of live.js) and the scene gets its colour: class "lit" and the event "lit".
   ?project=<slug> opens a project; back in the browser, Esc, the button and a press outside close it. */
(function () {
  "use strict";
  var EASE = "cubic-bezier(.23,1,.32,1)", root = document.documentElement;
  function all(sel, el) { return [].slice.call((el || document).querySelectorAll(sel)); }

  /* ---------- one listener for everything that follows the scroll ---------- */
  var follow = [], asked = 0;
  function tick() { asked = 0; follow.forEach(function (fn) { fn(); }); }
  function wake() { if (!asked) asked = requestAnimationFrame(tick); }
  window.addEventListener("scroll", wake, { passive: true });

  /* ---------- the line ---------- */
  (function () {
    var route = document.querySelector(".route"), rt = route && route.querySelector(".rt"); if (!rt) return;
    var NS = "http://www.w3.org/2000/svg", arts = all(".p", route), wide = window.matchMedia("(min-width: 1101px)");
    var scenes = arts.map(function (a) { return a.querySelector(".sce"); });
    function line() { var s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path"); s.appendChild(p); return s; }
    var faint = line(), cut = document.createElement("div"), bright = line(), lamp = document.createElement("i");
    cut.className = "rt-cut"; lamp.className = "rt-light"; cut.appendChild(bright); rt.appendChild(faint); rt.appendChild(cut); rt.appendChild(lamp);
    var parts = [], ends = [], doors = [], H = 0, last = 0, y = 0, goal = 0, raf = 0, near = false, then = 0;

    /* the pieces of the line, from an end of a scene to the next door: a swing in the free space between two projects, then straight on, and into a door at the side with a small bend */
    function way(a, b, start, bend, side) {
      var r = side ? Math.min(44, b[1] - bend) : 0, x = b[0] + side * 46, end = b[1] - r, c = [], h = (bend - start) * .55;
      if (Math.abs(x - a[0]) > 1) { if (start > a[1]) c.push([a, a, [a[0], start], [a[0], start]]); c.push([[a[0], start], [a[0], start + h], [x, bend - h], [x, bend]]); } else bend = a[1];
      if (end > bend) c.push([[x, bend], [x, bend], [x, end], [x, end]]);
      if (side) c.push([[x, end], [x, b[1]], [b[0] + side * 20, b[1]], b]);
      return c;
    }
    function build() {
      var box = route.getBoundingClientRect(), W = box.width; H = box.height;
      function mid(e) { var r = e.getBoundingClientRect(); return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2]; }
      function rect(e) { var r = e.getBoundingClientRect(); return { l: r.left - box.left, t: r.top - box.top, b: r.bottom - box.top, w: r.width, h: r.height }; }
      var from = mid(route.querySelector(".rt-word .rt-dot")), stop = mid(route.querySelector(".rt-end .rt-dot")), film = scenes[1], was = film.style.scale, low = from[1]; film.style.scale = "";
      parts = []; ends = []; doors = [];
      arts.forEach(function (a, i) {
        var d = mid(a.querySelector(".disc")), s = rect(scenes[i]), c = rect(a.querySelector(".p-copy")), side = 0, door = d;
        if (wide.matches) { side = i === 0 || i === 2 ? -1 : i === 3 ? 1 : 0; parts.push(way(from, d, low, i ? Math.min(c.t, s.t, d[1]) - (side ? 0 : 8) : from[1], side)); from = [mid(a.querySelector(".rt-out"))[0], s.b]; low = rect(a).b; }
        else { door = [d[0], s.t]; parts.push([[from, from, d, d], [d, d, door, door]]); from = [d[0], s.b]; }
        ends.push(d[1]); doors.push(door[1]);
        scenes[i].style.setProperty("--fx", Math.round(door[0] - s.l) + "px"); scenes[i].style.setProperty("--fy", Math.round(door[1] - s.t) + "px");
      });
      parts.push(way(from, stop, from[1], stop[1], 0)); last = stop[1]; film.style.scale = was;
      var path = parts.map(function (p) { return "M" + p[0][0].map(Math.round).join(" ") + p.map(function (c) { return "C" + [c[1], c[2], c[3]].map(function (q) { return q.map(function (v) { return Math.round(v * 10) / 10; }).join(" "); }).join(" "); }).join(""); }).join("");
      [faint, bright].forEach(function (s) { s.setAttribute("width", W); s.setAttribute("height", H); s.firstChild.setAttribute("d", path); });
      /* where the line is at every height: the light follows this table */
      parts = parts.map(function (p) {
        var xs = []; p.forEach(function (c) { for (var k = 0; k <= 30; k++) { var t = k / 30, u = 1 - t, m = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; xs.push([m[0] * c[0][1] + m[1] * c[1][1] + m[2] * c[2][1] + m[3] * c[3][1], m[0] * c[0][0] + m[1] * c[1][0] + m[2] * c[2][0] + m[3] * c[3][0]]); } }); return xs;
      });
      aim(); y = goal; draw(true);
    }
    function at(xs, v) {
      var lo = 0, hi = xs.length - 1; if (v <= xs[0][0]) return xs[0][1]; if (v >= xs[hi][0]) return xs[hi][1];
      while (hi - lo > 1) { var m = (lo + hi) >> 1; if (xs[m][0] <= v) lo = m; else hi = m; }
      var a = xs[lo], b = xs[hi]; return b[0] === a[0] ? a[1] : a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0]);
    }
    function aim() {
      goal = YK.reduce.matches || root.classList.contains("motion-off") ? last : Math.max(parts[0][0][0] || parts[0][0][1], Math.min(last, window.innerHeight * .62 - route.getBoundingClientRect().top));
    }
    function light(i, still) {                                // the light has come to the door of a scene: once, and it stays on
      var s = scenes[i]; if (s.classList.contains("lit")) return;
      var r = s.getBoundingClientRect(), seen = !still && YK.motionOn() && r.bottom > 0 && r.top < window.innerHeight;
      if (seen) YK.grains(s).burst(parseFloat(s.style.getPropertyValue("--fx")), parseFloat(s.style.getPropertyValue("--fy"))); else s.classList.add("full");
      s.classList.add("lit"); s.dispatchEvent(new Event("lit"));
      if (seen) setTimeout(function () { s.classList.add("full"); }, 900);
    }
    function draw(still) {
      cut.style.transform = "translateY(" + (y - H).toFixed(1) + "px)"; bright.style.transform = "translateY(" + (H - y).toFixed(1) + "px)";
      var k = 0; while (k < parts.length - 1 && y >= parts[k][parts[k].length - 1][0]) k++;
      var p = parts[k], inside = y < p[0][0];                 // between a door and the way out the light is in the scene
      rt.classList.toggle("inside", inside && k > 0); rt.classList.toggle("done", y > last - 2);
      if (!inside) lamp.style.transform = "translate(" + at(p, y).toFixed(1) + "px," + y.toFixed(1) + "px)";
      arts.forEach(function (a, i) { a.classList.toggle("on", y >= ends[i] - 2); if (y >= doors[i] - 2) light(i, still === true && !YK.motionOn()); });
    }
    function step(t) {
      raf = 0; y += (goal - y) * (1 - Math.exp(-Math.min(120, then ? t - then : 16) / 90)); then = t; if (Math.abs(goal - y) < .4) y = goal;
      draw(); if (y !== goal && !document.hidden) raf = requestAnimationFrame(step);
    }
    function go() {
      if (!parts.length || !near) return;
      aim(); if (!YK.motionOn()) { y = goal; draw(); } else if (y !== goal && !raf) { then = 0; raf = requestAnimationFrame(step); }
    }
    route.classList.add("goes"); build(); follow.push(go);
    YK.inView(route, function () { near = true; go(); }, function () { aim(); y = goal; draw(); near = false; }, { rootMargin: "200px 0px" });
    YK.onMotion(function () { if (!document.hidden) { aim(); y = goal; draw(); } });
    var again = YK.debounce(function () { if (!document.querySelector(".pj[open]")) build(); }, 60);
    if ("ResizeObserver" in window) new ResizeObserver(again).observe(route); else window.addEventListener("resize", again);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);
  })();

  /* ---------- depth: things in the scenes move a little slower or faster than the page, the film grows, the strip of the video slides against the scroll.
     Places are measured when the page changes its size, a scroll only counts and moves layers ---------- */
  (function () {
    var film = document.querySelector(".film"), strip = document.querySelector(".movie"), track = strip && strip.querySelector(".mo-track"); if (!film || !strip) return;
    var deep = all("[data-deep]").map(function (e) { return { e: e, by: +e.dataset.deep, of: e.closest(".sce") }; }), boxes = [], long = 0, on = false, s = 0, raf = 0, then = 0;
    function place(e) { var r = e.getBoundingClientRect(); return [r.top + window.scrollY, r.height]; }
    function clamp(v) { return Math.max(0, Math.min(1, v)); }
    function measure() {
      on = YK.motionOn(); strip.classList.toggle("slides", !(YK.reduce.matches || root.classList.contains("motion-off")));
      film.style.scale = ""; boxes = deep.map(function (d) { return place(d.of); }).concat([place(film), place(strip)]); long = Math.max(0, track.offsetWidth - strip.clientWidth);
      s = window.scrollY; draw();
    }
    function draw() {
      var h = window.innerHeight, off = YK.reduce.matches || root.classList.contains("motion-off");
      deep.forEach(function (d, i) { var b = boxes[i], p = (b[0] + b[1] / 2 - s - h / 2) / h; if (Math.abs(p) < 1.2) d.e.style.translate = off ? "" : "0 " + (Math.max(-1, Math.min(1, p)) * d.by).toFixed(1) + "px"; });
      var f = boxes[deep.length], m = boxes[deep.length + 1], g = clamp((h - (f[0] - s)) / (h * .55));
      if (g < 1 && !off) film.style.scale = (.86 + .14 * g).toFixed(4); else if (film.style.scale) film.style.scale = "";
      /* it starts when the light is at its door. The first 30 % of the way the strip stands still and its sentence is spoken (26.12: it slid off from the first pixel, on a phone no more than two lit words were ever seen whole), then it sets off gently */
      var from = Math.min(h * .92, h * .62 + m[1] / 2), q = clamp((from - (m[0] + m[1] / 2 - s)) / (from - h * .26)), go = clamp((q - .3) / .7); go = go < .2 ? go * go / .36 : (go - .1) / .9;
      track.style.transform = off ? "" : "translateX(" + (-go * long).toFixed(1) + "px)";
      if (YK.strip) YK.strip(off ? 1 : clamp(q / .26), off ? 1 : go);
    }
    function step(t) {
      raf = 0; var to = window.scrollY; s += (to - s) * (1 - Math.exp(-Math.min(120, then ? t - then : 16) / 70)); then = t; if (Math.abs(to - s) < .4) s = to;
      draw(); if (s !== to && !document.hidden) raf = requestAnimationFrame(step);
    }
    function close() { var a = boxes[0], z = boxes[boxes.length - 1], h = window.innerHeight; return window.scrollY + 2 * h > a[0] && window.scrollY - h < z[0] + z[1]; }
    measure();
    follow.push(function () { if (YK.reduce.matches || root.classList.contains("motion-off")) return; if (!close()) { s = window.scrollY; return; } if (!raf) { then = 0; raf = requestAnimationFrame(step); } });
    YK.onMotion(function () { if (!document.hidden) measure(); });
    var again = YK.debounce(measure, 80);
    if ("ResizeObserver" in window) { var ro = new ResizeObserver(again); ro.observe(document.body); } window.addEventListener("resize", again);
  })();

  /* ---------- the project that opens ---------- */
  var pj = document.querySelector(".pj"); if (!pj || !pj.showModal) return;
  var back = pj.querySelector(".pj-back"), skin = pj.querySelector(".pj-skin"), box = pj.querySelector(".pj-box"), title = pj.querySelector("h2"), one = pj.querySelector(".pj-one"), pic = pj.querySelector(".pj-pic"), inner = pj.querySelector(".pj-in"), x = pj.querySelector(".pj-x");
  var say = pj.dataset, now = null, runs = [], pushed = false, fly = null, small = window.matchMedia("(max-width: 600px)");

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function text(e) { return e ? e.textContent.trim() : ""; }
  function linkOf(slug) { return document.querySelector('.p-open[data-open="' + slug + '"]') || (YK.listRow && YK.listRow(slug) || document.createElement("i")).querySelector("a"); }

  function cover(card) {                                      // the large picture on top is the project's own one: the row of the list has it, the five cards carry it in a <template>
    var t = card && card.querySelector("template"), img = card && (t ? t.content : card).querySelector(".mini img, img");
    pic.textContent = ""; pic.sc = null; pic.hidden = !img; if (!img) return;
    var row = img.currentSrc; img = document.importNode(img, true); if (row) img.style.background = 'url("' + row + '") center / cover';      // the picture of the row stands there until the large one has come
    img.alt = img.alt || ""; img.loading = "eager"; img.sizes = "(min-width: 1201px) 1072px, 92vw"; pic.appendChild(img);
  }
  function fill(html, slug, href) {                           // the page of the project, told shorter: what it is, the picture, what it does, the numbers, how it works, the way on
    var doc = new DOMParser().parseFromString(html, "text/html"), three = all(".c-three > div p", doc), steps = all(".flow > li", doc), nums = all(".c-nums dl > div", doc), links = all(".c-links a, .c-more a", doc), stack = doc.querySelector(".c-facts > div:nth-child(4) dd");
    if (now !== slug) return;
    one.textContent = text(doc.querySelector(".c-lead")) || one.textContent;
    var tpl = doc.querySelector("template[data-scene]");
    var f = document.createDocumentFragment(), two = el("div", nums.length ? "pj-two" : "pj-two none"), left = el("div"), dl = el("dl", "pj-num");
    [[say.task, three[0]], [say.result, three[2]]].forEach(function (s) { var d = el("div"); d.appendChild(el("h3", "", s[0])); d.appendChild(el("p", "", text(s[1]))); left.appendChild(d); });
    nums.slice(0, 3).forEach(function (n) { var d = el("div"); d.appendChild(el("dt", "", text(n.querySelector("dt")))); d.appendChild(el("dd", "", text(n.querySelector("dd span")))); dl.appendChild(d); });
    two.appendChild(left); if (nums.length) two.appendChild(dl); f.appendChild(two);
    if (steps.length) {
      var flow = el("div", "pj-flow"), ol = el("ol"); ol.style.setProperty("--n", steps.length);
      flow.appendChild(el("h3", "", say.flow));
      steps.forEach(function (s) { var li = el("li"); li.appendChild(el("h4", "", text(s.querySelector("h3")))); all("p", s).forEach(function (p) { li.appendChild(el("p", p.className, text(p))); }); ol.appendChild(li); });
      flow.appendChild(ol); f.appendChild(flow);
    }
    var fig = el("div", "pj-fig"), foot = el("div", "pj-foot"), built = el("div"), ls = el("div", "pj-links");
    f.appendChild(fig);
    built.appendChild(el("h3", "", say.built)); built.appendChild(el("p", "", text(three[1]))); if (stack) built.appendChild(el("p", "pj-stack", text(stack)));
    links.sort(function (a, b) { return !!a.querySelector("img") - !!b.querySelector("img"); }).forEach(function (a, i) {
      var mark = a.querySelector("img") && document.querySelector(".p-store .mark");      // the card has the mark for both themes
      a = document.importNode(mark || a, true); a.className = a.querySelector("img") ? "mark is-mark" : i ? "link" : "btn btn-light"; ls.appendChild(a);
    });
    var page = el("a", links.length ? "link" : "btn btn-line", say.page); page.href = href; ls.insertBefore(page, ls.querySelector(".is-mark"));
    foot.appendChild(built); foot.appendChild(ls); f.appendChild(foot);
    inner.textContent = ""; inner.appendChild(f); inner.removeAttribute("aria-busy");
    YK.figure(doc, fig).then(function (b) {
      all(".ex-pic", b.shadowRoot).forEach(function (p) { var i = p.querySelector("img, video"), w = i && i.getAttribute("width"), h = i && i.getAttribute("height"); if (w && h) p.style.maxWidth = Math.round(600 * w / h) + "px"; });      // a tall picture is seen whole
      all("video", b.shadowRoot).forEach(function (v) { v.src = v.dataset.src; YK.inView(v, function () { if (YK.motionOn()) { var p = v.play(); if (p) p.catch(function () {}); } }, function () { v.pause(); }); });
    }, function () { fig.remove(); });
    if (tpl && !pic.hidden) setTimeout(function () { if (now === slug && !closing) YK.scene(pic, tpl); }, 1100);      // its one movement, when the panel stands
    if (YK.motionOn() && inner.animate) {
      two.animate([{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: EASE });
      all(".pj-flow li", inner).forEach(function (li, i) { li.animate([{ opacity: .15 }, { opacity: 1 }], { duration: 360, delay: 500 + i * 190, fill: "backwards" }); });
    }
  }

  function places(link) {                                     // from the card on the page to the panel
    var card = link.closest("[data-card]"), name = card.querySelector("h3, b"), c = card.getBoundingClientRect(), pad = card.matches("li") ? 0 : small.matches ? 10 : 24, s = skin.getBoundingClientRect(), t = title.getBoundingClientRect(), n = name.getBoundingClientRect();
    if (!c.width || c.bottom < 0 || c.top > window.innerHeight) c = null;      // the card is not on the screen: the panel comes out of its own middle
    return { card: card, seen: !!c, skin: c ? "translate(" + (c.left - pad - s.left) + "px," + (c.top - pad - s.top) + "px) scale(" + (c.width + 2 * pad) / s.width + "," + (c.height + 2 * pad) / s.height + ")" : "translate(" + s.width * .03 + "px," + s.height * .03 + "px) scale(.94)",
      name: "translate(" + (n.left - t.left) + "px," + (n.top - t.top) + "px) scale(" + parseFloat(getComputedStyle(name).fontSize) / parseFloat(getComputedStyle(title).fontSize) + ")" };
  }
  function lock(on) {
    var bar = window.innerWidth - root.clientWidth;
    if (on) { root.style.setProperty("scrollbar-gutter", bar > 0 ? "stable" : ""); root.style.overflow = "hidden"; } else { root.style.overflow = ""; root.style.removeProperty("scrollbar-gutter"); }
  }
  function stage(card) { return card.closest(".route, .list .shell"); }
  function stepBack(card, on) {
    var s = stage(card); if (!s || small.matches || !YK.motionOn() && on) return;
    if (on) { var r = s.getBoundingClientRect(); s.style.transformOrigin = "50% " + (window.innerHeight / 2 - r.top) + "px"; s.classList.add("stood-back"); s.getBoundingClientRect(); s.classList.add("stands-back"); }
    else { s.classList.remove("stands-back"); setTimeout(function () { if (!pj.open) { s.classList.remove("stood-back"); s.style.transformOrigin = ""; } }, 420); }
  }

  var from = null;
  function open(slug, link, still) {
    if (now === slug && !closing) return;
    if (closing) finish();
    now = slug; from = link;
    var card = link.closest("[data-card]"), name = card.querySelector("h3, b");
    title.textContent = name.textContent; one.textContent = text(card.querySelector(".one, .say")); cover(card); inner.textContent = ""; inner.setAttribute("aria-busy", "true"); inner.appendChild(el("p", "", say.wait));
    lock(true); pj.showModal(); box.scrollTop = 0; x.focus({ preventScroll: true });
    YK.page(link.href).then(function (html) { fill(html, slug, link.href); }, function () { if (now === slug) location.href = link.href; });
    var at = places(link);
    if (at.seen) card.classList.add("out");
    if (still || !YK.motionOn() || !skin.animate) return;
    grow(at, 520); stepBack(card, true);
  }
  function grow(at, ms) {
    var o = { duration: ms, easing: EASE, fill: "both" };
    runs = [back.animate([{ opacity: 0 }, { opacity: 1 }], o), skin.animate([{ transform: at.skin, opacity: at.seen ? 1 : 0 }, { transform: "none", opacity: 1 }], o), box.animate([{ opacity: 0 }, { opacity: 0, offset: .86 }, { opacity: 1 }], o)];
    if (at.seen) {                                            // the name goes the whole way itself
      var t = title.getBoundingClientRect(), cs = getComputedStyle(title);
      fly = el("p", "pj-fly", title.textContent); fly.style.cssText = "left:" + t.left + "px;top:" + t.top + "px;font-size:" + cs.fontSize + (t.height > parseFloat(cs.fontSize) * 1.6 ? ";white-space:normal;text-wrap:balance;width:" + t.width + "px" : ""); pj.appendChild(fly); title.style.opacity = 0;
      runs.push(fly.animate([{ transform: at.name }, { transform: "none" }], o));
    }
    runs[1].onfinish = function () { if (closing) finish(); else land(); };
  }
  function land() { if (fly) fly.remove(); fly = null; title.style.opacity = ""; runs.forEach(function (a) { a.cancel(); }); runs = []; }

  var closing = false;
  function finish() {
    closing = false; land(); lock(false); if (pj.open) pj.close();
    all("[data-card].out").forEach(function (c) { c.classList.remove("out"); });
    box.style.transform = skin.style.transform = "";
    inner.textContent = ""; YK.sceneEnd(pic); cover(); now = null;
    if (from) from.focus({ preventScroll: true });
  }
  function shut(way) {                                        // way: how far a pull has already moved the sheet
    if (!now || closing) return;
    closing = true;
    var card = from.closest("[data-card]"); stepBack(card, false);
    if (!YK.motionOn() || !skin.animate) { finish(); return; }
    var gone = now; setTimeout(function () { if (closing && now === gone) finish(); }, 1200);      // the page never stays locked, even if the end of the movement is not told
    if (runs.length) { runs.forEach(function (a) { a.updatePlaybackRate ? a.updatePlaybackRate(-1.4) : a.reverse(); }); return; }      // still growing: it turns round where it is
    if (way) {
      var h = window.innerHeight, o = { duration: 260, easing: "cubic-bezier(.4,0,.7,.4)", fill: "both" };
      runs = [back.animate([{ opacity: 0 }], o)].concat([skin, box].map(function (e) { return e.animate([{ transform: "translateY(" + way + "px)" }, { transform: "translateY(" + h + "px)" }], o); }));
      runs[1].onfinish = finish; return;
    }
    if (box.scrollTop > 40) { title.style.opacity = 0; }
    var at = places(from), seen = at.seen && box.scrollTop <= 40;
    grow({ card: at.card, seen: seen, skin: at.skin, name: at.name }, 380);
    if (!seen) title.style.opacity = "";
    runs.forEach(function (a) { a.currentTime = 380; a.playbackRate = -1; a.play(); });
  }

  /* ---------- the address ---------- */
  function address(slug) { var u = new URL(location.href); if (slug) u.searchParams.set("project", slug); else u.searchParams.delete("project"); return u.pathname + u.search + u.hash; }
  function leave(way) {                                       // every way out goes through the history, so back and forward stay right
    if (!now || closing) return;
    shut(way);
    if (pushed) { pushed = false; away = performance.now(); history.back(); } else history.replaceState(history.state, "", address(""));
  }
  var away = 0, next = null;                                  // away: since when the step back is on its way. What is pressed before it has arrived opens right after it, or the step back would close it again
  function enter(link) {
    if (away && performance.now() - away < 1500) { next = link; return; }
    away = 0; open(link.dataset.open, link); if (now) { history.pushState({ project: now }, "", address(now)); pushed = true; }
  }
  window.addEventListener("popstate", function () {
    var slug = new URLSearchParams(location.search).get("project"), link = slug && linkOf(slug), then = next; away = 0; next = null;
    if (link && slug !== now) { pushed = !!(history.state && history.state.project); open(slug, link); } else if (!slug && now && !closing) { pushed = false; shut(); }
    if (then && !slug) enter(then);
  });

  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !e.target.closest) return;
    var link = e.target.closest("a[data-open]");
    if (!link && !e.target.closest("a, button") && String(getSelection()) === "") { var card = e.target.closest(".p-copy, .deal, .exam, .movie"); link = card && card.closest(".p").querySelector(".p-open"); }      // the whole card is pressed, its text can still be selected
    if (link) { e.preventDefault(); enter(link); }
  });
  ["pointerover", "focusin", "touchstart"].forEach(function (n) { document.addEventListener(n, function (e) { var c = e.target.closest && e.target.closest("[data-card]"), a = c && (c.querySelector("a[data-open]")); if (a) YK.page(a.href).catch(function () {}); }, { passive: true }); });
  x.addEventListener("click", function () { leave(); });
  back.addEventListener("click", function () { leave(); });
  pj.addEventListener("cancel", function (e) { e.preventDefault(); leave(); });
  pj.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); leave(); } });
  pj.addEventListener("close", function () { if (now && !closing && !pj.open) {      // told late: a panel that is open again by then has nothing to do with it
    stepBack(from.closest("[data-card]"), false); finish(); } });
  YK.onMotion(function (yes) { if (!yes) YK.sceneEnd(pic); if (!yes && runs.length) { if (closing) finish(); else land(); } });

  /* ---------- the phone: pull the sheet down ---------- */
  var y0 = 0, pull = 0, t0 = 0, drag = false;
  function move(v) { box.style.transform = skin.style.transform = v ? "translateY(" + v + "px)" : ""; back.style.opacity = v ? Math.max(.2, 1 - v / window.innerHeight) : ""; }
  box.addEventListener("touchstart", function (e) { drag = small.matches && e.touches.length === 1 && !runs.length && box.scrollTop <= 0; y0 = e.touches[0].clientY; t0 = e.timeStamp; pull = 0; }, { passive: true });
  box.addEventListener("touchmove", function (e) {
    if (!drag) return;
    var by = e.touches[0].clientY - y0;
    if (by <= 0 && !pull) { if (by < -6) drag = false; return; }
    e.preventDefault(); pull = Math.max(0, by); move(pull);
  }, { passive: false });
  function drop(e) {
    if (!drag) return; drag = false;
    var way = pull; pull = 0; if (!way) return;
    if (way > 120 || way > 36 && way / (e.timeStamp - t0) > .6) { move(0); leave(way); return; }
    move(0); if (YK.motionOn()) [skin, box].forEach(function (s) { s.animate([{ transform: "translateY(" + way + "px)" }, { transform: "none" }], { duration: 260, easing: EASE }); });
  }
  box.addEventListener("touchend", drop); box.addEventListener("touchcancel", drop);

  var first = YK.params.get("project"), link = first && linkOf(first);
  if (link) { link.closest("[data-card]").scrollIntoView({ block: "center", behavior: "instant" }); open(first, link, true); }
})();
