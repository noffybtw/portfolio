/* list.js - more projects: the filter (always there; one of its groups opens the whole list), the six rows that become all, the picture that follows the row, and the one movement of every picture.
   YK.scene(box) plays the drawing over the photograph in box (.mini, .c-pic > div, any box with the picture), YK.sceneEnd(box) lets it go.
   ?list=<slug> opens the whole list at that row (the project pages lead back this way). */
(function () {
  "use strict";
  var EASE = "cubic-bezier(.23,1,.32,1)";
  function all(sel, el) { return [].slice.call((el || document).querySelectorAll(sel)); }

  /* ---------- the drawing: it lies in the page of its project as <template data-scene>, starts and ends as the photograph under it ---------- */
  YK.scene = function (box, tpl) {
    if (!YK.motionOn() || !box.animate || !box.clientWidth || box.closest(".went")) return;      // went: the picture is in the window that is open
    var sc = box.sc, pc;
    if (!sc) {
      if (!tpl) return;
      sc = box.sc = document.createElement("div"); sc.className = "pic-sc"; sc.setAttribute("aria-hidden", "true");
      sc.attachShadow({ mode: "open" }).appendChild(document.importNode(tpl.content, true)); box.appendChild(sc);
      sc.ready = Promise.all(all("img", sc.shadowRoot).map(function (i) { return i.decode(); }));
    }
    pc = sc.shadowRoot.querySelector(".pc");
    if (sc.runs && !sc.runs.back) return;
    var run = sc.runs = {};
    sc.ready.then(function () {
      if (sc.runs !== run || !YK.motionOn()) return;
      pc.style.transform = "scale(" + box.clientWidth / 1280 + ")";
      pc.classList.remove("play"); pc.getBoundingClientRect(); sc.classList.add("on"); pc.classList.add("play");
      var ends = pc.getAnimations({ subtree: true }).filter(function (a) { return a.effect.getComputedTiming().endTime < Infinity; });
      function end() { if (sc.runs === run) YK.sceneEnd(box); }
      if (ends.length) Promise.all(ends.map(function (a) { return a.finished; })).then(end, end);
    }, function () { if (sc.runs === run) sc.runs = null; });
  };
  YK.sceneEnd = function (box) {                              // back to the photograph; the drawing is set back when it is out of sight
    var sc = box.sc; if (!sc || !sc.runs) return;
    var pc = sc.shadowRoot.querySelector(".pc"), page = pc.querySelector(".glide"), back = { back: 1 }; sc.runs = null;
    function gone() { sc.classList.remove("on"); setTimeout(function () { if (!sc.runs) pc.classList.remove("play"); }, YK.motionOn() ? 360 : 0); }
    if (!page || !YK.motionOn()) { gone(); return; }
    sc.runs = back;                                           // a page that was scrolling rolls back to its top first: two half pages are never seen through each other
    page.animate([{ transform: getComputedStyle(page).transform }, { transform: "none" }], { duration: 640, easing: EASE }).onfinish = function () { if (sc.runs === back) { sc.runs = null; gone(); } };
  };
  var pages = {};                                             // the page of a project, fetched once. Made here and not in live.js: a row can ask for it before that part has started
  YK.page = function (url) {
    return pages[url] = pages[url] || fetch(url).then(function (r) { if (!r.ok) throw r.status; return r.text(); }).catch(function (e) { delete pages[url]; throw e; });
  };
  function sceneOf(li) {                                      // the drawing of a row, from the page of the project, fetched once
    return li.scene = li.scene || YK.page(li.firstElementChild.href).then(function (html) { return new DOMParser().parseFromString(html, "text/html").querySelector("template[data-scene]"); }).catch(function () { li.scene = null; });
  }

  var list = document.querySelector(".list"); if (!list) return;
  var rows = all(".rows li", list), more = list.querySelector(".more"), live = list.querySelector("[aria-live]"), buttons = all(".filters button", list);
  var extra = rows.filter(function (li) { return li.hasAttribute("data-more"); }), mouse = window.matchMedia("(min-width: 1001px) and (hover: hover) and (pointer: fine)");
  function shown() { return rows.filter(function (li) { return li.offsetParent; }); }

  /* ---------- filter, all, fewer ---------- */
  function enter(items) {                                     // new rows come in one after the other under the ones that stay
    if (!YK.motionOn() || !list.animate) return;
    items.forEach(function (li, i) { li.animate([{ opacity: 0, transform: "translateY(28px)" }, { opacity: 1, transform: "none" }], { duration: 560, delay: Math.min(i, 7) * 45, easing: EASE, fill: "backwards" }); });
  }
  function filter(id) {
    var was = shown().map(function (li) { return [li, li.getBoundingClientRect()]; }), stayed = [];
    buttons.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.filter === id ? "true" : "false"); });
    rows.forEach(function (li) { li.hidden = id !== "all" && li.dataset.group !== id; });
    was.forEach(function (w) {                                // a row that stays glides to its new place
      var li = w[0], r; if (li.hidden) return;
      stayed.push(li); r = li.getBoundingClientRect();
      var x = w[1].left - r.left, y = Math.max(-500, Math.min(500, w[1].top - r.top));
      if ((x || y) && YK.motionOn() && li.animate) li.animate([{ transform: "translate(" + x + "px," + y + "px)" }, { transform: "none" }], { duration: 560, easing: EASE });
    });
    enter(shown().filter(function (li) { return stayed.indexOf(li) < 0; }));
  }
  function reveal(b) {                                        // on a phone the filters are one line that scrolls: the pressed one comes out from under the soft edge
    var bar = b.parentNode; if (bar.scrollWidth <= bar.clientWidth) return;
    var r = b.getBoundingClientRect(), box = bar.getBoundingClientRect(), edge = parseFloat(getComputedStyle(bar).paddingLeft);
    var by = r.left < box.left + edge ? r.left - box.left - edge : Math.max(0, r.right - box.right + 48);
    if (by) bar.scrollBy({ left: by, behavior: YK.motionOn() ? "smooth" : "auto" });
  }
  function open(on) {
    list.classList.toggle("open", on); more.setAttribute("aria-expanded", on ? "true" : "false");
    more.textContent = more.getAttribute(on ? "data-fewer-t" : "data-more-t");
  }
  more.addEventListener("click", function () {
    if (list.classList.contains("open")) {
      filter("all"); open(false); live.textContent = "";
      list.scrollIntoView({ block: "start", behavior: "instant" }); pick(shown()[0], 1);
      return;
    }
    open(true); enter(extra);
    extra[0].firstElementChild.focus({ preventScroll: true });
  });
  buttons.forEach(function (b) {
    b.addEventListener("click", function () { reveal(b); if (b.dataset.filter !== "all") open(true); filter(b.dataset.filter); live.textContent = live.dataset.shown + " " + shown().length; pick(shown()[0], 1); });
  });

  /* a row comes in when its upper edge comes into sight, one after the other; nothing is hidden before, so nothing can stay hidden */
  var queue = 0, last = 0;
  if ("IntersectionObserver" in window && !YK.comes) (function () {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        if (!YK.motionOn() || !e.target.animate || e.boundingClientRect.top < window.innerHeight * .6) return;
        var t = performance.now(); queue = t - last > 90 ? 0 : queue + 1; last = t;
        e.target.animate([{ opacity: 0, transform: "translateY(34px)" }, { opacity: 1, transform: "none" }], { duration: 620, delay: Math.min(queue, 6) * 70, easing: EASE, fill: "backwards" });
      });
    });
    rows.forEach(function (li) { if (!li.hasAttribute("data-more")) io.observe(li); });
  })();

  /* ---------- the picture beside the list ---------- */
  var lk = list.querySelector(".lk"), now = null, near = false, rest = 0, turn = 0;
  function layer(li) {
    if (li.big) return li.big;
    var box = li.big = document.createElement("div"), small = li.querySelector("img"), img = small.cloneNode();
    img.removeAttribute("loading"); img.sizes = "(min-width: 1001px) 52vw, 1px";
    box.style.backgroundImage = "url(" + JSON.stringify(small.currentSrc || small.src) + ")";      // the small one is here already, the large one comes over it
    box.appendChild(img); return box;
  }
  function place(li) {                                        // the middle of the picture goes to the middle of the row, as far as the screen lets it
    var room = lk.parentElement.getBoundingClientRect(), r = li.getBoundingClientRect(), h = lk.offsetHeight;
    var low = Math.min(room.height, window.innerHeight - 88 - room.top) - h;      // 88: the button of the assistant stands below the picture, not on it
    lk.style.transform = "translateY(" + Math.round(Math.max(0, Math.min(low, r.top + r.height / 2 - room.top - h / 2))) + "px)";
  }
  function pick(li, side, still) {                            // side: 1 the pointer came from below, -1 from above; still: it has to stand there at once
    if (!li || !mouse.matches) return;
    if (still) { lk.style.transition = "none"; place(li); lk.getBoundingClientRect(); lk.style.transition = ""; }
    place(li); if (li === now) { play(li); return; }
    var old = now, box = layer(li), mine = ++turn; now = li; swapped = performance.now();
    if (old && old.big) YK.sceneEnd(old.big);
    lk.appendChild(box);
    function done() { if (mine === turn) all(".lk > div", list).forEach(function (b) { if (b !== box) b.remove(); }); }
    if (still || !old || !near || !YK.motionOn() || !box.animate) { done(); return; }
    box.firstElementChild.animate([{ transform: "translateY(" + side * -62 + "%)" }, { transform: "none" }], { duration: 640, easing: EASE });
    box.animate([{ transform: "translateY(" + side * 100 + "%)" }, { transform: "none" }], { duration: 640, easing: EASE }).onfinish = done;
    play(li);
  }
  /* while nobody points at a row, the picture follows the scrolling: the row nearest the middle of the window; a pointer or the focus on a row in sight goes first */
  var swapped = 0, later = 0, frame = 0;
  function aimed() {
    return shown().filter(function (li) { var a = li.firstElementChild, r = a.getBoundingClientRect(); return (a.classList.contains("fill") || a.matches(":focus-visible")) && r.bottom > 0 && r.top < window.innerHeight; })[0];
  }
  function middle() {
    var mid = window.innerHeight / 2, best, least = Infinity;
    shown().forEach(function (li) { var r = li.getBoundingClientRect(), off = Math.abs(r.top + r.height / 2 - mid); if (off < least) { least = off; best = li; } });
    return best;
  }
  function follow() {
    frame = 0; clearTimeout(later);
    if (!near || !mouse.matches || document.querySelector("dialog[open]")) return;
    var li = aimed() || middle(); if (!li) return;
    var early = now && li !== now ? 140 - (performance.now() - swapped) : 0;      // a fast wheel does not turn every picture it passes
    if (early > 0) { place(li); later = setTimeout(follow, early); }
    else if (li === now) place(li);
    else pick(li, now && rows.indexOf(now) > rows.indexOf(li) ? -1 : 1, !YK.motionOn());
  }
  window.addEventListener("scroll", function () { if (near && !frame) frame = requestAnimationFrame(follow); }, { passive: true });
  function play(li) { sceneOf(li).then(function (tpl) { setTimeout(function () { if (now === li && near && li.at) YK.scene(li.big, tpl); }, 420); }); }
  function side(li, e) { var r = li.getBoundingClientRect(); return e.clientY > r.top + r.height / 2 ? 1 : -1; }
  function from(a, s) {                                       // an empty row takes the side at once, a row that still empties turns round where it is
    if (performance.now() - (a.left || -1e4) < 560) return;
    a.classList.add("set"); a.style.setProperty("--from", s * 101 + "%"); a.getBoundingClientRect(); a.classList.remove("set");
  }
  rows.forEach(function (li) {
    var a = li.firstElementChild;
    li.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse" || !mouse.matches) return;
      var s = side(li, e); from(a, s); a.classList.add("fill"); li.at = true;
      clearTimeout(rest); rest = setTimeout(pick, 60, li, s);
    });
    li.addEventListener("pointerleave", function (e) {
      if (!a.classList.contains("fill")) return;
      clearTimeout(rest); li.at = false; a.left = performance.now(); a.style.setProperty("--from", side(li, e) * 101 + "%"); a.classList.remove("fill");
      if (li.big && li.big.sc && li.big.sc.runs && li.dataset.slug === "etf-landing") YK.sceneEnd(li.big);      // the page that glides on and on stops with the pointer
    });
    li.addEventListener("focusin", function () { if (a.matches(":focus-visible")) { li.at = true; pick(li, now && rows.indexOf(now) > rows.indexOf(li) ? -1 : 1); } });
    li.addEventListener("focusout", function () { li.at = a.classList.contains("fill"); });
    li.addEventListener("touchstart", function () { sceneOf(li); }, { passive: true, once: true });
  });
  lk.addEventListener("click", function () { if (now) now.firstElementChild.click(); });
  lk.addEventListener("pointerenter", function () { if (now) { now.at = true; play(now); } });
  lk.addEventListener("pointerleave", function () { if (now) { now.at = false; if (now.dataset.slug === "etf-landing") YK.sceneEnd(now.big); } });
  YK.inView(list, function () { near = true; follow(); }, function () { near = false; if (now) YK.sceneEnd(now.big); }, { rootMargin: "300px 0px" });
  if (mouse.addEventListener) mouse.addEventListener("change", follow);
  window.addEventListener("resize", YK.debounce(function () { if (now && mouse.matches) place(now); }, 120));

  /* ---------- a finger cannot point: the card that rests in the middle of the screen moves once ---------- */
  if ("IntersectionObserver" in window) (function () {
    var wait = new Map(), saves = navigator.connection && navigator.connection.saveData;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var li = e.target.closest("li"), box = e.target; clearTimeout(wait.get(li));
        if (!e.isIntersecting) { YK.sceneEnd(box); return; }
        if (mouse.matches || saves || li.once) return;
        wait.set(li, setTimeout(function () { sceneOf(li).then(function (tpl) { if (!YK.motionOn()) return; li.once = true; YK.scene(box, tpl); }); }, 500));
      });
    }, { threshold: 1, rootMargin: "-12% 0px -12% 0px" });
    rows.forEach(function (li) { io.observe(li.querySelector(".mini")); });
  })();
  YK.onMotion(function (yes) { if (!yes) rows.forEach(function (li) { YK.sceneEnd(li.querySelector(".mini")); if (li.big) YK.sceneEnd(li.big); }); });

  var want = YK.params.get("list"), row = want && rows.filter(function (li) { return li.dataset.slug === want; })[0];
  YK.listRow = function (slug) { var li = rows.filter(function (r) { return r.dataset.slug === slug; })[0]; if (li && li.hasAttribute("data-more")) open(true); return li; };      // route.js: a shared address may lie in the closed part
  YK.listPic = function (li) { if (!mouse.matches) return li.querySelector(".mini"); if (now !== li) { clearTimeout(rest); pick(li, 1, true); } return lk; };      // where the picture of a row stands: beside the list or in the row
  YK.picOf = function (slug) { var li = rows.filter(function (r) { return r.dataset.slug === slug && r.offsetParent; })[0]; return li && { el: YK.listPic(li) }; };
  if (row) { open(true); row.scrollIntoView({ block: "center", behavior: "instant" }); if (YK.comes) pick(row, 1, true); else setTimeout(pick, 0, row, 1); }
})();
