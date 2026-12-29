/* contact.js - the form: errors under their field after leaving it or sending, sending without leaving the page, thanks in place of the form.
   Everything typed stays when it fails. The street behind the form lights up while it is being filled. Without this file the browser posts the form itself. */
(function () {
  "use strict";
  var box = document.querySelector(".ct-form"), form = box && box.querySelector("form");
  if (!form) return;
  var btn = form.querySelector('[type="submit"]'), failed = form.querySelector(".ct-failed"), sent = box.querySelector(".ct-sent"), text = document.getElementById("f-message");
  var fields = [document.getElementById("f-name"), document.getElementById("f-email"), text], label = btn.textContent, busy = false;
  form.noValidate = true;

  function good(f) { var v = f.value.trim(); return f.type === "email" ? /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(v) : v !== ""; }
  function check(f) {
    var ok = good(f), e = document.getElementById(f.getAttribute("aria-describedby"));
    e.textContent = ok ? "" : e.getAttribute("data-bad");
    if (ok) f.removeAttribute("aria-invalid"); else f.setAttribute("aria-invalid", "true");
    return ok;
  }
  /* a line of text that appears between the press and the release would move the button away from under the finger */
  var down = false, wait = [];
  document.addEventListener("pointerdown", function () { down = true; }, true);
  ["pointerup", "pointercancel"].forEach(function (n) { document.addEventListener(n, function () { down = false; setTimeout(function () { wait.splice(0).forEach(function (f) { if (f !== document.activeElement && !busy) check(f); }); }, 0); }, true); });
  fields.forEach(function (f) {
    f.addEventListener("blur", function () { if (document.activeElement === f || box.classList.contains("is-sent")) return; if (down) wait.push(f); else check(f); });
    f.addEventListener("input", function () { if (f.hasAttribute("aria-invalid") && good(f)) check(f); });
  });

  /* two doors: who has come chooses the sentence above and the hint in the message field; a second press takes the choice back */
  var said = [].slice.call(document.querySelectorAll(".ct-say .ct-lead")), doors = [].slice.call(document.querySelectorAll(".ct-doors button")), told = document.querySelector(".ct-told");
  doors.forEach(function (b, i) {
    b.addEventListener("click", function () {
      var on = b.getAttribute("aria-pressed") !== "true", next = said[on ? i + 1 : 0];
      doors.forEach(function (o) { o.setAttribute("aria-pressed", o === b && on ? "true" : "false"); });
      said.forEach(function (p) { p.classList.toggle("is-on", p === next); });
      text.placeholder = on ? b.getAttribute("data-ph") : ""; told.textContent = next.textContent;
      if (window.YK.motionOn() && next.animate) next.animate([{ transform: "translateX(" + (on && i ? 24 : -24) + "px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 360, easing: "cubic-bezier(.23,1,.32,1)" });
    });
  });

  /* the message field grows with the text where the browser does not do it itself */
  if (!(window.CSS && CSS.supports("field-sizing", "content"))) text.addEventListener("input", function () { text.style.height = "auto"; text.style.height = text.scrollHeight + 1 + "px"; });

  function thanks(name) {
    if (name) sent.textContent = sent.getAttribute("data-text").replace("{name}", function () { return name; });
    box.classList.add("is-sent"); sent.focus({ preventScroll: true });
    var r = sent.getBoundingClientRect();
    if (street && window.innerWidth <= 900) window.scrollBy({ top: r.bottom - window.innerHeight + 28, behavior: "instant" });      // the thanks at the foot of the window, the lamps of the street above them
    else if (r.top < 90 || r.bottom > window.innerHeight - 20) sent.scrollIntoView({ block: "center" });
  }

  /* the street in the photo lights up with the form (contact.css): one part for every field that is filled */
  var pic = document.querySelector(".ct-pic"), street = null, spill = null, all = fields.concat(document.getElementById("f-company")), done = false;
  function lit() { if (street) [street, spill].forEach(function (e) { e.setAttribute("data-lit", done ? 4 : all.filter(good).length); }); }
  function evening() {
    var t = pic.querySelector("template"); if (street || !t || document.documentElement.classList.contains("photos-off")) return;
    var frame = t.parentNode, end = form.closest(".contact").querySelector(".ct-head");
    var copy = t.content.cloneNode(true); [].forEach.call(copy.querySelectorAll("img"), function (i) { i.loading = "eager"; });       // the section is near: a picture inside the lamp would else wait until the lamp burns
    frame.appendChild(copy); street = pic.querySelector(".street");
    spill = pic.querySelector(".spill"); pic.after(spill); lit();
    if (window.YK.lamp) window.YK.lamp(pic.parentNode, frame, frame.querySelector(".lamp"), function (x) { return window.innerWidth <= 900 || x < end.getBoundingClientRect().left - 24; });
    [].forEach.call(street.querySelectorAll(".lp"), function (l) { l.style.setProperty("--n", ORDER.indexOf(l.getAttribute("class").replace(/lp-?| /g, ""))); });
    var dusk = street.querySelector(".dusk img"), show = function () { street.classList.add("on"); };
    if (dusk.decode) dusk.decode().then(show, function () {}); else dusk.onload = show;       // no evening without its picture: the photo stays as it is
  }
  var ORDER = ["2a", "3a", "2b", "1a", "1b", "2c", "3b", "1c", "3c"];
  function arrive() {
    done = true; lit(); if (!street || !window.YK.motionOn()) return;
    street.classList.add("run"); setTimeout(function () { street.classList.remove("run"); }, 1700);
  }
  if (pic && window.CSS && CSS.supports("width", "1cqw")) window.YK.inView(pic, evening, null, { rootMargin: "80% 0px", threshold: 0 });
  form.addEventListener("input", lit); form.addEventListener("change", lit);

  function lock(on) { busy = on; btn.textContent = on ? btn.getAttribute("data-busy") : label; btn.setAttribute("aria-disabled", on ? "true" : "false"); }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (busy) return;
    var bad = fields.filter(function (f) { return !check(f); });
    if (bad.length) { bad[0].focus(); return; }
    failed.textContent = ""; lock(true);
    var stop = window.AbortController ? new AbortController() : null, id = setTimeout(function () { if (stop) stop.abort(); }, 20000);
    fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(new FormData(form)).toString(), signal: stop ? stop.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error(r.status); var name = fields[0].value.trim(); thanks(name); arrive(); form.reset(); })
      .catch(function () { failed.appendChild(form.querySelector("template").content.cloneNode(true)); })
      .finally(function () { clearTimeout(id); lock(false); });
  });
  if (window.YK.params.has("sent")) { done = true; box.classList.add("is-sent"); }
})();
