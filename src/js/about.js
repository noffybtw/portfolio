/* about.js - experience, certificates, tools, languages. The signs of the certificates are drawn by signs.js */
(function () {
  "use strict";
  var box = document.querySelector(".about"); if (!box) return;
  var certs = box.querySelector(".certs"), langs = box.querySelector(".langs");

  [].forEach.call(box.querySelectorAll("ul.xp"), function (x) { YK.inView(x, function () { x.classList.add("live"); }, function () { x.classList.remove("live"); }, { threshold: 0 }); });

  /* the lines of the languages run to their points once, when they are seen */
  if (YK.motionOn() && langs.getBoundingClientRect().top > window.innerHeight) {
    [].forEach.call(langs.children, function (li, i) { li.style.setProperty("--n", i); }); langs.classList.add("wait");
    YK.arrived(langs.children[1], function () { langs.classList.remove("wait"); });
  }

  YK.signs(certs);
})();
