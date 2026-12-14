/* 404: the hero field as one still frame, mostly noise. */
(function () {
  'use strict';
  var c = document.getElementById('nf-field');
  if (!c || !window.SignalField) return;
  function draw() { window.SignalField.renderStill(c, { time: 9, bandShift: 0.3 }); }
  draw();
  var t; window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(draw, 150); });
})();
