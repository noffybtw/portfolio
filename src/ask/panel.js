/* panel.js - the panel of the assistant. src/js/ask.js fetches it when the page rests or somebody comes near the button (tools/ask.py makes the file that is served, with panel.css inside).
   The assistant works with the page in front of the visitor: a spot of light runs out of the panel to the place it talks about, the page follows, the rest steps back into the dusk.
   Up to 1000 px the talk is a sheet from below. As soon as an answer has a place on the page the sheet folds down into one line at the bottom edge: the line says the answer, the page goes to the place, then the line rests as «name: right here».
   One tap on it and the talk is open again with everything said so far. Computer: a glass panel at the bottom right that steps to the left; where it would still cover the place it folds down in the same way.
   Any scroll, wheel or touch of the visitor on the page takes the wheel out of the assistant's hands.
   reply(q, lang, history) is the only place where an answer comes from. ?ask=1 opens the panel, ?ask=<id of an answer> shows it finished. */
(function () {
  "use strict";
  var A = window.YK && YK.ask; if (!A) return;
  var at = A.at, btn = A.btn, root = document.documentElement, body = document.body, big = window.matchMedia("(min-width: 1001px)"), bar = $(".site-header"), vv = window.visualViewport, EASE = "cubic-bezier(.23,1,.32,1)";
  var T, U, box, inner, log, form, input, send, truth, live, map, c, face = null, line, tab, says, plate, face2;
  function $(s, e) { return (e || document).querySelector(s); }
  function $$(s, e) { return [].slice.call((e || document).querySelectorAll(s)); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function button(cls, text, fn) { var b = el("button", cls, text); b.type = "button"; b.addEventListener("click", fn); return b; }
  function still() { return !YK.motionOn(); }
  function lim(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function byId(id) { return T.answers.filter(function (a) { return a.id === id; })[0]; }

  /* ---------- where an answer comes from ---------- */
  function plain(s) { return " " + s.toLowerCase().normalize("NFD").replace(/[̀-ͯ⁠]/g, "").replace(/[^a-z0-9]+/g, " ").trim() + " "; }
  function match(q) {                                         // {id} or {slug}, or {near: the closest questions} when nothing fits or two fit equally well
    var n = plain(q), all = [], k, name;
    T.answers.forEach(function (a) { if (plain(a.q) === n) all = [{ id: a.id, n: 99 }]; });
    if (all.length) return all[0];
    if (new RegExp(T.never).test(n)) return { near: [] };
    T.answers.forEach(function (a) { var s = 0; a.find.forEach(function (f) { if (new RegExp(f[1]).test(n)) s += f[0]; }); if (s > 0) all.push({ id: a.id, n: s }); });
    for (k in T.projects) { name = plain(T.projects[k].name); if (n.indexOf(name) > -1) all.push({ slug: k, n: 9 }); else if (new RegExp(T.projects[k].find).test(n)) all.push({ slug: k, n: 4.5 }); }
    all.sort(function (a, b) { return b.n - a.n; });
    var one = all[0], two = all[1];
    if (one && one.slug === "documents-agent") one = { id: "docs", n: one.n }; else if (one && one.slug === "nick") one = { id: "main", n: one.n };
    if (one && one.id && two && two.id === one.id) two = all[2];
    if (one && one.n >= 3 && !(two && one.n - two.n < .5)) return one;
    return { near: all.filter(function (a) { return a.id && a.id !== "who" && a.id !== "write"; }).slice(0, 2).map(function (a) { return a.id; }) };
  }
  function prepared(q) {
    var m = match(q), a = m.id && byId(m.id), p = m.slug && T.projects[m.slug];
    if (a) return { text: a.text.join("\n"), place: a.place, next: a.next, id: a.id, form: a.form && (plain(a.q) === plain(q) ? a.form : q) };
    if (p) return { text: p.text, place: "project:" + m.slug, next: ["build", "sure", "job"] };
    return { text: T.unknown, place: "", next: m.near.length ? m.near : ["build", "job"], form: q };
  }
  function reply(q, lang, history) {                          // {text, place, next}: the function behind data-ask first, the prepared answer when there is none or it fails
    var own = prepared(q), url = at.dataset.ask || "";
    if (!/^\/[^/]/.test(url)) return Promise.resolve(own);
    var stop = new AbortController(), id = setTimeout(function () { stop.abort(); }, 12000);
    return fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ q: q.slice(0, 500), lang: lang, history: history.slice(-6) }), signal: stop.signal })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (a) {
        if (!a || typeof a.text !== "string" || !a.text.trim()) throw 0;
        var next = [].concat(a.next || []).filter(function (n, i, all) { return typeof n === "string" && byId(n) && all.indexOf(n) === i; }).slice(0, 3);
        return { text: a.text.trim().slice(0, 1500), place: [].concat(a.place || []).map(function (p) { return known(p) ? p : ""; }), next: next.length ? next : own.next, live: true };
      }).catch(function () { return own; }).then(function (a) { clearTimeout(id); return a; });
  }

  /* ---------- the places on the page: a fixed list, by id and stable class, the next best if one is gone ---------- */
  var PLACE = /^(projects|experience|certificates|tools|languages|contact|education|available|links|message|email|clock|rule:[1-3]|job:[1-3])$/;
  function known(p) { return typeof p === "string" && (PLACE.test(p) || Object.prototype.hasOwnProperty.call(T.projects, p.replace(/^project:/, ""))); }
  function first() { for (var i = 0; i < arguments.length; i++) { var a = [].concat(arguments[i]).filter(function (e) { return e && e.getClientRects().length; }); if (a.length) return a; } return []; }
  function row(slug) {
    var li = $('.rows [data-slug="' + slug + '"]'); if (!li) return null;
    if (!li.offsetHeight) {                                   // in the folded part of the list, or behind a filter
      var had = document.activeElement, more = $(".list .more"), all = $('.filters [data-filter="all"]');
      if (all && all.getAttribute("aria-pressed") === "false") all.click();
      if (!li.offsetHeight && YK.listRow) YK.listRow(slug);
      if (!li.offsetHeight && more && more.getAttribute("aria-expanded") !== "true") more.click();
      if (had && had !== document.activeElement) had.focus({ preventScroll: true });
    }
    return li;
  }
  function find(p) {
    if (!known(p)) return [];
    var k = p.split(":"), f = $("#f-message"), x, a;
    if (k[0] === "rule") { x = $("#rules li:nth-child(" + k[1] + ")"); return x ? first([$("h3", x), $("p", x)], x) : first($("#h-rules"), $("#rules")); }
    if (k[0] === "job") return first($("#experience li:nth-child(" + k[1] + ")"), $("#h-exp"), $("#experience"));
    if (p === "experience") return first($$("#experience .xp > li"), $("#experience"));
    if (p === "education") return first($(".xp.edu"), $("#experience"));
    if (p === "certificates") return first($(".certs"), $("#h-cert"));
    if (p === "tools") return first($("dl.tools"), $("#h-tools"));
    if (p === "languages") return first($(".langs"), $("#h-langs"), $$("#experience .facts").pop());
    if (p === "projects") return first([$("#h-list")].concat($$(".rows li").filter(function (r) { return r.offsetHeight; }).slice(0, big.matches ? 5 : 1)), $("#projects"), $("#work"));
    if (p === "available") return first($(".ct-head"), $("#h-contact"), $("#contact"));
    if (p === "contact" || p === "message") return first(f && (p === "message" ? f.closest(".fd") || f : $(".ct-form")), $("#contact"));
    if (p === "links") return first($(".ct-links"), $("#contact"));
    if (p === "email") { x = $("#f-email"); return first(x && (x.closest(".fd") || x), $("#contact")); }
    if (p === "clock") return first($(".hero-bottom .local"), $(".hero-bottom"), $(".foot .cet"), $("#contact"));
    k = k[1] || k[0]; a = document.getElementById(k);
    if (a && a.matches("article")) return first([$("h3", a), $(".one", a), $(".p-scene > *", a)], a);
    return first(row(k), $("#projects"));
  }
  function called(p) {                                        // the name of a place, for the line under the answer
    var k = p.replace(/^project:/, ""), h = { rule: "#h-rules", job: "#h-exp", experience: "#h-exp", projects: "#h-list", education: ".edu h3", certificates: "#h-cert", tools: "#h-tools", languages: "#h-langs" }[p.split(":")[0]] || "#h-contact";
    if (p === "clock") return U.clock;
    if (T.projects[k]) return T.projects[k].name;
    h = h && $(h); return h ? h.textContent.trim().replace(/\s+/g, " ").replace(/[.:]$/, "") : "";
  }

  /* ---------- the panel ---------- */
  function build() {
    U = T.ui; document.head.append(el("style", "", "@panel.css")); map = el("canvas", "ask-map"); c = map.getContext("2d"); map.setAttribute("aria-hidden", "true"); map.hidden = true;
    box = el("section", "ask"); box.hidden = true; box.tabIndex = -1; box.id = "ask"; box.setAttribute("role", "dialog"); box.setAttribute("aria-labelledby", "ask-name"); btn.setAttribute("aria-controls", "ask");
    var head = el("div", "ask-head"), who = el("div"), name = el("p", "ask-name", U.name), x = button("ask-x", "", function () { close(); });
    inner = el("div", "ask-in"); name.id = "ask-name"; truth = el("p", "ask-true", at.dataset.ask ? U.live : U.prepared); who.append(name, truth);
    x.setAttribute("aria-label", U.close); x.innerHTML = $(".ask-tip-x", at).innerHTML;
    head.append(el("canvas", "ask-face"), who, x); head.firstChild.setAttribute("aria-hidden", "true");
    log = el("div", "ask-log"); live = el("p", "vh"); live.setAttribute("role", "status");
    form = el("form", "ask-form"); input = el("input"); send = el("button", "", U.send); send.type = "submit";
    input.type = "text"; input.maxLength = 500; input.autocomplete = "off"; input.setAttribute("enterkeyhint", "send");
    form.append(input, send); inner.append(head, log, form); box.append(inner);
    line = el("div", "ask-line"); line.hidden = true; tab = button("ask-tab", "", unfold); tab.setAttribute("aria-expanded", "false"); tab.setAttribute("aria-controls", "ask"); plate = el("i"); says = el("span", "ask-says");
    tab.append(el("canvas"), says, el("span", "vh", ". " + U.again)); tab.firstChild.setAttribute("aria-hidden", "true"); tab.insertAdjacentHTML("beforeend", '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 10 5-5 5 5"/></svg>');
    x = x.cloneNode(true); x.addEventListener("click", function () { close(); }); line.append(plate, tab, x); body.append(map, box, line, live);
    var hi = el("div", "ask-hi"); hi.append(el("p", "ask-title", U.title), el("p", "ask-hello", U.hello), list(T.first)); log.append(hi); mode(false);
    form.addEventListener("submit", function (e) {
      e.preventDefault(); var v = input.value.trim(); if (!v || busy) { input.focus({ preventScroll: true }); return; }
      input.value = ""; if (asking) write(v); else ask(v);
    });
    pulls();
    if ("ResizeObserver" in window) new ResizeObserver(function () {      // pictures above the place still come in: it stays where it is
      if (!target || !fade || trip || busy || !isOpen || wide !== big.matches || Math.abs(window.scrollY - rest[0]) > 4 || Math.abs(mark() - rest[1]) < 2) return;
      window.scrollTo({ top: goal(target), behavior: "instant" }); stay(); wake();
    }).observe($("main") || body);
  }
  function mode(asks) {                                       // the line at the foot takes a question, or the message for him
    asking = asks; input.placeholder = asks ? U.about : U.own; input.setAttribute("aria-label", input.placeholder); send.textContent = asks ? U.put : U.send;
  }
  function list(ids, message) {
    var ul = el("ul", "ask-next"), li;
    if (message) { li = el("li"); li.append(button("ask-put", U.ask_him, function () { write(message); })); ul.append(li); }
    ids.forEach(function (id) { var a = byId(id); li = el("li"); li.append(button("", a.q, function () { ask(a.q, a.id); })); ul.append(li); });
    return ul;
  }

  var isOpen = false, folded = false, asking = false, wide = false, grow = null, by = null;
  function own(e) { return !!e.nodeType && (box.contains(e) || line.contains(e)); }
  function start() { isOpen = A.open = true; box.hidden = false; wide = big.matches; if (!face) { face = YK.head($(".ask-face", box)); face2 = YK.head($("canvas", tab)); } A.place(); }
  function open() { if (!isOpen) { start(); raise(btn); } else if (folded) unfold(); }
  function raise(from) {                                      // out of the button or out of the line, with the last question at the top
    var ex = log.lastElementChild; box.hidden = false; btn.setAttribute("aria-expanded", "true"); stand(); morph(true, from); if (ex.matches(".ask-ex")) log.scrollTop = top(ex);
    (wide ? input : box).focus({ preventScroll: true });       // on a phone the keyboard would cover the questions
  }
  function close(quiet) {                                     // quiet: in the middle of a scroll, the button finds its place at the end of it
    if (!isOpen) return;
    var f = document.activeElement, inside = own(f) || f === body, was = folded;
    isOpen = A.open = folded = false; halt(); turn++; busy = false; out(); btn.setAttribute("aria-expanded", "false"); lay(false);
    if (inside) f.blur();                                      // the button stays away while a field has the focus
    side(false); if (!was) morph(false, btn); stand(); if (quiet === true) return; if (inside) { A.place(true); btn.focus({ preventScroll: true }); } else A.place();
  }
  /* it grows out of the button or the line and goes back into it, and can turn round halfway */
  function morph(on, e) {
    box.classList.toggle("on", on);
    var end = function () { if (!isOpen || folded) { box.hidden = true; box.style.transform = ""; } if (grow) { grow.onfinish = null; grow.cancel(); grow = null; } };
    if (still()) { end(); return; }
    if (grow && by === e) { grow.reverse(); grow.onfinish = end; return; }
    if (grow) { grow.onfinish = null; grow.cancel(); }
    by = e; var x = 0, y = 0, w = e.offsetWidth, h = e.offsetHeight, n = e, p = function (v) { return Math.max(0, Math.round(v)) + "px "; }; for (; n; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } x -= box.offsetLeft; y -= box.offsetTop;
    grow = box.animate([{ clipPath: "inset(" + p(y) + p(box.offsetWidth - x - w) + p(box.offsetHeight - y - h) + p(x) + "round 24px)" }, { clipPath: "inset(0px 0px 0px 0px round " + (wide ? "24px)" : "22px 22px 0px 0px)") }],
      { duration: 240, easing: EASE, fill: "both", direction: on ? "normal" : "reverse" });
    grow.onfinish = end;
  }
  function side(left) { [box, line].forEach(function (e) { e.style.setProperty("--aside", left ? -(window.innerWidth - 424) + "px" : "0px"); }); }      // both are 392 px wide
  function stand() { wide = big.matches; if (!wide) side(false); fit(); }

  /* the line at the bottom edge */
  var tuck = 0, seat = null, rested = false;                    // seat: the place it speaks about, {els, name}
  function lay(on) { clearTimeout(tuck); line.classList.toggle("on", on); if (on) line.hidden = false; else { seat = null; setTimeout(function () { if (!folded) line.hidden = true; }, 220); } }
  function fold(texts) {                                      // texts: all it is going to say. The page keeps room for the tallest of them from the start, so nothing moves later
    var inside = box.contains(document.activeElement), was = folded, seen = box.classList.contains("on"); folded = true; rested = false; lay(true); line.classList.remove("is-rest"); says.style.opacity = 0; room = 0;
    texts.forEach(function (t) { says.textContent = t; room = Math.max(room, window.innerHeight - line.offsetTop); }); room += 12; says.textContent = ""; says.style.opacity = "";
    btn.setAttribute("aria-expanded", "false"); if (!was) { if (inside || !seen) tab.focus({ preventScroll: true }); if (seen) morph(false, line); else box.hidden = true; } stand();
  }
  function tells(text, quick) {                               // puts a sentence into the line and gives back its words; the plate behind it grows and shrinks upwards
    var a = line.offsetHeight, b, words = []; says.textContent = ""; line.classList.toggle("is-rest", rested);
    text.split(" ").forEach(function (t, i) { var w = el("span", quick ? "w on" : "w", t); says.append(i ? " " : "", w); words.push(w); });
    b = line.offsetHeight; if (!still() && line.classList.contains("on")) {
      if (a !== b) { plate.style.height = Math.max(a, b) + "px"; plate.animate([{ clipPath: "inset(" + Math.max(0, b - a) + "px 0 0 0 round 24px)" }, { clipPath: "inset(" + Math.max(0, a - b) + "px 0 0 0 round 24px)" }], { duration: 320, easing: EASE }).onfinish = function () { plate.style.height = ""; }; }
      if (quick) says.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: EASE });
    }
    return words;
  }
  function settle() { if (!folded || rested) return; clearTimeout(tuck); rested = true; if (seat) tells(seat.name + ": " + U.here, true); out(); }      // it has been read: one short line stays, and the page has its light back
  function later(text) { clearTimeout(tuck); tuck = setTimeout(settle, Math.max(2600, text.split(" ").length * 210)); }
  function unfold() { if (!folded) return; halt(); folded = false; out(); clearTimeout(tuck); raise(line); lay(false); }
  function visit(p) {                                          // a place pressed in the list under an answer
    var els = find(p); halt(); if (!wide || lies(els)) { fold([called(p) + ": " + U.here]); seat = { els: els, name: called(p) }; rested = true; tells(seat.name + ": " + U.here, true); tuck = setTimeout(out, 3600); } go(els);
  }

  /* the sheet: as high as the last answer needs, at most 78 % of what can be seen, on top of the keyboard. Folded: room for the line at the end of the page */
  var room = 0, tall = 0;
  function tell(h) { if (h !== tall) { tall = h; if (h) root.style.setProperty("--ask-h", h + "px"); root.classList.toggle("ask-sheet", h > 0); if ($("#rules[data-rule]")) window.dispatchEvent(new Event("resize")); } }      // "How I work" is measured again only on resize
  function fit() {
    var s = box.style, was = box.offsetHeight; s.top = s.bottom = "";
    var h = vv ? vv.height : window.innerHeight, keys = isOpen && !wide && vv && vv.scale < 1.05 && root.clientHeight - h > 120, off = keys && !box.contains(document.activeElement);
    box.classList.toggle("is-away", !!off); line.classList.toggle("is-away", !!off);       // the visitor types into the page: the sheet is out of the way
    if (!isOpen) room = 0;
    tell(wide ? 0 : room); if (!isOpen || wide || folded) { if (wide) s.height = ""; return; }
    var last = log.lastElementChild, hi = last.matches(".ask-hi"), pad = getComputedStyle(log), need = $(".ask-head", box).offsetHeight + form.offsetHeight + parseFloat(getComputedStyle(form).marginBottom) + last.offsetHeight + parseFloat(pad.paddingTop) + parseFloat(pad.paddingBottom) + 1;
    s.height = Math.round(Math.min(need, keys ? h - 8 : h * (hi ? .86 : .78))) + "px";
    if (keys) { s.bottom = "auto"; s.top = Math.round(vv.offsetTop + h - box.offsetHeight) + "px"; }
    var now = box.offsetHeight; if (was && was !== now && !keys && !still() && !grow && box.classList.contains("on")) box.animate([{ transform: "translateY(" + (now - was) + "px)" }, { transform: "none" }], { duration: 380, easing: EASE });
  }
  if (vv) { vv.addEventListener("resize", function () { if (box) fit(); }); vv.addEventListener("scroll", function () { if (box && box.style.top) fit(); }); }
  window.addEventListener("resize", YK.debounce(function () { if (isOpen) { stand(); if (wide && target) aside(target, window.scrollY, true); wake(); } }, 80));
  document.addEventListener("focusin", function (e) {
    if (!isOpen || wide && !folded) return;
    if (own(e.target)) fit(); else if (e.target.form && !busy && !giving) close();      // the visitor goes on in the form: the sheet has done its work
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && isOpen && !body.classList.contains("menu-open") && !root.classList.contains("menu-open") && !$("dialog[open]")) close(); });

  function pulls() {                                          // a pull down closes the sheet
    var pull = null;
    box.addEventListener("touchstart", function (e) { var t = e.touches[0]; pull = wide || e.touches.length > 1 || (log.contains(e.target) && log.scrollTop > 0) || e.target === input ? null : { x: t.clientX, y: t.clientY, t: e.timeStamp, d: 0 }; }, { passive: true });
    box.addEventListener("touchmove", function (e) {
      if (!pull) return;
      var d = e.touches[0].clientY - pull.y;
      if (!pull.d && (d < 6 || Math.abs(e.touches[0].clientX - pull.x) > d)) { if (d < -6) pull = null; return; }
      e.preventDefault(); pull.d = Math.max(1, d); box.style.transform = "translateY(" + pull.d + "px)";
    }, { passive: false });
    ["touchend", "touchcancel"].forEach(function (n) {
      box.addEventListener(n, function (e) {
        if (!pull || !pull.d) { pull = null; return; }
        var d = pull.d, fast = d / Math.max(1, e.timeStamp - pull.t) > .5; pull = null;
        if (n === "touchend" && (d > 90 || fast && d > 24)) { close(); return; }
        box.style.transform = ""; if (!still()) box.animate([{ transform: "translateY(" + d + "px)" }, { transform: "none" }], { duration: 220, easing: EASE });
      });
    });
  }

  /* ---------- the way to a place ---------- */
  function rect(els) {
    var r = null;
    els.forEach(function (e) { var b = e.getBoundingClientRect(); r = r ? { l: Math.min(r.l, b.left), t: Math.min(r.t, b.top), r: Math.max(r.r, b.right), b: Math.max(r.b, b.bottom) } : { l: b.left, t: b.top, r: b.right, b: b.bottom }; });
    return r;
  }
  function zone() {                                           // the part of the window where the page can be seen
    var h = bar ? Math.max(0, bar.getBoundingClientRect().bottom) : 0;
    return { l: 0, t: h, r: root.clientWidth, b: window.innerHeight - (folded ? room : isOpen && !wide ? box.offsetHeight : 0) };
  }
  function goal(els) {
    var stage = els[0].closest("#rules .stage"), sec = stage && stage.parentElement, z = zone(), r = rect(els), y;
    if (stage && sec.hasAttribute("data-rule")) {              // "How I work" stands still while the scroll opens one rule after the other
      var li = els[0].closest("li"), n = li ? [].indexOf.call(li.parentElement.children, li) : 0;
      y = window.scrollY + sec.getBoundingClientRect().top - (parseFloat(getComputedStyle(stage).top) || 0) + (sec.offsetHeight - stage.offsetHeight) * [.17, .5, .97][n];
    } else y = window.scrollY + r.t - z.t - (high ? 24 : Math.max(20, (z.b - z.t - (r.b - r.t)) * (wide ? .42 : .5)));
    return Math.round(lim(y, 0, root.scrollHeight - window.innerHeight));
  }
  var high = false;
  function lies(els) { high = false; var n = els.length ? aside(els, goal(els), false, true) : 0; high = false; return n > 0; }      // wherever the panel stands, it would cover some of the place
  function aside(els, y, keep, dry) {                                    // the panel, or its line, stands at the right, and steps to the left when it would lie on more of the words and pictures it speaks about. What goes from edge to edge goes above it. Gives back how much it still covers
    if (!wide) return 0;
    var fixed = els[0].closest("#rules[data-rule] .stage"), by = fixed ? fixed.getBoundingClientRect().top - (parseFloat(getComputedStyle(fixed).top) || 0) : y - window.scrollY, w = 392, H = window.innerHeight, up = folded ? H - room : H - box.offsetHeight - 32, q = document.createRange(), left = 0, right = 0;
    function over(b, x) { return Math.max(0, Math.min(b.right, x + w + 16) - Math.max(b.left, x - 16)) * Math.max(0, Math.min(b.bottom - by, H) - Math.max(b.top - by, up)); }
    function add(b) { left += over(b, 16); right += over(b, window.innerWidth - w - 16); }
    var whole = els[0].closest("article"); (whole ? [whole] : els).forEach(function (e) {      // of a project everything counts, not only what is lit
      $$("img, video, canvas, .tg", e).forEach(function (m) { m = m.getBoundingClientRect(); if (m.width > 99) add(m); });
      var t, walk = document.createTreeWalker(e, 4);
      while ((t = walk.nextNode())) if (t.data.trim()) { q.selectNodeContents(t); [].forEach.call(q.getClientRects(), add); }
    });
    if (left && right && !high && !fixed && !keep && !folded) { high = true; return aside(els, goal(els), keep, dry); }
    if (!dry) side(right > left); return Math.min(left, right);
  }

  /* ---------- the light: a small dark picture over the window with a soft hole in it, drawn small and stretched, so it costs next to nothing ---------- */
  var CALM = .72, K = .22, FAR = 4000, L = { x: 0, y: 0, w: 60, h: 60, a: 0 }, tail = [], target = null, trip = null, arrived = null, raf = 0, last = 0, rest = [0, 0], fade = 0;
  function spot(o, pad, blur, a, rgb) {
    var w = Math.max(2, (o.w + pad * 2) * K), h = Math.max(2, (o.h + pad * 2) * K), x = o.x * K - w / 2 - FAR, y = o.y * K - h / 2, q = Math.min(w, h, 90 * K) / 2;
    c.shadowColor = "rgba(" + (rgb || "0,0,0") + "," + a + ")"; c.shadowBlur = blur * K; c.shadowOffsetX = FAR; c.fillStyle = "#000";
    c.beginPath(); c.moveTo(x + q, y); c.arcTo(x + w, y, x + w, y + h, q); c.arcTo(x + w, y + h, x, y + h, q); c.arcTo(x, y + h, x, y, q); c.arcTo(x, y, x + w, y, q); c.closePath(); c.fill();
  }
  function draw() {
    var w = Math.ceil(window.innerWidth * K), h = Math.ceil((map.offsetHeight || window.innerHeight) * K);
    if (map.width !== w || map.height !== h) { map.width = w; map.height = h; }
    c.globalCompositeOperation = "source-over"; c.shadowColor = "transparent"; c.globalAlpha = 1; c.clearRect(0, 0, w, h);
    if (L.a < .01) return;
    c.globalAlpha = L.a; c.fillStyle = YK.theme() === "light" ? "rgba(18,24,31,.52)" : "rgba(4,5,7,.66)"; c.fillRect(0, 0, w, h);
    c.globalAlpha = 1; c.globalCompositeOperation = "destination-out";
    tail.forEach(function (o, i) { spot(o, 4, 60, .1 + .3 * i / tail.length); });
    spot(L, 26, 56, 1);
    c.globalCompositeOperation = "source-over"; spot(L, 20, 70, .07 * L.a, "220,230,240");      // on dark ground a light has to be seen even where nothing stands
    var b = (folded ? line : box).getBoundingClientRect(); (folded ? face2 : face).look((L.x - b.left - 44) / 420, (L.y - b.top - 36) / 320);
  }
  function mark() { return (target[0].closest("[data-rule]") || target[0]).getBoundingClientRect().top; }
  function stay() { rest = [window.scrollY, mark()]; }
  function ease(p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function wish() {                                           // where the light has to be now: on the place, or at the edge behind which the place waits
    var r = rect(target), z = zone(), near = r.b > z.t + 8 && r.t < z.b - 8 && (!trip || trip.p > .7), t = Math.max(r.t, z.t), b = Math.min(r.b, z.b), l = Math.max(r.l, z.l), g = Math.min(r.r, z.r);
    return near ? { x: (l + g) / 2, y: (t + b) / 2, w: Math.max(40, g - l), h: Math.max(30, b - t), ok: true } : { x: lim((l + g) / 2, z.l + 70, z.r - 70), y: lim((r.t + r.b) / 2, z.t + 60, z.b - 60), w: 60, h: 60 };
  }
  function step(now) {
    raf = 0; var dt = last ? Math.min(48, now - last) : 16, o, k, kw, settled; last = now;
    if (trip) {
      trip.p = lim((now - trip.t) / trip.ms, 0, 1);      // a picture can be older than the press that asked for it
      window.scrollTo({ top: trip.y + (goal(target) - trip.y) * ease(trip.p), behavior: "instant" });
      if (trip.p === 1) { trip = null; stay(); }
    }
    if (target) {
      o = wish(); k = 1 - Math.exp(-dt / 110); kw = 1 - Math.exp(-dt / (o.ok ? 130 : 90));
      if (Math.abs(o.x - L.x) + Math.abs(o.y - L.y) > 8) tail.push({ x: L.x, y: L.y, w: L.w * .7, h: L.h * .7 });
      if (tail.length > 7 || (tail.length && Math.abs(o.x - L.x) + Math.abs(o.y - L.y) <= 8)) tail.shift();
      L.x += (o.x - L.x) * k; L.y += (o.y - L.y) * k; L.w += (o.w - L.w) * kw; L.h += (o.h - L.h) * kw;
      settled = !trip && !tail.length && Math.abs(o.x - L.x) + Math.abs(o.y - L.y) + Math.abs(o.w - L.w) + Math.abs(o.h - L.h) < 3;
      if (!trip && Math.abs(o.x - L.x) + Math.abs(o.y - L.y) < 24 && arrived) { var f = arrived; arrived = null; f(); }
    } else settled = true;
    L.a += (fade - L.a) * (1 - Math.exp(-dt / 120)); if (Math.abs(fade - L.a) < .01) L.a = fade;
    draw();
    if (!settled || L.a !== fade) { if (!raf && (target || L.a)) raf = requestAnimationFrame(step); } else if (!fade) { target = null; map.hidden = true; }
  }
  function wake() { if (!raf && (target || L.a)) { last = 0; raf = requestAnimationFrame(step); } }
  function go(els, then) {
    if (!els.length) { if (then) then(); return; }
    target = els; arrived = null; map.hidden = false; high = false; aside(els, goal(els));
    if (still()) {                                            // no journey: the page is there, the place is lit
      trip = null; fade = finish || busy ? 1 : CALM; window.scrollTo({ top: goal(els), behavior: "instant" }); stay();      // before the scroll event, or it takes this for the visitor
      requestAnimationFrame(function () { if (target !== els || !fade) return; if (rect(els).t > zone().b) window.scrollTo({ top: goal(els), behavior: "instant" }); stay(); var o = wish(); tail = []; L = { x: o.x, y: o.y, w: o.w, h: o.h, a: fade }; draw(); if (then) then(); });
      return;
    }
    if (!fade || L.a < .05) { var b = (folded ? line : box).getBoundingClientRect(); L.x = b.left + 28; L.y = b.top + 10; L.w = L.h = 40; }      // it comes out of the face
    fade = finish || busy ? 1 : CALM; arrived = then || null;
    var way = Math.abs(goal(els) - window.scrollY);
    trip = way > 4 ? { y: window.scrollY, t: performance.now(), p: 0, ms: lim(420 + Math.sqrt(way) * 15, 500, 1600) } : null;
    if (!trip) stay();
    wake();
  }
  function out() { fade = 0; trip = null; arrived = null; if (!folded) side(false); if (still()) { L.a = 0; draw(); map.hidden = true; target = null; } else wake(); }

  /* the visitor takes over */
  function mine(e) { if (!isOpen || busy || own(e.target)) return; var look = e.type !== "pointerdown"; if (target) { halt(); if (look) out(); } if (folded && look) settle(); }
  ["wheel", "touchmove"].forEach(function (n) { window.addEventListener(n, mine, { passive: true }); });
  window.addEventListener("keydown", function (e) { if (/^(Page|Arrow|Home|End| $)/.test(e.key) && !(e.target.form)) mine(e); });
  window.addEventListener("pointerdown", mine, { passive: true });
  window.addEventListener("scroll", function () {
    if (folded && rested && seat && !trip) { var r = rect(seat.els), z = zone(); if (r.b < z.t || r.t > z.b) { close(true); return; } }      // the visitor has gone on: the line has done its work, the button keeps the talk
    if (!target) return; if (!trip && !busy && fade && Math.abs(mark() - rest[1]) > 160) { out(); settle(); } wake(); }, { passive: true });
  window.addEventListener("themechange", function () { if (L.a) draw(); });

  /* ---------- the conversation ---------- */
  var turn = 0, finish = null, busy = false, giving = false, WORD = 32, past = [];
  function halt() { if (finish) finish(true); trip = null; arrived = null; }
  function wait(ms, id) { return new Promise(function (ok) { setTimeout(function () { if (id === turn) ok(); }, ms); }); }
  function roll(top) { log.scrollTo({ top: top, behavior: still() ? "instant" : "smooth" }); }
  function begin(words) {                                     // a new exchange: the question of the visitor stands at the top
    if (finish) finish(true);
    turn++; $$(".ask-next, .ask-hi, .ask-wait", log).forEach(function (u) { u.remove(); });
    var ex = el("div", "ask-ex"); if (words) ex.append(el("p", "ask-q", words)); log.append(ex); return ex;
  }
  function top(ex) { return ex.offsetTop - log.offsetTop - parseFloat(getComputedStyle(log).paddingTop); }
  function show(p, from) {                                    // a line that is said has to be seen; from: this one stays in sight too
    var a = p.getBoundingClientRect(), b = log.getBoundingClientRect(), by = Math.min(a.bottom + 26 - b.bottom, (from || p).getBoundingClientRect().top - b.top - 14); if (by > 0) roll(log.scrollTop + by);
  }
  function say(ex, a, quick) {
    var id = ++turn, places = [].concat(a.place || []), lines = a.text.split(/\n+/).filter(function (t) { return t.trim(); }).map(function (t, i) { return { t: t.trim(), at: places[i] || "", w: [] }; }), did = el("p", "ask-did"), names = {}, over = false, more, at1;
    lines.forEach(function (s) {
      s.p = el("p", "ask-a"); s.p.append(el("span", "vh", s.t)); var words = el("span"); words.setAttribute("aria-hidden", "true"); s.p.append(words);
      s.t.split(" ").forEach(function (t, i) { var w = el("span", "w", t); words.append(i ? " " : "", w); s.w.push(w); }); ex.append(s.p);
      var name = s.at && called(s.at); if (!name || names[name] || !find(s.at).length) return;
      if (did.lastChild) did.lastChild.append(","); did.append(did.firstChild ? " " : U.did + " ", el("span")); did.lastChild.append(button("link", name, function () { visit(s.at); })); names[name] = 1;
    });
    if (did.firstChild) ex.append(did);
    if (a.next.length || a.form) { more = list(a.next, a.form); ex.append(more); }
    truth.textContent = a.live ? U.live : U.prepared; live.textContent = a.text.replace(/\n+/g, " ");
    var here = lines.filter(function (s) { return s.at && find(s.at).length; }), low = here.length > 0 && a.id !== "write" && (folded || !wide || here.some(function (s) { return lies(find(s.at)); }));
    if (low) fold(lines.map(function (s) { return s.t; }).concat(here.map(function (s) { return called(s.at) + ": " + U.here; }))); else { if (!box.classList.contains("on")) raise(btn); fit(); roll(top(ex)); }
    function sit(s) { if (s.at && find(s.at).length) seat = { els: find(s.at), name: called(s.at) }; }
    finish = function (stay) {                                // everything said; stay: the page is in the visitor's hands, no more journeys
      if (over) return; over = true; turn++; finish = null;
      lines.forEach(function (s) { s.p.classList.add("on"); s.w.forEach(function (w) { w.classList.add("on"); }); }); ex.classList.add("done"); $$(".w", says).forEach(function (w) { w.classList.add("on"); });
      if (more || did.firstChild) show(more || did, at1);
      if (low && folded && (still() || quick)) { stay = true; sit(here[0]); tells(here[0].t, true); go(seat.els); }
      if (low && folded) later(says.textContent); if (fade) { fade = CALM; wake(); }                      // it has said it: the dusk lifts a little
      if (!stay) { var end = lines.filter(function (s) { return s.at; }).pop(), els = end && find(end.at); if (els && els.length && !(target && target[0] === els[0])) go(els); }
    };
    ex.addEventListener("click", function (e) { if (!over && !e.target.closest("button")) finish(); });
    if (a.id === "write" && !wide) { finish(true); return; }      // it asks for a line: the sheet stays, the page can wait
    if (still() || quick) { at1 = lines[0].p; finish(); return; }      // shown at once: it is read from its beginning
    (async function () {
      for (var i = 0; i < lines.length; i++) {
        var s = lines[i], els = s.at ? find(s.at) : [], there = new Promise(function (ok) { go(els, ok); });
        await wait(i ? 260 : 180, id);
        s.p.classList.add("on"); show(s.p); sit(s); var l = low && folded ? tells(s.t) : [];
        for (var j = 0; j < s.w.length; j++) { s.w[j].classList.add("on"); if (l[j]) l[j].classList.add("on"); await wait(WORD, id); }
        await Promise.race([there, new Promise(function (ok) { setTimeout(ok, 2600); })]); if (id !== turn) return;      // a weak phone draws the way slowly: the words do not wait for it
        if (i < lines.length - 1) await wait(low ? Math.max(1400, s.w.length * 190) : Math.max(700, s.w.length * 95), id);
      }
      finish(true);
    })();
  }
  function ask(words, id, quick) {
    if (busy) return;
    var ex = begin(words), now = turn, asks = id === "write", dots;
    mode(asks); if (asks && !quick) { input.value = ""; input.focus({ preventScroll: true }); }      // inside the press, or a phone keeps its keyboard shut
    else if (!wide || quick) { if (document.activeElement === input) input.blur(); if (box.classList.contains("on")) box.focus({ preventScroll: true }); }
    if (!asks && at.dataset.ask) { dots = el("p", "ask-a ask-wait on"); dots.append(el("i"), el("i"), el("i"), el("span", "vh", U.wait)); ex.append(dots); fit(); roll(top(ex)); }
    (asks || quick ? Promise.resolve(prepared(words)) : reply(words, YK.lang, past)).then(function (a) {
      if (now !== turn || !isOpen) return;
      if (dots) dots.remove(); if (a.id === "write") mode(true);
      past.push({ q: words.slice(0, 500), text: a.text }); say(ex, a, quick);
    });
  }

  /* the message: written into the form letter by letter in front of the visitor. Sending is left to them */
  var mineText = "";
  function write(text) {
    var f = $("#f-message"), mail = $("#f-email"), sent = $(".ct-form.is-sent"), ex, id, kept; if (busy) return; if (sent) sent.classList.remove("is-sent");
    if (!f) { location.hash = "contact"; return; }
    mode(false); halt(); ex = begin(text); if (!wide || lies(find("message"))) { fold([U.puts, T.written]); tells(U.puts, true); } else roll(top(ex)); id = turn; fit();
    kept = f.value.trim() && f.value !== mineText ? f.value.replace(/\s+$/, "") + "\n" : "";
    function set(n) { f.value = kept + text.slice(0, n); f.dispatchEvent(new Event("input", { bubbles: true })); }
    function end() {
      set(text.length); mineText = f.value; busy = false; if (!isOpen) return;
      say(ex, { text: T.written, place: "email", next: ["job", "build"] });
      giving = true; if (mail) mail.focus({ preventScroll: true }); giving = false;
    }
    if (still()) { go(find("message")); end(); return; }
    busy = true;
    go(find("message"), function () {
      var i = 0, gap = lim(2600 / text.length, 14, 55), t0 = performance.now();
      (function type() { if (id !== turn || !isOpen) { end(); return; } var n = Math.floor((performance.now() - t0) / gap); if (n > i) { i = Math.min(n, text.length); set(i); } if (i < text.length) requestAnimationFrame(type); else setTimeout(end, 350); })();
    });
  }

  var ready = (A.texts || fetch(at.dataset.texts)).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (t) { T = t; build(); });
  ready.catch(function () {});
  A.show = function (id) { return ready.then(function () { var a = id && byId(id); if (!a || isOpen) open(); else start(); if (a) ask(a.q, id, true); }, function () { location.hash = "contact"; }); };
  A.match = function (q) { return match(q); };
  A.find = function (p) { return find(p); };

  /* ---------- the line that speaks first: once per visit, after 6 seconds or after the first screen, on free ground beside the button or above it. It goes by itself ---------- */
  var tip = $(".ask-tip", at), KEY = "yk-ask", spoke = YK.params.get("ask") !== null, undo = null, over = function () {}, tries = 0, seen = "";
  try { spoke = spoke || !!sessionStorage.getItem(KEY); } catch (e) {}
  function drop() { spoke = true; tip.classList.remove("on"); setTimeout(function () { tip.hidden = true; }, 300); over(); }
  /* a project's picture and its words are not free ground, even while they are still coming in. On a phone they fill the whole width: there the line would never come, so there only words and buttons count (A.clear) */
  function onArt(r) { return window.innerWidth > 900 && [].some.call(document.querySelectorAll(".sce, .p-copy"), function (e) { var c = e.getBoundingClientRect(); return c.width && c.right > r.left && c.left < r.right && c.bottom > r.top && c.top < r.bottom; }); }
  function speak(done) {
    over = done || over; if (spoke || A.open) { over(); return; }
    var s = A.side(), w = at.classList.contains("has-word") ? s.w : s.d, ok = false, ways, r, here; tip.hidden = false;
    /* its place at rest: it comes in from 14 px beside it, getBoundingClientRect would name that one */
    function box() { var q = at.getBoundingClientRect(), x = q.left + tip.offsetLeft, y = q.top + tip.offsetTop; return { left: x, top: y, right: x + tip.offsetWidth, bottom: y + tip.offsetHeight }; }
    ways = [[w + 8, (s.d - tip.offsetHeight) / 2], [0, 8], [0, 20], [0, 32], [0, 44], [0, 60], [0, 76]].map(function (g, i) { return i ? [0, s.d + g[1]] : g; });
    if (at.dataset.at === "out") ok = ways.some(function (g, i) { tip.style.setProperty("--x", g[0] + "px"); tip.style.setProperty("--y", s.up + g[1] + "px"); r = box(); here = i + " " + Math.round(window.scrollY); return r.left > 8 && r.top > 90 && !onArt(r) && A.clear(r.left - 4, r.top - 2, r.right + 4, r.bottom + 2); });
    /* a sentence that is only coming in is not there yet (the rules of How I work): the same place has to be free at two looks, .9 s apart, and while the line stands, words that come under it send it away */
    if (!ok || here !== seen) { seen = ok ? here : ""; tip.hidden = true; if (++tries < 60) setTimeout(speak, ok ? 900 : 1000); else over(); return; }
    spoke = true; try { sessionStorage.setItem(KEY, "1"); } catch (e) {}
    tip.classList.add("on");
    var watch = setInterval(function () { if (!tip.classList.contains("on")) clearInterval(watch); else if (!A.clear(r.left, r.top, r.right, r.bottom)) drop(); }, 500);
    var y = window.scrollY, id = 0, leave = function () { clearTimeout(id); id = setTimeout(function () { if (tip.matches(":hover, :focus-within")) leave(); else drop(); }, 6000); }; leave();
    window.addEventListener("scroll", function gone() { if (Math.abs(window.scrollY - y) > 30) { window.removeEventListener("scroll", gone); clearTimeout(id); drop(); } }, { passive: true });
  }
  ready.then(function () {
    if (spoke) return;
    var hint = function (ms) { if (YK.hint) return YK.hint("ask", speak, ms); var id = setTimeout(speak, ms); return function () { clearTimeout(id); }; };
    undo = hint(Math.max(1500, 6500 - performance.now()));
    window.addEventListener("scroll", function past() { if (window.scrollY > window.innerHeight * .8) { window.removeEventListener("scroll", past); if (!spoke && tip.hidden && !tries) { undo(); undo = hint(300); } } }, { passive: true });
  }, function () {});
  $(".ask-tip-x", tip).addEventListener("click", drop);
  $("button", tip).addEventListener("click", function () { drop(); A.show(); });
})();
