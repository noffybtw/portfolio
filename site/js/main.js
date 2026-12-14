/* Page behaviour: header state, Human / Machine mode, clock, copy buttons, reveals, decode labels, count-up. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var header = document.querySelector('.site-header');

  // ---- header: solid bar once the page moves ----
  function onScroll() { header.classList.toggle('is-stuck', window.scrollY > 24); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---- Human / Machine ----
  var human = document.getElementById('human');
  var machine = document.getElementById('machine');
  var mdOut = document.getElementById('md-out');
  var buttons = document.querySelectorAll('.mode-btn');
  var mdText = '';
  var embedded = document.getElementById('profile-md');

  function loadMd() {
    if (mdText) return;
    mdText = embedded ? embedded.textContent.replace(/^\n+/, '') : '';
    mdOut.textContent = mdText;
    if (!window.fetch) return;
    fetch('/profile.md', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    }).then(function (t) { if (t && t.indexOf('Yaroslav') > -1) { mdText = t; mdOut.textContent = t; } }).catch(function () {});
  }

  function setMode(mode, opts) {
    opts = opts || {};
    var isM = mode === 'machine';
    root.classList.toggle('is-machine', isM);
    human.hidden = isM;
    machine.hidden = !isM;
    for (var i = 0; i < buttons.length; i++) buttons[i].setAttribute('aria-pressed', String(buttons[i].getAttribute('data-mode') === mode));
    try { localStorage.setItem('yk-mode', mode); } catch (e) {}
    if (!opts.keepHash) {
      var url = location.pathname + location.search + (isM ? '#machine' : '');
      history.replaceState(null, '', url);
    }
    if (isM) loadMd();
    if (!opts.keepScroll) window.scrollTo(0, 0);
    onScroll();
    if (opts.focus) {
      var target = isM ? document.getElementById('machine-title') : document.getElementById('hero-title');
      if (!isM) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
  }
  for (var b = 0; b < buttons.length; b++) {
    buttons[b].addEventListener('click', function () {
      var m = this.getAttribute('data-mode');
      if (m === (root.classList.contains('is-machine') ? 'machine' : 'human')) return;
      setMode(m, { focus: true });
    });
  }
  var initial = location.hash === '#machine' ? 'machine' : (root.classList.contains('is-machine') ? 'machine' : 'human');
  setMode(initial, { keepHash: location.hash && location.hash !== '#machine', keepScroll: true });
  window.addEventListener('hashchange', function () {
    if (location.hash === '#machine') setMode('machine', { focus: true });
    else if (root.classList.contains('is-machine') && location.hash) {
      var id = location.hash; setMode('human', { keepHash: true });
      var el = document.querySelector(id); if (el) el.scrollIntoView();
    }
  });
  // in-page links while the machine view is open: switch back first
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href^="#"]');
    if (!a || !root.classList.contains('is-machine')) return;
    var id = a.getAttribute('href');
    if (id === '#machine' || id === '#main') return;
    ev.preventDefault();
    setMode('human', { keepHash: true });
    var el = id === '#top' ? null : document.querySelector(id);
    history.replaceState(null, '', location.pathname + (el ? id : ''));
    if (el) el.scrollIntoView({ behavior: 'auto' });
  });

  // ---- clipboard ----
  function copy(text, btn, label) {
    function done(ok) {
      btn.textContent = ok ? 'Copied' : 'Press Ctrl+C';
      setTimeout(function () { btn.textContent = label; }, 2000);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { fallback(); });
    } else fallback();
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      if (!ok) {
        var addr = document.getElementById('email-addr');
        if (label === 'Copy email' && addr) { var r = document.createRange(); r.selectNodeContents(addr); var s = getSelection(); s.removeAllRanges(); s.addRange(r); }
      }
      done(ok);
    }
  }
  var ce = document.getElementById('copy-email');
  if (ce) ce.addEventListener('click', function () { copy(ce.getAttribute('data-copy'), ce, 'Copy email'); });
  var cm = document.getElementById('copy-md');
  if (cm) cm.addEventListener('click', function () { loadMd(); copy(mdText, cm, 'Copy for AI'); });

  // ---- clock, Europe/Prague ----
  var clocks = document.querySelectorAll('[data-clock]');
  if (clocks.length && window.Intl) {
    var fmt;
    try { fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Prague', hour: '2-digit', minute: '2-digit', hour12: false }); } catch (e) {}
    var tickClock = function () { if (!fmt) return; var s = fmt.format(new Date()); for (var i = 0; i < clocks.length; i++) clocks[i].textContent = s; };
    tickClock(); setInterval(tickClock, 15000);
  }

  // ---- decode: mono labels shuffle through glyphs, then settle (<= 450 ms) ----
  var GLYPHS = '/0123456789ABCDEFGHJKLMNPRSTUVXYZ#%<>_';
  function decode(el) {
    if (reduce || el.dataset.done) return;
    el.dataset.done = '1';
    var final = el.textContent, n = final.length, t0 = performance.now(), dur = Math.min(450, 160 + n * 8);
    el.setAttribute('aria-label', final);
    function step(now) {
      var p = Math.min(1, (now - t0) / dur), settled = Math.floor(p * n), out = '';
      for (var i = 0; i < n; i++) {
        var c = final[i];
        out += i < settled || c === ' ' || c === '·' ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
      if (p < 1) requestAnimationFrame(step); else { el.textContent = final; el.removeAttribute('aria-label'); }
    }
    requestAnimationFrame(step);
  }

  // ---- count-up for metric tiles (the final number is in the HTML) ----
  function countUp(el) {
    if (reduce || el.dataset.done) return;
    el.dataset.done = '1';
    var to = parseFloat(el.getAttribute('data-count')), dec = parseInt(el.getAttribute('data-dec') || '0', 10);
    var suf = el.getAttribute('data-suffix') || '', final = el.textContent, t0 = performance.now(), dur = 1100;
    function step(now) {
      var p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      el.textContent = (dec ? (to * e).toFixed(dec) : Math.round(to * e).toLocaleString('en-US')) + suf;
      if (p < 1) requestAnimationFrame(step); else el.textContent = final;
    }
    el.textContent = (0).toFixed(dec) + suf;
    requestAnimationFrame(step);
  }

  // ---- reveals ----
  var rv = document.querySelectorAll('.rv');
  function show(el) {
    el.classList.add('in');
    var d = el.querySelectorAll('[data-decode]'); for (var i = 0; i < d.length; i++) decode(d[i]);
    var c = el.querySelectorAll('[data-count]'); for (var j = 0; j < c.length; j++) countUp(c[j]);
  }
  if (!('IntersectionObserver' in window) || reduce) {
    for (var r = 0; r < rv.length; r++) rv[r].classList.add('in');
  } else {
    var fired = false;
    var io = new IntersectionObserver(function (entries) {
      fired = true;
      entries.forEach(function (en) { if (en.isIntersecting) { show(en.target); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    for (var k = 0; k < rv.length; k++) io.observe(rv[k]);
    // safety net: if the observer never reports, show everything
    setTimeout(function () { if (!fired) for (var i = 0; i < rv.length; i++) rv[i].classList.add('in'); }, 1500);
    var eb = document.querySelector('.eyebrow[data-decode]');
    if (eb) decode(eb);
  }
})();
