/* Variant B "Proof Terminal": terminal typing, count-up, reveals, Human/Machine mode, FAQ, lightbox, copy. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };

  /* header hairline on scroll */
  var hdr = $('.hdr');
  var onScroll = function () { hdr.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* clipboard with a select-text fallback */
  function copyText(text, el) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (ok, fail) {
      try {
        var r = doc.createRange(); r.selectNodeContents(el);
        var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
        doc.execCommand('copy') ? ok() : fail();
      } catch (e) { fail(e); }
    });
  }
  function flash(btn, label) {
    var old = btn.dataset.label || btn.textContent;
    btn.dataset.label = old;
    btn.textContent = label;
    clearTimeout(btn._t);
    btn._t = setTimeout(function () { btn.textContent = old; }, 2000);
  }

  var copyMail = $('#copy-mail');
  if (copyMail) copyMail.addEventListener('click', function () {
    copyText(copyMail.dataset.copy, $('#mail')).then(function () { flash(copyMail, 'Copied'); }, function () { flash(copyMail, 'Select and copy'); });
  });

  /* Human / Machine */
  var human = $('#human'), machine = $('#machine'), mdOut = $('#md-out');
  var mdLoaded = false;
  function loadMd() {
    if (mdLoaded) return;
    mdLoaded = true;
    var fallback = ($('#profile-md') || {}).textContent || '';
    mdOut.textContent = fallback.trim();
    if (!window.fetch) return;
    fetch('/profile.md', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    }).then(function (t) { if (t.trim()) mdOut.textContent = t.trim(); }).catch(function () {});
  }
  function setMode(mode, opts) {
    opts = opts || {};
    var isM = mode === 'machine';
    root.classList.toggle('is-machine', isM);
    machine.hidden = !isM;
    human.hidden = isM;
    $$('.mode-b').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === mode)); });
    try { localStorage.setItem('yk-mode', mode); } catch (e) {}
    if (isM) {
      loadMd();
      if (location.hash !== '#machine') history.replaceState(null, '', '#machine');
    } else if (location.hash === '#machine') {
      history.replaceState(null, '', location.pathname + location.search);
    }
    if (opts.focus) {
      window.scrollTo(0, 0);
      var h = isM ? $('#machine-h') : $('#hero-h');
      if (h) h.focus({ preventScroll: true });
    }
  }
  $$('.mode-b').forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.getAttribute('aria-pressed') === 'true') return;
      setMode(b.dataset.mode, { focus: true });
    });
  });
  setMode(root.classList.contains('is-machine') ? 'machine' : 'human');
  window.addEventListener('hashchange', function () {
    if (location.hash === '#machine') setMode('machine', { focus: true });
    else if (root.classList.contains('is-machine')) {
      var target = location.hash;
      setMode('human');
      var el = target && doc.getElementById(target.slice(1));
      if (el) el.scrollIntoView();
    }
  });
  /* in machine mode, section links switch back to the human page */
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function () {
      if (root.classList.contains('is-machine') && a.getAttribute('href') !== '#machine') setMode('human');
    });
  });

  var copyMd = $('#copy-md');
  if (copyMd) copyMd.addEventListener('click', function () {
    loadMd();
    copyText(mdOut.textContent, mdOut).then(function () { flash(copyMd, 'Copied'); }, function () { flash(copyMd, 'Select and copy'); });
  });

  /* terminal typing: about 3.9 s in total */
  var term = $('#term'), att = $('.att');
  function typeTerminal() {
    var lines = $$('.tl', term), i = 0, CH = 6, OUT = 120, GAP = 50;
    lines.forEach(function (l) {
      var c = $('.cmd', l);
      if (c) { var t = c.textContent; c.dataset.t = t; c.innerHTML = '<span class="typed"></span><span class="rest"></span>'; $('.rest', c).textContent = t; }
    });
    term.classList.add('is-typing');
    att.classList.add('is-wait');
    function next() {
      if (i >= lines.length) { done(); return; }
      var l = lines[i++], c = $('.cmd', l);
      l.classList.add('on');
      if (!c) { setTimeout(next, l.classList.contains('out') ? GAP : 0); return; }
      var t = c.dataset.t, t0 = performance.now(), typed = $('.typed', c), rest = $('.rest', c);
      (function tick() {
        // by elapsed time, not by timer ticks: a slow frame types more letters at once instead of stretching the line
        var n = Math.min(t.length, 1 + Math.floor((performance.now() - t0) / CH));
        typed.textContent = t.slice(0, n); rest.textContent = t.slice(n);
        if (n < t.length) requestAnimationFrame(tick); else setTimeout(next, OUT);
      })();
    }
    function done() {
      term.classList.remove('is-typing');
      setTimeout(function () { att.classList.remove('is-wait'); }, 120);
    }
    setTimeout(next, 100);
  }
  if (term && !reduce && !root.classList.contains('is-machine')) typeTerminal();

  /* count-up */
  function countUp(el) {
    var to = +el.dataset.count, suf = el.dataset.suffix || '', t0 = null, dur = 1300;
    function f(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(to * e).toLocaleString('en-US') + (p === 1 ? suf : '');
      if (p < 1) requestAnimationFrame(f);
    }
    requestAnimationFrame(f);
  }

  /* reveals + count-up through one observer; visible fallback without it */
  var rv = $$('.rv'), nums = $$('[data-count]');
  if (reduce || !('IntersectionObserver' in window)) {
    rv.forEach(function (e) { e.classList.add('in'); });
  } else {
    var groups = new Map();
    rv.forEach(function (e) {
      var p = e.parentElement, k = groups.get(p) || 0;
      e.style.setProperty('--d', Math.min(k, 6) * 50 + 'ms');
      groups.set(p, k + 1);
    });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        if (en.target.dataset.count) countUp(en.target); else en.target.classList.add('in');
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    rv.forEach(function (e) { io.observe(e); });
    nums.forEach(function (e) { io.observe(e); });
    /* safety: anything still hidden after 4 s becomes visible in place when scrolled to */
    setTimeout(function () {
      rv.forEach(function (e) {
        var r = e.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) e.classList.add('in');
      });
    }, 4000);
  }

  /* marquee: duplicate each track once for a seamless loop */
  if (!reduce) $$('.mq-row').forEach(function (row) {
    var t = $('.mq-track', row), c = t.cloneNode(true);
    c.setAttribute('aria-hidden', 'true');
    row.appendChild(c);
  });

  /* FAQ height animation */
  $$('.q').forEach(function (d) {
    var s = $('summary', d), a = $('.q-a', d);
    d.classList.add('js-q');
    s.addEventListener('click', function (ev) {
      if (reduce) { d.classList.toggle('is-open', !d.open); return; }
      ev.preventDefault();
      if (d.open) {
        d.classList.remove('is-open');
        var end = function (e) {
          if (e && e.target !== a) return;
          a.removeEventListener('transitionend', end);
          if (!d.classList.contains('is-open')) d.open = false;
        };
        a.addEventListener('transitionend', end);
        setTimeout(end, 600);
      } else {
        d.open = true;
        requestAnimationFrame(function () { requestAnimationFrame(function () { d.classList.add('is-open'); }); });
      }
    });
  });

  /* screenshot lightbox */
  var lb = $('#lb'), lbImg = $('#lb-img'), lbCap = $('#lb-cap');
  if (lb && typeof lb.showModal === 'function') {
    $$('a[data-lb]').forEach(function (a) {
      a.addEventListener('click', function (ev) {
        ev.preventDefault();
        lbImg.width = +a.dataset.w; lbImg.height = +a.dataset.h;
        lbImg.src = a.getAttribute('href');
        lbImg.alt = a.dataset.alt;
        lbCap.textContent = a.dataset.alt;
        lb.showModal();
      });
    });
    lb.addEventListener('click', function (ev) { if (ev.target === lb) lb.close(); });
  }
})();
