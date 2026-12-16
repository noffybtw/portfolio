/* main.js: shared by every page. Classic script, deferred. Everything here degrades to static, readable content. */
(function () {
  var root = document.documentElement;
  var mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  var fine = matchMedia('(pointer: fine)').matches;
  var IO = 'IntersectionObserver' in window;

  /* motion state: reduced motion or the "Pause motion" toggle (stored in localStorage) */
  function still() { return mqReduce.matches || root.classList.contains('motion-off'); }
  window.__still = still;
  function emit() { document.dispatchEvent(new CustomEvent('motionchange')); }
  [].forEach.call(document.querySelectorAll('.mtoggle'), function (b) {
    function label() {
      var off = root.classList.contains('motion-off');
      b.setAttribute('aria-pressed', String(off));
      b.querySelector('span').textContent = off ? b.dataset.off : b.dataset.on;
    }
    label();
    b.addEventListener('click', function () {
      var off = !root.classList.contains('motion-off');
      root.classList.toggle('motion-off', off);
      try { localStorage.setItem('motion', off ? 'off' : 'on'); } catch (e) {}
      document.querySelectorAll('.mtoggle').forEach(function (x) { x.setAttribute('aria-pressed', String(off)); x.querySelector('span').textContent = off ? x.dataset.off : x.dataset.on; });
      emit();
    });
  });
  if (mqReduce.addEventListener) mqReduce.addEventListener('change', emit);

  /* safety net: nothing stays hidden if observers never fire */
  if (!IO) root.classList.add('settled');
  setTimeout(function () {
    [].forEach.call(document.querySelectorAll('.reveal,.rise'), function (el) {
      var r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) el.classList.add('in');
    });
  }, 1800);

  /* sticky glass pill: appears once the first screen (or the page header) has scrolled out */
  var pill = document.getElementById('spill');
  var head = document.querySelector('.hero') || document.querySelector('.cs-head');
  if (pill && head && IO) {
    var setPill = function (on) { pill.classList.toggle('on', on); if (on) pill.removeAttribute('inert'); else pill.setAttribute('inert', ''); };
    new IntersectionObserver(function (e) { setPill(!e[0].isIntersecting); }, { rootMargin: '-6% 0px 0px 0px' }).observe(head);
    var map = { work: 'work', featured: 'work', numbers: 'work', testing: 'testing', approach: 'testing', process: 'testing', about: 'about', experience: 'about', skills: 'about', certs: 'about', faq: 'about', contact: 'contact' };
    var links = {};
    [].forEach.call(pill.querySelectorAll('a.sp-l'), function (a) { links[a.getAttribute('href').split('#')[1]] = a; });
    var spy = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        for (var k in links) links[k].removeAttribute('aria-current');
        var a = links[map[en.target.id]]; if (a) a.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-45% 0px -54% 0px' });
    Object.keys(map).forEach(function (id) { var el = document.getElementById(id); if (el) spy.observe(el); });
  }

  /* menu sheet */
  var mnav = document.getElementById('mnav'), opener = null;
  function closeMenu() {
    if (!mnav || mnav.hidden) return;
    mnav.classList.remove('open');
    document.querySelectorAll('.menu').forEach(function (m) { m.setAttribute('aria-expanded', 'false'); });
    setTimeout(function () { mnav.hidden = true; }, 200);
    if (opener) opener.focus();
  }
  document.querySelectorAll('.menu').forEach(function (m) {
    m.addEventListener('click', function () {
      opener = m; mnav.hidden = false;
      requestAnimationFrame(function () { mnav.classList.add('open'); });
      m.setAttribute('aria-expanded', 'true');
      var first = mnav.querySelector('nav a'); if (first) first.focus();
    });
  });
  if (mnav) {
    mnav.addEventListener('click', function (e) { if (e.target.closest('a,[data-close]')) { opener = e.target.closest('a') ? null : opener; closeMenu(); } });
    mnav.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = mnav.querySelectorAll('a,button'), a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    });
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

  /* reveals (staggered by position among siblings) */
  var revIO = IO && new IntersectionObserver(function (es) {
    es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); revIO.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  [].forEach.call(document.querySelectorAll('.reveal,.rise'), function (el) {
    var i = 0, s = el.previousElementSibling; while (s && i < 6) { if (s.classList.contains('reveal')) i++; s = s.previousElementSibling; }
    el.style.setProperty('--d', i);
    if (revIO) revIO.observe(el);
  });

  /* headings: line-by-line mask reveal. Words are measured into lines, animated, then the original markup returns */
  function splitLines(h) {
    var orig = h.innerHTML, words = [];
    var frag = document.createDocumentFragment();
    [].forEach.call(h.childNodes, function (n) {
      var cls = n.nodeType === 1 ? n.className : '', txt = n.textContent;
      txt.split(/(\s+)/).forEach(function (w) {
        if (!w) return;
        if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(' ')); return; }
        var s = document.createElement('span'); s.textContent = w; if (cls) s.className = cls;
        s.style.display = 'inline-block'; frag.appendChild(s); words.push(s);
      });
    });
    h.innerHTML = ''; h.appendChild(frag);
    var lines = [], top = null;
    words.forEach(function (w) { var t = w.offsetTop; if (top === null || Math.abs(t - top) > 4) { lines.push([]); top = t; } lines[lines.length - 1].push(w); });
    h.innerHTML = '';
    lines.forEach(function (ws, i) {
      var l = document.createElement('span'); l.className = 'ml';
      var inner = document.createElement('span'); inner.style.setProperty('--i', i);
      ws.forEach(function (w, j) { w.style.display = ''; inner.appendChild(w); if (j < ws.length - 1) inner.appendChild(document.createTextNode(' ')); });
      l.appendChild(inner); h.appendChild(l);
    });
    h.setAttribute('aria-label', h.textContent);
    return orig;
  }
  if (IO && !still()) {
    var masks = document.querySelectorAll('.mask');
    var mIO = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        var h = en.target; mIO.unobserve(h);
        h.classList.add('in');
        setTimeout(function () { h.innerHTML = h._orig; h.removeAttribute('aria-label'); h.classList.remove('mask-ready', 'in'); }, 1400 + 90 * 4);
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    var doMasks = function () {
      [].forEach.call(masks, function (h) {
        var r = h.getBoundingClientRect(); if (r.top < innerHeight * 0.9) return; /* already on screen: leave it */
        h._orig = splitLines(h); h.classList.add('mask-ready'); mIO.observe(h);
      });
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(doMasks); else doMasks();
  }

  /* count-up for big numbers, once in view; final text always restored exactly */
  function fmt(el, v) {
    var d = +el.dataset.dec, s = v.toFixed(d), parts = s.split('.'), g = el.dataset.group;
    var i = parts[0]; if (g) i = i.replace(/\B(?=(\d{3})+(?!\d))/g, g);
    return el.dataset.pre + i + (d ? el.dataset.decsep + parts[1] : '') + el.dataset.suf;
  }
  function countUp(el) {
    if (still() || !el.dataset.to) return;
    var to = +el.dataset.to, t0 = 0, dur = 1100;
    function tick(ts) {
      if (!t0) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = p < 1 ? fmt(el, to * e) : el.dataset.final;
      if (p < 1) requestAnimationFrame(tick);
    }
    el.textContent = fmt(el, 0);
    requestAnimationFrame(tick);
  }
  if (IO) {
    var cIO = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { cIO.unobserve(en.target); countUp(en.target); } });
    }, { threshold: 0.6 });
    document.querySelectorAll('.num[data-to]').forEach(function (n) { cIO.observe(n); });
  }

  /* loop videos: poster first, play only in view (or on hover), paused off-screen, hidden tab or paused motion */
  var vids = [].slice.call(document.querySelectorAll('video.loopv'));
  function playV(v) { if (v.preload !== 'auto') v.preload = 'auto'; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  function syncBtn(v) { var b = v.parentNode.querySelector('.vbtn'); if (!b) return; var on = !v.paused; b.setAttribute('aria-pressed', String(on)); b.querySelector('.sr').textContent = on ? b.dataset.pause : b.dataset.play; }
  function decide(v) {
    var want = v._user === 'play' || (v._user !== 'pause' && !still() && (v._vis || v._hover));
    if (document.hidden || !v._vis && !v._hover) want = false;
    if (want && v.paused) playV(v); else if (!want && !v.paused) v.pause();
  }
  vids.forEach(function (v) {
    v.addEventListener('play', function () { syncBtn(v); });
    v.addEventListener('pause', function () { syncBtn(v); });
    var b = v.parentNode.querySelector('.vbtn');
    if (b) b.addEventListener('click', function (e) { e.preventDefault(); v._user = v.paused ? 'play' : 'pause'; decide(v); });
    var host = v.closest('.card,.fp-media');
    if (host && fine) {
      host.addEventListener('pointerenter', function () { v._hover = true; if (!still()) decide(v); });
      host.addEventListener('pointerleave', function () { v._hover = false; decide(v); });
    }
  });
  if (IO && vids.length) {
    var vIO = new IntersectionObserver(function (es) { es.forEach(function (en) { en.target._vis = en.isIntersecting; decide(en.target); }); }, { threshold: 0.35 });
    vids.forEach(function (v) { vIO.observe(v); });
  }
  document.addEventListener('visibilitychange', function () { vids.forEach(decide); });
  document.addEventListener('motionchange', function () { vids.forEach(function (v) { v._user = null; decide(v); }); });

  /* cards: subtle 3D tilt + lime light under the pointer */
  if (fine) {
    [].forEach.call(document.querySelectorAll('.card,.fp-media'), function (c) {
      var st = c.querySelector('.stage'), raf = 0, ev;
      if (!st) return;
      function paint() {
        raf = 0; var r = st.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
        st.style.setProperty('--lx', (x * 100).toFixed(1) + 'cqw'); st.style.setProperty('--ly', (y * r.height / r.width * 100).toFixed(1) + 'cqw');
        if (!still() && c.classList.contains('card')) { st.style.setProperty('--ry', ((x - 0.5) * 6).toFixed(2) + 'deg'); st.style.setProperty('--rx', ((0.5 - y) * 5).toFixed(2) + 'deg'); }
      }
      c.addEventListener('pointermove', function (e) { ev = e; c.classList.add('tilting'); if (!raf) raf = requestAnimationFrame(paint); });
      c.addEventListener('pointerleave', function () { c.classList.remove('tilting'); st.style.setProperty('--rx', '0deg'); st.style.setProperty('--ry', '0deg'); });
    });
  }

  /* live island on phone mockups: opens when first in view, replays on hover/focus */
  [].forEach.call(document.querySelectorAll('.isl'), function (isl) {
    var host = isl.closest('.card,.fp-media,.cs-hero') || isl, t1, t2;
    function play(delay) {
      clearTimeout(t1); clearTimeout(t2);
      t1 = setTimeout(function () { isl.classList.add('open'); t2 = setTimeout(function () { isl.classList.remove('open'); }, 2600); }, delay || 0);
    }
    host.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !still()) play(); });
    host.addEventListener('focus', function () { if (!still()) play(); });
    if (!IO) return;
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); if (!still()) play(700); } }, { threshold: 0.6 });
    io.observe(isl.closest('.stage') || isl);
  });
  if (IO) {
    var gIO = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) e.target.classList.add('in-view'); }); }, { threshold: 0.35 });
    document.querySelectorAll('.case,.fp').forEach(function (c) { gIO.observe(c); });
  }

  /* FAQ accordion */
  [].forEach.call(document.querySelectorAll('.qa button'), function (b) {
    b.addEventListener('click', function () {
      var open = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', String(open));
      document.getElementById(b.getAttribute('aria-controls')).classList.toggle('open', open);
      setTimeout(function () { if (window.ScrollTrigger) ScrollTrigger.refresh(); }, 450);
    });
  });

  /* copy email: Clipboard API, fallback selects the address; label says "Copied" for 2 s */
  [].forEach.call(document.querySelectorAll('.copy'), function (b) {
    var h;
    function done() { b.textContent = b.dataset.done; clearTimeout(h); h = setTimeout(function () { b.textContent = b.dataset.label; }, 2000); }
    function fallback() {
      var a = document.getElementById('mail'), r = document.createRange(); r.selectNodeContents(a);
      var s = getSelection(); s.removeAllRanges(); s.addRange(r);
      try { if (document.execCommand('copy')) done(); } catch (e) {}
    }
    b.addEventListener('click', function () {
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(b.dataset.copy).then(done, fallback); else fallback();
    });
  });

  /* flow diagrams: the connector draws on scroll and a lime signal runs node to node */
  var flows = [];
  function setupFlow(el) {
    var svg = el.querySelector('.flow-svg'), base = svg.querySelector('.flow-base'), line = svg.querySelector('.flow-line'), sig = svg.querySelector('.flow-sig');
    var nodes = [].slice.call(el.querySelectorAll('.node')), f = { el: el, p: 0, len: 0, cum: [] };
    f.layout = function () {
      var r = el.getBoundingClientRect(), pts = nodes.map(function (n) { var b = n.getBoundingClientRect(); return [b.left - r.left + b.width / 2, b.top - r.top + b.height / 2]; });
      svg.setAttribute('viewBox', '0 0 ' + r.width + ' ' + r.height);
      var d = '', len = 0, cum = [0];
      pts.forEach(function (p, i) {
        if (!i) { d = 'M' + p[0].toFixed(1) + ' ' + p[1].toFixed(1); return; }
        var q = pts[i - 1];
        if (Math.abs(p[1] - q[1]) > 6 && Math.abs(p[0] - q[0]) > 6) { d += ' L' + q[0].toFixed(1) + ' ' + p[1].toFixed(1); }
        d += ' L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1);
        len += Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]); cum.push(len);
      });
      base.setAttribute('d', d); line.setAttribute('d', d);
      f.len = line.getTotalLength ? line.getTotalLength() : len; f.cum = cum.map(function (c) { return len ? c / len * f.len : 0; });
      line.style.strokeDasharray = f.len + ' ' + f.len;
      f.set(f.p);
    };
    f.set = function (p) {
      f.p = p;
      line.style.strokeDashoffset = (f.len * (1 - p)).toFixed(1);
      var at = f.len * p;
      if (f.len && line.getPointAtLength) { var pt = line.getPointAtLength(at); sig.style.transform = 'translate(' + pt.x.toFixed(1) + 'px,' + pt.y.toFixed(1) + 'px)'; }
      sig.style.opacity = p > 0.001 && p < 0.999 && !still() ? 1 : 0;
      nodes.forEach(function (n, i) { n.classList.toggle('lit', f.cum[i] <= at + 2 && p > 0); });
    };
    flows.push(f);
    return f;
  }
  [].forEach.call(document.querySelectorAll('[data-flow]'), setupFlow);
  var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { flows.forEach(function (f) { f.layout(); }); }, 150); });
  function animateFlow(f) { var t0 = 0; function k(ts) { if (!t0) t0 = ts; var p = Math.min(1, (ts - t0) / 1800); f.set(p); if (p < 1) requestAnimationFrame(k); } requestAnimationFrame(k); }

  /* ambient node network: fixed canvas, pauses off-screen tab and with paused motion, frame guard lowers quality */
  (function () {
    var cv = document.querySelector('.netbg'); if (!cv || !cv.getContext) return;
    var ctx = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2), W, H, nodes, raf = null, last = 0, slow = 0, lite = false;
    function build() {
      W = innerWidth; H = innerHeight; var q = lite ? 1 : dpr;
      cv.width = W * q; cv.height = H * q; ctx.setTransform(q, 0, 0, q, 0, 0);
      var n = W < 760 ? 16 : (lite ? 20 : 32), bright = Math.max(1, Math.round(n * 12 / 32));
      nodes = [];
      for (var i = 0; i < n; i++) nodes.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 0.05, vy: (Math.random() - 0.5) * 0.05, b: i < bright });
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < nodes.length; i++) for (var j = i + 1; j < nodes.length; j++) {
        var a = nodes[i], b = nodes[j], dx = a.x - b.x, dy = a.y - b.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d < 140) { ctx.strokeStyle = 'rgba(224,241,199,' + (0.35 * (1 - d / 140)) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      for (var k = 0; k < nodes.length; k++) { var nd = nodes[k]; ctx.fillStyle = nd.b ? 'rgba(210,246,55,.55)' : 'rgba(224,241,199,.3)'; ctx.beginPath(); ctx.arc(nd.x, nd.y, nd.b ? 1.7 : 1.1, 0, 6.2832); ctx.fill(); }
    }
    function step(ts) {
      if (last && ts - last > 32) { if (++slow > 20 && !lite) { lite = true; build(); } } else slow = Math.max(0, slow - 1);
      last = ts;
      for (var i = 0; i < nodes.length; i++) { var nd = nodes[i]; nd.x += nd.vx; nd.y += nd.vy; if (nd.x < 0 || nd.x > W) nd.vx *= -1; if (nd.y < 0 || nd.y > H) nd.vy *= -1; }
      draw(); raf = requestAnimationFrame(step);
    }
    function start() { if (!raf && !still() && !document.hidden) { last = 0; raf = requestAnimationFrame(step); } }
    function stop() { if (raf) cancelAnimationFrame(raf); raf = null; }
    build(); draw(); start();
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
    document.addEventListener('motionchange', function () { still() ? stop() : start(); });
    var t; addEventListener('resize', function () { clearTimeout(t); t = setTimeout(function () { build(); draw(); }, 200); });
  })();

  /* closing signature: photo fill loads near the end of the page and drifts with scroll */
  (function () {
    var sig = document.querySelector('.sig'); if (!sig) return;
    if (!IO) { sig.classList.add('lit'); return; }
    var raf = 0, on = false;
    function paint() { raf = 0; var r = sig.getBoundingClientRect(), vh = innerHeight, p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height))); sig.style.setProperty('--sig-y', (12 + p * 26).toFixed(2) + '%'); }
    function kick() { if (on && !raf && !still()) raf = requestAnimationFrame(paint); }
    new IntersectionObserver(function (es) { if (es[0].isIntersecting) sig.classList.add('lit'); }, { rootMargin: '900px 0px' }).observe(sig);
    new IntersectionObserver(function (es) { on = es[0].isIntersecting; kick(); }).observe(sig);
    addEventListener('scroll', kick, { passive: true });
  })();

  /* contact horizon: drift only while on screen */
  (function () {
    var hz = document.querySelector('.hz'); if (!hz || !IO) return;
    var vis = false; function set() { hz.classList.toggle('run', vis && !still()); }
    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; set(); }).observe(hz);
    document.addEventListener('motionchange', set);
  })();

  /* GSAP layer: smooth scroll on desktop, hero parting, device drift, flow scrub. Loaded deferred before this file. */
  function init() {
    flows.forEach(function (f) { f.layout(); });
    var G = window.gsap && window.ScrollTrigger;
    if (mqReduce.matches || !G) {
      flows.forEach(function (f) {
        if (mqReduce.matches || !IO) { f.set(1); return; }
        var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); animateFlow(f); } }, { threshold: 0.3 });
        io.observe(f.el);
      });
      if (mqReduce.matches) root.classList.add('settled');
      return;
    }
    gsap.registerPlugin(ScrollTrigger);
    if (window.Lenis && fine) {
      var lenis = new Lenis({ lerp: 0.1 });
      window.__lenis = lenis;
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
      document.addEventListener('click', function (e) {
        var a = e.target.closest('a[href*="#"]'); if (!a || e.defaultPrevented) return;
        var u = new URL(a.href, location.href); if (u.pathname !== location.pathname || !u.hash) return;
        var t = u.hash === '#top' ? 0 : document.getElementById(u.hash.slice(1)); if (t === null) return;
        e.preventDefault(); lenis.scrollTo(t, { duration: 1.2, offset: t === 0 ? 0 : -24 });
        history.replaceState(null, '', u.hash);
        if (t && t.focus) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
      });
    }
    flows.forEach(function (f) {
      ScrollTrigger.create({ trigger: f.el, start: 'top 78%', end: 'bottom 50%', scrub: 0.5, onUpdate: function (s) { f.set(s.progress); }, onRefresh: function () { f.layout(); } });
    });
    var mm = gsap.matchMedia();
    mm.add('(min-width: 768px)', function () {
      if (document.querySelector('.hero')) {
        gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 } })
          .to('.bg', { scale: 1.06, yPercent: 3, ease: 'none' }, 0)
          .to('.name span:first-child', { x: '-3vw', ease: 'none' }, 0)
          .to('.name span:last-child', { x: '3vw', ease: 'none' }, 0)
          .to('.band', { autoAlpha: 0, y: -20, ease: 'none' }, 0);
      }
      gsap.utils.toArray('.case .stage,.cs-hero,.fp-media .stage').forEach(function (s) {
        var d = s.querySelectorAll('.ph,.win'); if (!d.length) return;
        gsap.fromTo(d, { yPercent: 2.5 }, { yPercent: -2.5, ease: 'none', scrollTrigger: { trigger: s, start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
      });
      if (fine) {
        [].forEach.call(document.querySelectorAll('.pill-cta'), function (b) {
          var xTo = gsap.quickTo(b, 'x', { duration: 0.4, ease: 'expo.out' }), yTo = gsap.quickTo(b, 'y', { duration: 0.4, ease: 'expo.out' });
          b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * 0.25); yTo((e.clientY - r.top - r.height / 2) * 0.35); });
          b.addEventListener('pointerleave', function () { xTo(0); yTo(0); });
        });
      }
    });
    document.dispatchEvent(new CustomEvent('gsapready'));
    addEventListener('load', function () { ScrollTrigger.refresh(); });
  }
  if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', init); else init();
})();
