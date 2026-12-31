/* film.js - the recording of a project (film.html), on its page and in the window of the home page: one button on the first picture, the controls of the browser come with the press.
   The moments beside it light up as the film reaches them, a press on one goes there. YK.film(root) for what a script adds later */
(function () {
  "use strict";
  var YK = window.YK;
  YK.film = function (root) {
    [].forEach.call(root.querySelectorAll(".c-film"), function (sec) {
      var box = sec.querySelector(".fm-box"), v = box.querySelector("video"), rows = [].slice.call(sec.querySelectorAll(".fm-marks li")), big = document.createElement("button");
      function go(at) {
        big.hidden = true; v.controls = true;
        if (at !== undefined) { if (v.readyState) v.currentTime = at; else v.addEventListener("loadedmetadata", function () { v.currentTime = at; }, { once: true }); }
        var p = v.play(); if (p) p.catch(function () {});              // refused or no file: the controls of the browser are there
      }
      function light() { var now = -1; if (!v.ended && (v.currentTime || !v.paused)) rows.forEach(function (li, i) { if (v.currentTime >= li.dataset.at - .05) now = i; }); rows.forEach(function (li, i) { li.classList.toggle("on", i === now); }); }
      big.type = "button"; big.className = "fm-play"; big.setAttribute("aria-label", box.dataset.play);
      big.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.2v13.6L19 12z"/></svg>';
      big.addEventListener("click", function () { go(); v.focus({ preventScroll: true }); });
      v.controls = false; box.appendChild(big);
      rows.forEach(function (li) {
        var b = document.createElement("button"); b.type = "button"; while (li.firstChild) b.appendChild(li.firstChild); li.appendChild(b);
        b.addEventListener("click", function () { go(+li.dataset.at); });
      });
      ["timeupdate", "play", "seeked"].forEach(function (n) { v.addEventListener(n, light); });
      v.addEventListener("ended", function () { light(); v.controls = false; big.hidden = false; v.load(); });      // back to the first picture, ready to be played again
      YK.inView(v, null, function () { v.pause(); }, { threshold: .1 });
    });
  };
  YK.film(document);
})();
