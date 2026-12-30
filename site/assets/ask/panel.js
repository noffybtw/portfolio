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
function plain(s) { return " " + s.toLowerCase().normalize("NFD").replace(/[̀-ͯ⁠]/g, "").replace(/[^a-z0-9]+/g, " ").trim() + " "; }
function match(q) {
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
function reply(q, lang, history) {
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
var PLACE = /^(projects|experience|certificates|tools|languages|contact|education|available|links|message|email|clock|rule:[1-3]|job:[1-3])$/;
function known(p) { return typeof p === "string" && (PLACE.test(p) || Object.prototype.hasOwnProperty.call(T.projects, p.replace(/^project:/, ""))); }
function first() { for (var i = 0; i < arguments.length; i++) { var a = [].concat(arguments[i]).filter(function (e) { return e && e.getClientRects().length; }); if (a.length) return a; } return []; }
function row(slug) {
var li = $('.rows [data-slug="' + slug + '"]'); if (!li) return null;
if (!li.offsetHeight) {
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
function called(p) {
var k = p.replace(/^project:/, ""), h = { rule: "#h-rules", job: "#h-exp", experience: "#h-exp", projects: "#h-list", education: ".edu h3", certificates: "#h-cert", tools: "#h-tools", languages: "#h-langs" }[p.split(":")[0]] || "#h-contact";
if (p === "clock") return U.clock;
if (T.projects[k]) return T.projects[k].name;
h = h && $(h); return h ? h.textContent.trim().replace(/\s+/g, " ").replace(/[.:]$/, "") : "";
}
function build() {
U = T.ui; document.head.append(el("style", "", ".ask-map[hidden], .ask[hidden], .ask-line[hidden] { display: none; }\n.ask-map { position: fixed; z-index: 41; inset: 0; width: 100%; height: 100%; pointer-events: none; }\n.ask, .ask-line { --bg: #060709; --raise: #0f1216; --line: #23282e; --line-2: #5f6873; --text: #eceff2; --body: #b3b9c2; --muted: #969da7; --bubble: #1c2127; --btn: #eceff2; --btn-text: #0e1114; --btn-hover: #fff; --aside: 0px; color: var(--text); color-scheme: dark; }\n.ask { position: fixed; z-index: 50; right: 16px; bottom: 16px; width: 392px; height: min(640px, 100vh - var(--head-h) - 32px); font-size: 16px; line-height: 1.5; outline: none; border-radius: 24px; background: rgba(10, 12, 15, .94); -webkit-backdrop-filter: blur(18px); backdrop-filter: blur(18px); box-shadow: inset 0 0 0 1px #2a2f36, 0 18px 60px rgba(0, 0, 0, .34); transform: translateX(var(--aside)); transition: transform .6s var(--ease); }\n.menu-open .ask { visibility: hidden; }\n.ask-in { display: flex; flex-direction: column; height: 100%; opacity: 0; transition: opacity .12s; }\n.ask.on .ask-in { opacity: 1; transition: opacity .2s .04s; }\n.ask-head { flex: none; display: flex; align-items: center; gap: 12px; min-height: 76px; padding: 12px 10px 12px 18px; border-bottom: 1px solid var(--line); }\n.ask-head > div { flex: 1; min-width: 0; }\n.ask-face { flex: none; width: 48px; height: 48px; }\n.ask-name { font-size: 16px; line-height: 1.35; font-weight: 500; font-stretch: var(--wide); letter-spacing: -.01em; }\n.ask-true { color: var(--muted); font-size: 14px; line-height: 1.4; }\n.ask-x { flex: none; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; color: var(--body); transition: color .15s, background .15s; }\n.ask-x:hover { color: var(--text); background: #1c2127; }\n.ask-log { flex: 1; min-height: 0; padding: 20px; overflow: hidden auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: #3a4048 transparent; -webkit-mask-image: linear-gradient(transparent, #000 16px); mask-image: linear-gradient(transparent, #000 16px); }\n.ask-title { font-size: 30px; line-height: 1.12; font-weight: 500; font-stretch: var(--wide); letter-spacing: -.03em; text-wrap: balance; }\n.ask-hello { margin-top: 12px; color: var(--body); text-wrap: pretty; }\n.ask-next { margin-top: 20px; border-top: 1px solid var(--line); }\n.ask-next li { border-bottom: 1px solid var(--line); }\n.ask-next button { display: block; width: 100%; min-height: 50px; padding: 12px 0; color: var(--text); font-size: 16px; line-height: 1.45; text-align: left; transition: transform .35s var(--ease), color .15s; }\n@media (hover: hover) { .ask-next button:hover { color: #fff; transform: translateX(8px); } }\n.ask-next .ask-put { font-weight: 600; }\n.ask :is(.ask-next button, .ask-x, .ask-form button, .link):focus-visible { outline: 2px solid var(--text); outline-offset: -2px; }\n.ask-did .link:focus-visible { outline-offset: 2px; }\n.ask-ex { display: flex; flex-direction: column; }\n.ask-ex + .ask-ex { padding-top: 26px; }\n.ask-ex:last-child { min-height: 100%; }\n.ask-q, .ask-a { max-width: 88%; padding: 11px 17px; border-radius: 22px; overflow-wrap: break-word; text-wrap: pretty; }\n.ask-q { align-self: flex-end; margin-bottom: 14px; border-bottom-right-radius: 7px; background: var(--btn); color: var(--btn-text); }\n.ask-a { align-self: flex-start; max-width: 94%; border-bottom-left-radius: 7px; background: var(--bubble); color: var(--text); transform-origin: 0 100%; transition: transform .45s var(--ease), opacity .2s; }\n.ask-a + .ask-a { margin-top: 6px; border-top-left-radius: 7px; }\n.ask-a:not(.on) { visibility: hidden; opacity: 0; transform: scale(.86); }\n.ask-a .w { opacity: .3; transition: opacity .28s linear; }\n.ask-a .w.on { opacity: 1; }\n.ask-did { margin-top: 12px; color: var(--muted); font-size: 15px; line-height: 1.6; }\n.ask-did span { white-space: nowrap; }\n.ask-did .link { min-height: 0; color: var(--body); font-size: inherit; line-height: inherit; text-align: left; }\n.ask-did .link:hover { color: var(--text); }\n.ask-ex .ask-next { margin-top: 16px; }\n.ask-ex :is(.ask-did, .ask-next) { transition: opacity .3s; }\n.ask-ex:not(.done) :is(.ask-did, .ask-next) { visibility: hidden; opacity: 0; }\n.ask-wait { display: flex; gap: 7px; padding: 19px 18px; }\n.ask-wait i { width: 6px; height: 6px; border-radius: 50%; background: var(--body); }\n.has-motion:not(.motion-off) .ask-wait i { animation: ask-wait 1.4s ease-in-out infinite; }\n.ask-wait i:nth-child(2) { animation-delay: .18s !important; } .ask-wait i:nth-child(3) { animation-delay: .36s !important; }\n@keyframes ask-wait { 0%, 60%, 100% { opacity: .35; } 30% { opacity: 1; } }\n.ask-form { flex: none; display: flex; align-items: center; margin: 0 14px 14px; padding: 4px; border-radius: 28px; background: #14181d; box-shadow: inset 0 0 0 1px #5f6873; transition: box-shadow .15s; }\n.ask-form:is(:hover, :focus-within) { box-shadow: inset 0 0 0 1px var(--body); }\n.ask-form:focus-within { box-shadow: inset 0 0 0 1.5px var(--text); }\n.ask-form input { flex: 1; min-width: 0; height: 46px; padding: 0 10px 0 16px; border: 0; background: none; color: var(--text); font: inherit; appearance: none; outline: none; }\n.ask-form input::placeholder { color: var(--muted); opacity: 1; }\n.ask-form button { flex: none; min-width: 64px; height: 46px; padding: 0 18px; border-radius: 999px; background: var(--btn); color: var(--btn-text); font-size: 16px; font-weight: 500; white-space: nowrap; transition: background .15s; }\n.ask-form button:hover { background: var(--btn-hover); }\n.ask-line { position: fixed; z-index: 51; right: 16px; bottom: calc(14px + env(safe-area-inset-bottom)); width: 392px; display: flex; align-items: flex-end; transform: translateX(var(--aside)); transition: transform .5s var(--ease), opacity .2s, visibility .2s; }\n.ask-line:not(.on) { visibility: hidden; opacity: 0; transform: translate(var(--aside), 12px); }\n.menu-open .ask-line { visibility: hidden; }\n.ask-line > i { position: absolute; inset: auto 0 0; height: 100%; border-radius: 24px; background: #0b0d10; box-shadow: inset 0 0 0 1px #3a4048; }\n.ask-tab { position: relative; flex: 1; min-width: 0; display: flex; align-items: flex-end; min-height: 48px; padding-right: 18px; border-radius: 24px; color: var(--text); text-align: left; }\n.ask-tab canvas { flex: none; width: 48px; height: 48px; }\n.ask-says { flex: 1; min-width: 0; padding: 13px 0 13px 2px; font-size: 15px; line-height: 22px; overflow-wrap: break-word; text-wrap: pretty; }\n.ask-says .w { opacity: .3; transition: opacity .28s linear; } .ask-says .w.on { opacity: 1; }\n.ask-tab svg { flex: none; margin: 16px 0; color: var(--body); transition: transform .35s var(--ease), color .15s; }\n.ask-line .ask-x { position: relative; width: 48px; height: 48px; margin-left: -8px; }\n.ask-line:not(.is-rest) :is(.ask-x, .ask-tab svg) { display: none; }\n.is-rest .ask-tab { padding-right: 12px; }\n@media (hover: hover) { .ask-tab:hover svg { color: #fff; transform: translateY(-3px); } .ask-line .ask-x:hover { background: none; } }\n.ask-line :focus-visible { outline: 2px solid var(--text); outline-offset: -4px; border-radius: 24px; }\n.ask-tip { position: absolute; right: calc(var(--ask-x) + var(--x, 0px)); bottom: calc(16px + var(--y, 0px) + env(safe-area-inset-bottom)); display: flex; align-items: center; height: 36px; border-radius: 999px; background: var(--btn); color: var(--btn-text); font-size: 14px; line-height: 1; font-weight: 500; white-space: nowrap; pointer-events: auto; transition: transform .5s var(--ease), opacity .2s; }\n.ask-tip[hidden] { display: none; }\n.ask-tip:not(.on) { transform: translateX(14px); opacity: 0; }\n.ask-tip button { position: relative; height: 44px; padding: 0 0 0 16px; }\n.ask-tip .ask-tip-x { display: grid; place-items: center; width: 44px; padding: 0; }\n.ask-tip-x svg { width: 13px; height: 13px; }\n.ask-tip :focus-visible { outline: 2px solid var(--btn-text); outline-offset: -7px; border-radius: 999px; }\n.ask-tip button:hover { opacity: .75; }\n@media (max-width: 1000px) {\n.ask { left: 0; right: 0; bottom: 0; width: auto; max-width: 640px; height: auto; margin: 0 auto; border-radius: 22px 22px 0 0; background: #0b0d10; -webkit-backdrop-filter: none; backdrop-filter: none; box-shadow: 0 -1px 0 #3a4048, 0 60vh 0 #0b0d10, 0 -14px 44px rgba(0, 0, 0, .3); transition: none; }\n.ask.is-away, .ask-line.is-away { visibility: hidden; }\n.ask-line { left: 14px; right: 14px; width: auto; max-width: 612px; margin: 0 auto; }\n.ask-head { touch-action: none; min-height: 68px; padding-block: 8px; }\n.ask-log { padding-block: 16px 12px; }\n.ask-title { font-size: 26px; }\n.ask-hello { margin-top: 8px; }\n.ask-next { margin-top: 14px; }\n.ask-next button { min-height: 48px; }\n.ask-ex:last-child { min-height: 0; }\n.ask-form { margin-bottom: calc(12px + env(safe-area-inset-bottom)); }\n.ask-sheet body { padding-bottom: var(--ask-h); }\n.ask-sheet #rules[data-rule] .stage .shell { padding-bottom: calc(var(--ask-h) + 18px); }\n}\n@media (max-width: 400px) { .ask-head { gap: 8px; padding-inline: 12px 4px; } .ask-face { width: 42px; height: 42px; } .ask-name { font-size: 15px; } }\n@media (prefers-reduced-motion: reduce) { .ask, .ask *, .ask-line, .ask-line * { transition: none !important; } }\n.motion-off :is(.ask, .ask *, .ask-line, .ask-line *) { transition: none !important; }\n@media print { .ask, .ask-line, .ask-map { display: none; } }\n")); map = el("canvas", "ask-map"); c = map.getContext("2d"); map.setAttribute("aria-hidden", "true"); map.hidden = true;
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
if ("ResizeObserver" in window) new ResizeObserver(function () {
if (!target || !fade || trip || busy || !isOpen || wide !== big.matches || Math.abs(window.scrollY - rest[0]) > 4 || Math.abs(mark() - rest[1]) < 2) return;
window.scrollTo({ top: goal(target), behavior: "instant" }); stay(); wake();
}).observe($("main") || body);
}
function mode(asks) {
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
function raise(from) {
var ex = log.lastElementChild; box.hidden = false; btn.setAttribute("aria-expanded", "true"); stand(); morph(true, from); if (ex.matches(".ask-ex")) log.scrollTop = top(ex);
(wide ? input : box).focus({ preventScroll: true });
}
function close(quiet) {
if (!isOpen) return;
var f = document.activeElement, inside = own(f) || f === body, was = folded;
isOpen = A.open = folded = false; halt(); turn++; busy = false; out(); btn.setAttribute("aria-expanded", "false"); lay(false);
if (inside) f.blur();
side(false); if (!was) morph(false, btn); stand(); if (quiet === true) return; if (inside) { A.place(true); btn.focus({ preventScroll: true }); } else A.place();
}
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
function side(left) { [box, line].forEach(function (e) { e.style.setProperty("--aside", left ? -(window.innerWidth - 424) + "px" : "0px"); }); }
function stand() { wide = big.matches; if (!wide) side(false); fit(); }
var tuck = 0, seat = null, rested = false;
function lay(on) { clearTimeout(tuck); line.classList.toggle("on", on); if (on) line.hidden = false; else { seat = null; setTimeout(function () { if (!folded) line.hidden = true; }, 220); } }
function fold(texts) {
var inside = box.contains(document.activeElement), was = folded, seen = box.classList.contains("on"); folded = true; rested = false; lay(true); line.classList.remove("is-rest"); says.style.opacity = 0; room = 0;
texts.forEach(function (t) { says.textContent = t; room = Math.max(room, window.innerHeight - line.offsetTop); }); room += 12; says.textContent = ""; says.style.opacity = "";
btn.setAttribute("aria-expanded", "false"); if (!was) { if (inside || !seen) tab.focus({ preventScroll: true }); if (seen) morph(false, line); else box.hidden = true; } stand();
}
function tells(text, quick) {
var a = line.offsetHeight, b, words = []; says.textContent = ""; line.classList.toggle("is-rest", rested);
text.split(" ").forEach(function (t, i) { var w = el("span", quick ? "w on" : "w", t); says.append(i ? " " : "", w); words.push(w); });
b = line.offsetHeight; if (!still() && line.classList.contains("on")) {
if (a !== b) { plate.style.height = Math.max(a, b) + "px"; plate.animate([{ clipPath: "inset(" + Math.max(0, b - a) + "px 0 0 0 round 24px)" }, { clipPath: "inset(" + Math.max(0, a - b) + "px 0 0 0 round 24px)" }], { duration: 320, easing: EASE }).onfinish = function () { plate.style.height = ""; }; }
if (quick) says.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: EASE });
}
return words;
}
function settle() { if (!folded || rested) return; clearTimeout(tuck); rested = true; if (seat) tells(seat.name + ": " + U.here, true); out(); }
function later(text) { clearTimeout(tuck); tuck = setTimeout(settle, Math.max(2600, text.split(" ").length * 210)); }
function unfold() { if (!folded) return; halt(); folded = false; out(); clearTimeout(tuck); raise(line); lay(false); }
function visit(p) {
var els = find(p); halt(); if (!wide || lies(els)) { fold([called(p) + ": " + U.here]); seat = { els: els, name: called(p) }; rested = true; tells(seat.name + ": " + U.here, true); tuck = setTimeout(out, 3600); } go(els);
}
var room = 0, tall = 0;
function tell(h) { if (h !== tall) { tall = h; if (h) root.style.setProperty("--ask-h", h + "px"); root.classList.toggle("ask-sheet", h > 0); if ($("#rules[data-rule]")) window.dispatchEvent(new Event("resize")); } }
function fit() {
var s = box.style, was = box.offsetHeight; s.top = s.bottom = "";
var h = vv ? vv.height : window.innerHeight, keys = isOpen && !wide && vv && vv.scale < 1.05 && root.clientHeight - h > 120, off = keys && !box.contains(document.activeElement);
box.classList.toggle("is-away", !!off); line.classList.toggle("is-away", !!off);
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
if (own(e.target)) fit(); else if (e.target.form && !busy && !giving) close();
});
document.addEventListener("keydown", function (e) { if (e.key === "Escape" && isOpen && !body.classList.contains("menu-open") && !root.classList.contains("menu-open") && !$("dialog[open]")) close(); });
function pulls() {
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
function rect(els) {
var r = null;
els.forEach(function (e) { var b = e.getBoundingClientRect(); r = r ? { l: Math.min(r.l, b.left), t: Math.min(r.t, b.top), r: Math.max(r.r, b.right), b: Math.max(r.b, b.bottom) } : { l: b.left, t: b.top, r: b.right, b: b.bottom }; });
return r;
}
function zone() {
var h = bar ? Math.max(0, bar.getBoundingClientRect().bottom) : 0;
return { l: 0, t: h, r: root.clientWidth, b: window.innerHeight - (folded ? room : isOpen && !wide ? box.offsetHeight : 0) };
}
function goal(els) {
var stage = els[0].closest("#rules .stage"), sec = stage && stage.parentElement, z = zone(), r = rect(els), y;
if (stage && sec.hasAttribute("data-rule")) {
var li = els[0].closest("li"), n = li ? [].indexOf.call(li.parentElement.children, li) : 0;
y = window.scrollY + sec.getBoundingClientRect().top - (parseFloat(getComputedStyle(stage).top) || 0) + (sec.offsetHeight - stage.offsetHeight) * [.17, .5, .97][n];
} else y = window.scrollY + r.t - z.t - (high ? 24 : Math.max(20, (z.b - z.t - (r.b - r.t)) * (wide ? .42 : .5)));
return Math.round(lim(y, 0, root.scrollHeight - window.innerHeight));
}
var high = false;
function lies(els) { high = false; var n = els.length ? aside(els, goal(els), false, true) : 0; high = false; return n > 0; }
function aside(els, y, keep, dry) {
if (!wide) return 0;
var fixed = els[0].closest("#rules[data-rule] .stage"), by = fixed ? fixed.getBoundingClientRect().top - (parseFloat(getComputedStyle(fixed).top) || 0) : y - window.scrollY, w = 392, H = window.innerHeight, up = folded ? H - room : H - box.offsetHeight - 32, q = document.createRange(), left = 0, right = 0;
function over(b, x) { return Math.max(0, Math.min(b.right, x + w + 16) - Math.max(b.left, x - 16)) * Math.max(0, Math.min(b.bottom - by, H) - Math.max(b.top - by, up)); }
function add(b) { left += over(b, 16); right += over(b, window.innerWidth - w - 16); }
var whole = els[0].closest("article"); (whole ? [whole] : els).forEach(function (e) {
$$("img, video, canvas, .tg", e).forEach(function (m) { m = m.getBoundingClientRect(); if (m.width > 99) add(m); });
var t, walk = document.createTreeWalker(e, 4);
while ((t = walk.nextNode())) if (t.data.trim()) { q.selectNodeContents(t); [].forEach.call(q.getClientRects(), add); }
});
if (left && right && !high && !fixed && !keep && !folded) { high = true; return aside(els, goal(els), keep, dry); }
if (!dry) side(right > left); return Math.min(left, right);
}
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
c.globalCompositeOperation = "source-over"; spot(L, 20, 70, .07 * L.a, "220,230,240");
var b = (folded ? line : box).getBoundingClientRect(); (folded ? face2 : face).look((L.x - b.left - 44) / 420, (L.y - b.top - 36) / 320);
}
function mark() { return (target[0].closest("[data-rule]") || target[0]).getBoundingClientRect().top; }
function stay() { rest = [window.scrollY, mark()]; }
function ease(p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
function wish() {
var r = rect(target), z = zone(), near = r.b > z.t + 8 && r.t < z.b - 8 && (!trip || trip.p > .7), t = Math.max(r.t, z.t), b = Math.min(r.b, z.b), l = Math.max(r.l, z.l), g = Math.min(r.r, z.r);
return near ? { x: (l + g) / 2, y: (t + b) / 2, w: Math.max(40, g - l), h: Math.max(30, b - t), ok: true } : { x: lim((l + g) / 2, z.l + 70, z.r - 70), y: lim((r.t + r.b) / 2, z.t + 60, z.b - 60), w: 60, h: 60 };
}
function step(now) {
raf = 0; var dt = last ? Math.min(48, now - last) : 16, o, k, kw, settled; last = now;
if (trip) {
trip.p = lim((now - trip.t) / trip.ms, 0, 1);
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
if (still()) {
trip = null; fade = finish || busy ? 1 : CALM; window.scrollTo({ top: goal(els), behavior: "instant" }); stay();
requestAnimationFrame(function () { if (target !== els || !fade) return; if (rect(els).t > zone().b) window.scrollTo({ top: goal(els), behavior: "instant" }); stay(); var o = wish(); tail = []; L = { x: o.x, y: o.y, w: o.w, h: o.h, a: fade }; draw(); if (then) then(); });
return;
}
if (!fade || L.a < .05) { var b = (folded ? line : box).getBoundingClientRect(); L.x = b.left + 28; L.y = b.top + 10; L.w = L.h = 40; }
fade = finish || busy ? 1 : CALM; arrived = then || null;
var way = Math.abs(goal(els) - window.scrollY);
trip = way > 4 ? { y: window.scrollY, t: performance.now(), p: 0, ms: lim(420 + Math.sqrt(way) * 15, 500, 1600) } : null;
if (!trip) stay();
wake();
}
function out() { fade = 0; trip = null; arrived = null; if (!folded) side(false); if (still()) { L.a = 0; draw(); map.hidden = true; target = null; } else wake(); }
function mine(e) { if (!isOpen || busy || own(e.target)) return; var look = e.type !== "pointerdown"; if (target) { halt(); if (look) out(); } if (folded && look) settle(); }
["wheel", "touchmove"].forEach(function (n) { window.addEventListener(n, mine, { passive: true }); });
window.addEventListener("keydown", function (e) { if (/^(Page|Arrow|Home|End| $)/.test(e.key) && !(e.target.form)) mine(e); });
window.addEventListener("pointerdown", mine, { passive: true });
window.addEventListener("scroll", function () {
if (folded && rested && seat && !trip) { var r = rect(seat.els), z = zone(); if (r.b < z.t || r.t > z.b) { close(true); return; } }
if (!target) return; if (!trip && !busy && fade && Math.abs(mark() - rest[1]) > 160) { out(); settle(); } wake(); }, { passive: true });
window.addEventListener("themechange", function () { if (L.a) draw(); });
var turn = 0, finish = null, busy = false, giving = false, WORD = 32, past = [];
function halt() { if (finish) finish(true); trip = null; arrived = null; }
function wait(ms, id) { return new Promise(function (ok) { setTimeout(function () { if (id === turn) ok(); }, ms); }); }
function roll(top) { log.scrollTo({ top: top, behavior: still() ? "instant" : "smooth" }); }
function begin(words) {
if (finish) finish(true);
turn++; $$(".ask-next, .ask-hi, .ask-wait", log).forEach(function (u) { u.remove(); });
var ex = el("div", "ask-ex"); if (words) ex.append(el("p", "ask-q", words)); log.append(ex); return ex;
}
function top(ex) { return ex.offsetTop - log.offsetTop - parseFloat(getComputedStyle(log).paddingTop); }
function show(p, from) {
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
finish = function (stay) {
if (over) return; over = true; turn++; finish = null;
lines.forEach(function (s) { s.p.classList.add("on"); s.w.forEach(function (w) { w.classList.add("on"); }); }); ex.classList.add("done"); $$(".w", says).forEach(function (w) { w.classList.add("on"); });
if (more || did.firstChild) show(more || did, at1);
if (low && folded && (still() || quick)) { stay = true; sit(here[0]); tells(here[0].t, true); go(seat.els); }
if (low && folded) later(says.textContent); if (fade) { fade = CALM; wake(); }
if (!stay) { var end = lines.filter(function (s) { return s.at; }).pop(), els = end && find(end.at); if (els && els.length && !(target && target[0] === els[0])) go(els); }
};
ex.addEventListener("click", function (e) { if (!over && !e.target.closest("button")) finish(); });
if (a.id === "write" && !wide) { finish(true); return; }
if (still() || quick) { at1 = lines[0].p; finish(); return; }
(async function () {
for (var i = 0; i < lines.length; i++) {
var s = lines[i], els = s.at ? find(s.at) : [], there = new Promise(function (ok) { go(els, ok); });
await wait(i ? 260 : 180, id);
s.p.classList.add("on"); show(s.p); sit(s); var l = low && folded ? tells(s.t) : [];
for (var j = 0; j < s.w.length; j++) { s.w[j].classList.add("on"); if (l[j]) l[j].classList.add("on"); await wait(WORD, id); }
await Promise.race([there, new Promise(function (ok) { setTimeout(ok, 2600); })]); if (id !== turn) return;
if (i < lines.length - 1) await wait(low ? Math.max(1400, s.w.length * 190) : Math.max(700, s.w.length * 95), id);
}
finish(true);
})();
}
function ask(words, id, quick) {
if (busy) return;
var ex = begin(words), now = turn, asks = id === "write", dots;
mode(asks); if (asks && !quick) { input.value = ""; input.focus({ preventScroll: true }); }
else if (!wide || quick) { if (document.activeElement === input) input.blur(); if (box.classList.contains("on")) box.focus({ preventScroll: true }); }
if (!asks && at.dataset.ask) { dots = el("p", "ask-a ask-wait on"); dots.append(el("i"), el("i"), el("i"), el("span", "vh", U.wait)); ex.append(dots); fit(); roll(top(ex)); }
(asks || quick ? Promise.resolve(prepared(words)) : reply(words, YK.lang, past)).then(function (a) {
if (now !== turn || !isOpen) return;
if (dots) dots.remove(); if (a.id === "write") mode(true);
past.push({ q: words.slice(0, 500), text: a.text }); say(ex, a, quick);
});
}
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
var tip = $(".ask-tip", at), KEY = "yk-ask", spoke = YK.params.get("ask") !== null, undo = null, over = function () {}, tries = 0, seen = "";
try { spoke = spoke || !!sessionStorage.getItem(KEY); } catch (e) {}
function drop() { spoke = true; tip.classList.remove("on"); setTimeout(function () { tip.hidden = true; }, 300); over(); }
function onArt(r) { return window.innerWidth > 900 && [].some.call(document.querySelectorAll(".sce, .p-copy"), function (e) { var c = e.getBoundingClientRect(); return c.width && c.right > r.left && c.left < r.right && c.bottom > r.top && c.top < r.bottom; }); }
function speak(done) {
over = done || over; if (spoke || A.open) { over(); return; }
var s = A.side(), w = at.classList.contains("has-word") ? s.w : s.d, ok = false, ways, r, here; tip.hidden = false;
function box() { var q = at.getBoundingClientRect(), x = q.left + tip.offsetLeft, y = q.top + tip.offsetTop; return { left: x, top: y, right: x + tip.offsetWidth, bottom: y + tip.offsetHeight }; }
ways = [[w + 8, (s.d - tip.offsetHeight) / 2], [0, 8], [0, 20], [0, 32], [0, 44], [0, 60], [0, 76]].map(function (g, i) { return i ? [0, s.d + g[1]] : g; });
if (at.dataset.at === "out") ok = ways.some(function (g, i) { tip.style.setProperty("--x", g[0] + "px"); tip.style.setProperty("--y", s.up + g[1] + "px"); r = box(); here = i + " " + Math.round(window.scrollY); return r.left > 8 && r.top > 90 && !onArt(r) && A.clear(r.left - 4, r.top - 2, r.right + 4, r.bottom + 2); });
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
