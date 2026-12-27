/* case.js - the project page: recordings play only on screen, the picture moves once, the title travels to the next page */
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

  function init() {
    var h1 = document.querySelector(".c-copy h1"), next = document.querySelector(".c-n");
    if (!h1) return;
    YK.vt(h1, "p-title");
    /* on the way to the next project its name becomes the title of the page */
    next.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button || !YK.motionOn()) return;
      YK.vt(h1); YK.vt(next.querySelector("b"), "p-title");
    });
    window.addEventListener("pageshow", function (e) { if (e.persisted) { YK.vt(next.querySelector("b")); YK.vt(h1, "p-title"); } });
    document.querySelectorAll("video.loop").forEach(roll);
    document.querySelectorAll(".c-pic > div").forEach(still);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
