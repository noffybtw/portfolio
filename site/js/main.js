(function () {
  var root = document.documentElement;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var pointer = { x: -999, y: -999 };
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var node = window.YKNode || null;

  /* ---------- human / machine ---------- */
  var machineSec = $('#machine'), pre = $('.machine-pre'), embed = $('#profile-md');
  var profileText = embed ? embed.textContent.trim() : '';
  var loaded = false, machine = false;
  function loadProfile() {
    if (loaded) return;
    loaded = true;
    pre.textContent = profileText;
    if (!window.fetch) return;
    fetch('/profile.md', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.text() : Promise.reject(r.status); })
      .then(function (t) { profileText = t.trim(); pre.textContent = profileText; })
      .catch(function () { /* the embedded copy stays */ });
  }
  function jumpTo(el) {
    root.style.scrollBehavior = 'auto';
    if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
    else window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    requestAnimationFrame(function () { root.style.scrollBehavior = ''; });
  }
  function setMode(m, user) {
    machine = m === 'machine';
    root.classList.toggle('is-machine', machine);
    machineSec.hidden = !machine;
    $$('.mode-btn').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === m)); });
    try { localStorage.setItem('yk-mode', m); } catch (e) {}
    if (machine) {
      loadProfile();
      if (location.hash !== '#machine') history.replaceState(null, '', '#machine');
    } else if (location.hash === '#machine') {
      history.replaceState(null, '', location.pathname + location.search);
    }
    if (user) {
      jumpTo(null);
      var h = machine ? $('#machine-h') : $('#hero-title');
      h.setAttribute('tabindex', '-1');
      h.focus({ preventScroll: true });
    }
    if (!machine && node) { node.resize(); wake(); }
  }
  $$('.mode-btn').forEach(function (b) {
    b.addEventListener('click', function () { if ((b.dataset.mode === 'machine') !== machine) setMode(b.dataset.mode, true); });
  });
  if (root.classList.contains('is-machine')) setMode('machine', false);
  window.addEventListener('hashchange', function () {
    if (location.hash === '#machine') { if (!machine) setMode('machine', true); }
  });
  // a section link clicked while in machine mode goes back to the human page first
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || !machine) return;
    var id = a.getAttribute('href');
    if (id === '#machine' || id === '#main') return;
    e.preventDefault();
    setMode('human', false);
    jumpTo(id === '#top' ? null : $(id));
  });

  /* ---------- Czechia clock ---------- */
  var clock = $('[data-clock]');
  if (clock && window.Intl) {
    var fmt;
    try { fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Prague', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); } catch (e) { fmt = null; }
    var tick = function () { if (fmt) clock.textContent = fmt.format(new Date()); };
    tick();
    setInterval(tick, 30000);
  }

  /* ---------- header bar and the floating contact pill ---------- */
  var header = $('.site-header'), hero = $('.hero'), pill = $('.float-contact'), contact = $('#contact');
  var contactIn = false;
  function onScroll() {
    header.classList.toggle('is-solid', window.scrollY > 40 || machine);
    var past = hero && window.scrollY > hero.offsetHeight * 0.8;
    pill.classList.toggle('show', !!past && !contactIn);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  if ('IntersectionObserver' in window && contact) {
    new IntersectionObserver(function (es) { contactIn = es[0].isIntersecting; onScroll(); }, { threshold: 0.15 }).observe(contact);
  }
  onScroll();

  /* ---------- custom cursor ---------- */
  var cur = $('.cursor'), dot = $('.cursor-dot'), ring = $('.cursor-ring');
  var useCursor = fine && !reduce && cur;
  var rx = -100, ry = -100;
  if (useCursor) root.classList.add('has-cur');
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    pointer.x = e.clientX; pointer.y = e.clientY;
    if (useCursor) {
      dot.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)';
      cur.classList.remove('is-hidden');
      if (rx < -50) { rx = e.clientX; ry = e.clientY; }
    }
    wake();
  }, { passive: true });
  document.addEventListener('pointerleave', function () { if (cur) cur.classList.add('is-hidden'); });
  var HOVER = 'a, button, .row, [data-hover]';
  document.addEventListener('pointerover', function (e) { if (cur && e.target.closest && e.target.closest(HOVER)) cur.classList.add('is-hover'); });
  document.addEventListener('pointerout', function (e) {
    if (!cur || !e.target.closest || !e.target.closest(HOVER)) return;
    var to = e.relatedTarget;
    if (!(to && to.closest && to.closest(HOVER))) cur.classList.remove('is-hover');
  });

  /* ---------- magnetic buttons (max 8 px pull) ---------- */
  var magnets = $$('.magnet').map(function (el) { return { el: el, inner: el.querySelector('span'), on: false }; });
  function magnet() {
    var rects = magnets.map(function (m) { return m.el.getBoundingClientRect(); });
    magnets.forEach(function (m, i) {
      var r = rects[i], PAD = 40;
      var inside = pointer.x > r.left - PAD && pointer.x < r.right + PAD && pointer.y > r.top - PAD && pointer.y < r.bottom + PAD;
      if (!inside) {
        if (m.on) { m.on = false; m.el.style.transition = 'transform .6s cubic-bezier(.2,.7,.1,1), background-color .3s'; m.el.style.transform = ''; m.inner.style.transform = ''; }
        return;
      }
      m.on = true;
      var dx = pointer.x - (r.left + r.width / 2), dy = pointer.y - (r.top + r.height / 2);
      m.el.style.transition = 'transform .15s linear, background-color .3s';
      m.el.style.transform = 'translate(' + clamp(dx * 0.25, -8, 8) + 'px,' + clamp(dy * 0.35, -8, 8) + 'px)';
      m.inner.style.transform = 'translate(' + clamp(dx * 0.1, -4, 4) + 'px,' + clamp(dy * 0.14, -4, 4) + 'px)';
    });
  }

  /* ---------- pain rows: the lime fill enters and leaves from the side the cursor crosses ---------- */
  if (fine) {
    $$('.row').forEach(function (row) {
      var side = function (e) { var r = row.getBoundingClientRect(); return e.clientX < r.left + r.width / 2 ? 'left' : 'right'; };
      row.addEventListener('pointerenter', function (e) {
        row.style.setProperty('--o', side(e));
        row.classList.add('on');
      });
      row.addEventListener('pointerleave', function (e) { row.style.setProperty('--o', side(e)); row.classList.remove('on'); });
    });
  }

  /* ---------- process: the line scrubs with the cursor, falls back to scroll ---------- */
  var proc = $('.process'), tline = $('.tl-line'), tfill = $('.tl-fill'), steps = $$('.step');
  var scrubbing = false;
  function setFill(p) {
    p = clamp(p, 0, 1);
    tfill.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    var lr = tline.getBoundingClientRect();
    steps.forEach(function (s) {
      var x = s.getBoundingClientRect().left - lr.left;
      s.classList.toggle('lit', p * lr.width >= x - 2 && p > 0.005);
    });
  }
  function scrollFill() {
    if (!proc) return;
    if (!tline.offsetWidth) { // phone: vertical list, each step lights when it reaches the lower third
      steps.forEach(function (s) { s.classList.toggle('lit', s.getBoundingClientRect().top < window.innerHeight * 0.72); });
      return;
    }
    if (scrubbing) return;
    var r = tline.getBoundingClientRect();
    setFill((window.innerHeight * 0.85 - r.top) / (window.innerHeight * 0.55));
  }
  if (proc) {
    window.addEventListener('scroll', scrollFill, { passive: true });
    window.addEventListener('resize', scrollFill);
    if (fine) {
      proc.addEventListener('pointermove', function (e) {
        var lr = tline.getBoundingClientRect();
        if (!lr.width) return;
        var stepsBottom = steps[0].getBoundingClientRect().bottom;
        if (e.clientY < lr.top - 160 || e.clientY > stepsBottom + 40) { scrubbing = false; scrollFill(); return; }
        scrubbing = true;
        setFill((e.clientX - lr.left) / lr.width + 0.02);
      });
      proc.addEventListener('pointerleave', function () { scrubbing = false; scrollFill(); });
    }
    if (reduce) setFill(1); else scrollFill();
  }

  /* ---------- email leans toward the cursor; case media drift ---------- */
  var email = $('.email');
  function lean() {
    if (!email) return;
    var r = email.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) return;
    var dx = pointer.x - (r.left + r.width / 2), dy = pointer.y - (r.top + r.height / 2);
    var d = Math.hypot(dx, dy), k = clamp(1 - d / 600, 0, 1);
    email.style.transform = k ? 'translate(' + (clamp(dx / 60, -4, 4) * k).toFixed(2) + 'px,' + (clamp(dy / 60, -3, 3) * k).toFixed(2) + 'px)' : '';
  }
  var medias = $$('[data-drift]');
  function drift() {
    var vh = window.innerHeight, px = fine && pointer.x > -900 ? (pointer.x / window.innerWidth - 0.5) * 12 : 0;
    var py = fine && pointer.y > -900 ? (pointer.y / vh - 0.5) * 12 : 0;
    medias.forEach(function (m) {
      var r = m.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      var p = (r.top + r.height / 2 - vh / 2) / vh;
      m.style.transform = 'translate3d(' + px.toFixed(2) + 'px,' + (clamp(-p * 40, -24, 24) + py).toFixed(2) + 'px,0)';
    });
  }
  if (!reduce && !fine) {
    var dq = false;
    window.addEventListener('scroll', function () { if (dq) return; dq = true; requestAnimationFrame(function () { dq = false; drift(); }); }, { passive: true });
    drift();
  }

  /* ---------- count-up and reveal ---------- */
  function countUp(el) {
    var to = +el.dataset.count, suf = el.dataset.suffix || '', t0 = 0, dur = 1300;
    if (!to || reduce) return;
    el.textContent = '0' + suf;
    var step = function (t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(2, -10 * p);
      el.textContent = Math.round(to * (p === 1 ? 1 : e)).toLocaleString('en-US') + suf;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  var reveals = $$('[data-reveal]'), counts = $$('.num[data-count]');
  if (!('IntersectionObserver' in window) || reduce) {
    reveals.forEach(function (el) { el.classList.add('in'); });
  } else {
    var fired = false;
    var io = new IntersectionObserver(function (es) {
      fired = true;
      var n = 0;
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.style.setProperty('--d', (n++ * 60) + 'ms');
        e.target.classList.add('in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
    reveals.forEach(function (el) { io.observe(el); });
    setTimeout(function () { if (!fired) reveals.forEach(function (el) { el.classList.add('in'); }); }, 2000);
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { countUp(e.target); cio.unobserve(e.target); } });
    }, { threshold: 0.6 });
    counts.forEach(function (el) { cio.observe(el); });
  }

  /* ---------- more work carousel: buttons, drag, keyboard ---------- */
  var rail = $('.rail');
  if (rail) {
    var prev = $('.round[data-dir="-1"]'), next = $('.round[data-dir="1"]');
    var stepW = function () { var c = rail.querySelector('.card'); return c ? c.getBoundingClientRect().width + 20 : 320; };
    var upd = function () {
      prev.disabled = rail.scrollLeft < 8;
      next.disabled = rail.scrollLeft > rail.scrollWidth - rail.clientWidth - 8;
    };
    [prev, next].forEach(function (b) {
      b.addEventListener('click', function () { rail.scrollBy({ left: +b.dataset.dir * stepW(), behavior: reduce ? 'auto' : 'smooth' }); });
    });
    rail.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd);
    upd();
    rail.addEventListener('keydown', function (e) {
      if (e.target !== rail) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        rail.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * stepW(), behavior: reduce ? 'auto' : 'smooth' });
      }
    });
    if (fine) {
      var down = false, moved = false, sx = 0, sl = 0;
      rail.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        down = true; moved = false; sx = e.clientX; sl = rail.scrollLeft;
      });
      window.addEventListener('pointermove', function (e) {
        if (!down) return;
        var dx = e.clientX - sx;
        if (!moved && Math.abs(dx) > 6) { moved = true; rail.classList.add('is-drag'); }
        if (moved) rail.scrollLeft = sl - dx;
      });
      window.addEventListener('pointerup', function () {
        if (!down) return;
        down = false;
        if (moved) {
          var w = stepW(), target = Math.round(rail.scrollLeft / w) * w;
          rail.classList.remove('is-drag');
          rail.scrollTo({ left: target, behavior: reduce ? 'auto' : 'smooth' });
        }
      });
      rail.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
      rail.addEventListener('dragstart', function (e) { e.preventDefault(); });
    }
  }

  /* ---------- copy email / copy profile ---------- */
  function copyText(text, onDone, fallbackEl) {
    var ok = function () { onDone(true); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(ok, function () { onDone(fallback()); });
    } else onDone(fallback());
    function fallback() {
      if (!fallbackEl) return false;
      var sel = window.getSelection(), range = document.createRange();
      range.selectNodeContents(fallbackEl); sel.removeAllRanges(); sel.addRange(range);
      try { return document.execCommand('copy'); } catch (e) { return false; }
    }
  }
  var copyBtn = $('[data-copy]'), copyMsg = $('.copy-msg');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var label = copyBtn.querySelector('span');
      copyText(copyBtn.dataset.copy, function (ok) {
        label.textContent = ok ? 'Copied' : 'Copy email';
        copyMsg.textContent = ok ? 'Email copied to the clipboard.' : 'The email is selected: press Ctrl+C or Cmd+C to copy it.';
        setTimeout(function () { label.textContent = 'Copy email'; copyMsg.textContent = ''; }, 2000);
      }, email);
    });
  }
  var copyProfile = $('[data-copy-profile]'), mMsg = $('.machine-msg');
  if (copyProfile) {
    copyProfile.addEventListener('click', function () {
      var label = copyProfile.querySelector('span');
      copyText(profileText, function (ok) {
        label.textContent = ok ? 'Copied' : 'Copy for AI';
        mMsg.textContent = ok ? 'Profile copied. Paste it into your assistant.' : 'The text is selected: press Ctrl+C or Cmd+C to copy it.';
        setTimeout(function () { label.textContent = 'Copy for AI'; mMsg.textContent = ''; }, 2000);
      }, pre);
    });
  }

  /* ---------- node: burst on click / tap, pause off-screen ---------- */
  var heroVisible = true;
  if (hero && node) {
    hero.addEventListener('click', function (e) {
      if (e.target.closest('a, button')) return;
      node.burst(); wake();
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { heroVisible = es[0].isIntersecting; wake(); }, { threshold: 0 }).observe(hero);
    }
    var rt;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { node.resize(); }, 120); });
  }

  /* ---------- one frame loop for the node, cursor, magnets, lean and drift ---------- */
  var running = false;
  function nodeLive() { return node && !node.still && heroVisible && !machine; }
  function needLoop() { return !document.hidden && ((fine && !reduce) || nodeLive()); }
  function loop(t) {
    if (!needLoop()) { running = false; return; }
    if (nodeLive()) node.frame(t, pointer);
    if (fine && !reduce && !machine) {
      if (useCursor && rx > -50) {
        rx += (pointer.x - rx) * 0.18; ry += (pointer.y - ry) * 0.18;
        ring.style.transform = 'translate(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px)';
      }
      magnet(); lean(); drift();
    }
    requestAnimationFrame(loop);
  }
  function wake() { if (!running && needLoop()) { running = true; requestAnimationFrame(loop); } }
  document.addEventListener('visibilitychange', wake);
  wake();
})();
