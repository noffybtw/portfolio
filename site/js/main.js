/* Track A · Signal Line: header, menu, reveals, decode labels, count-ups, filters, hover preview, test route,
   terminal, flow diagrams, videos, FAQ, copy email, magnetic buttons, Pause motion. No libraries. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var rmq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var hover = window.matchMedia('(hover: hover) and (pointer: fine)');
  function still() { return rmq.matches || root.classList.contains('still'); }
  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  var IO = 'IntersectionObserver' in window;
  var seen = false;
  function onView(els, fn, opts) {
    if (!els.length) return;
    if (!IO) { els.forEach(fn); return; }
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { seen = true; io.unobserve(e.target); fn(e.target); } });
    }, opts || { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Pause motion ---------- */
  var mbtns = $$('.motion-btn');
  function paintMotion() {
    var off = root.classList.contains('still');
    mbtns.forEach(function (b) { b.setAttribute('aria-pressed', off ? 'true' : 'false'); b.textContent = off ? b.dataset.off : b.dataset.on; });
  }
  mbtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var off = !root.classList.contains('still');
      root.classList.toggle('still', off);
      try { localStorage.setItem('motion', off ? 'off' : 'on'); } catch (e) {}
      paintMotion();
      doc.dispatchEvent(new CustomEvent('motionchange'));
    });
  });
  paintMotion();

  /* ---------- header ---------- */
  var hdr = $('#hdr'), hero = $('.hero');
  if (hdr && hero) {
    var hq = 0;
    var paint = function () { hq = 0; hdr.classList.toggle('is-solid', window.scrollY > 24); };
    window.addEventListener('scroll', function () { if (!hq) hq = requestAnimationFrame(paint); }, { passive: true });
    paint();
  }

  /* ---------- menu sheet ---------- */
  var mb = $('.menu-btn'), sheet = $('#sheet');
  if (mb && sheet) {
    var openLabel = mb.textContent, closeLabel = mb.dataset.close || openLabel;
    var setMenu = function (open) {
      mb.setAttribute('aria-expanded', open ? 'true' : 'false');
      mb.textContent = open ? closeLabel : openLabel;
      if (open) { sheet.hidden = false; sheet.classList.add('open'); doc.body.style.overflow = 'hidden'; hdr.classList.add('is-solid'); var a = $('a', sheet); if (a) a.focus(); }
      else { sheet.hidden = true; sheet.classList.remove('open'); doc.body.style.overflow = ''; if (hero) hdr.classList.toggle('is-solid', window.scrollY > 24); }
    };
    mb.addEventListener('click', function () { setMenu(mb.getAttribute('aria-expanded') !== 'true'); });
    $$('a', sheet).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheet.hidden) { setMenu(false); mb.focus(); } });
    window.addEventListener('resize', function () { if (window.innerWidth > 800 && !sheet.hidden) setMenu(false); });
  }

  /* ---------- reveals: blocks and two-tone headings ---------- */
  var heads = $$('.two').filter(function (h) { return !h.classList.contains('hero-h') && !h.closest('.case-hd') && !h.closest('.nf'); });
  heads.forEach(function (h) { h.classList.add('rv-t'); });
  var revs = $$('.rv').concat(heads, $$('[data-checks]'));
  onView(revs, function (el) { el.classList.add('in'); });
  // fallback: if the observer never fires, show everything
  setTimeout(function () { if (!seen) revs.forEach(function (el) { el.classList.add('in'); }); }, 3500);

  /* ---------- decode-in labels ---------- */
  var GL = '01/<>#_=+*';
  onView($$('[data-decode] .label-t'), function (el) {
    if (still()) return;
    var txt = el.textContent, n = txt.length, t0 = performance.now(), dur = 520;
    el.setAttribute('aria-label', txt);
    (function step(now) {
      var k = Math.min(1, (now - t0) / dur), done = Math.floor(k * n), out = txt.slice(0, done);
      for (var i = done; i < n; i++) out += txt[i] === ' ' ? ' ' : GL[(Math.random() * GL.length) | 0];
      el.textContent = out;
      if (k < 1) requestAnimationFrame(step); else { el.textContent = txt; el.removeAttribute('aria-label'); }
    })(t0);
  });

  /* ---------- count-ups ---------- */
  var NUM = /\d+(?:[.,  ]\d+)*/g;
  var GRP = /^\d{1,3}(?:([,\u00a0 ])\d{3})+$/;
  function fmt(v, tok) {
    var gm = tok.match(GRP);
    if (gm) return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, gm[1]);
    var dm = tok.match(/^\d+([.,])(\d+)$/);
    if (dm) return v.toFixed(dm[2].length).replace('.', dm[1]);
    return String(Math.round(v));
  }
  function parse(tok) { return GRP.test(tok) ? parseFloat(tok.replace(/[^\d]/g, '')) : parseFloat(tok.replace(',', '.')); }
  onView($$('[data-count]'), function (el) {
    var final = el.textContent;
    var toks = final.match(NUM);
    if (!toks || still()) return;
    el.style.minWidth = el.getBoundingClientRect().width + 'px';
    var t0 = performance.now(), dur = 1100;
    (function step(now) {
      var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3), j = 0;
      el.textContent = final.replace(NUM, function (tok) { var v = parse(toks[j++]); return fmt(v * e, tok); });
      if (k < 1) requestAnimationFrame(step); else { el.textContent = final; el.style.minWidth = ''; }
    })(t0);
  }, { threshold: 0.4 });

  /* ---------- CET clock ---------- */
  var clocks = $$('[data-clock]');
  if (clocks.length) {
    var tick = function () {
      var s;
      try { s = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/Prague' }).format(new Date()); }
      catch (e) { s = ''; }
      clocks.forEach(function (c) { c.textContent = s; });
    };
    tick(); setInterval(tick, 15000);
  }

  /* ---------- videos: loops play only in view ---------- */
  var vids = $$('video[data-auto]');
  function tryPlay(v) { if (v._user || still()) return; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  if (IO && vids.length) {
    var vio = new IntersectionObserver(function (en) {
      en.forEach(function (e) { var v = e.target; v._in = e.isIntersecting; if (v._in) tryPlay(v); else v.pause(); });
    }, { threshold: 0.35 });
    vids.forEach(function (v) { vio.observe(v); });
  }
  if (hover.matches) {
    vids.forEach(function (v) {
      var box = v.closest('.chap-media');
      if (!box) return;
      box.addEventListener('pointerenter', function () { if (!v._user) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } });
    });
  }
  $$('.vbtn').forEach(function (b) {
    var v = $('video', b.parentNode), t = $('.vbtn-t', b);
    function paintB() { var paused = v.paused; b.setAttribute('aria-pressed', paused ? 'true' : 'false'); t.textContent = paused ? b.dataset.play : b.dataset.pause; }
    v.addEventListener('play', paintB); v.addEventListener('pause', paintB);
    b.addEventListener('click', function () {
      if (v.paused) { v._user = false; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      else { v._user = true; v.pause(); }
    });
    paintB();
  });
  doc.addEventListener('motionchange', function () {
    vids.forEach(function (v) { if (still()) v.pause(); else if (v._in) tryPlay(v); });
  });

  /* ---------- work: filters ---------- */
  var chips = $$('.chip'), rows = $$('.row'), live = $('#idx-live');
  if (chips.length && rows.length) {
    var lang = root.lang;
    var word = function (n) {
      if (lang === 'cs') return n === 1 ? live.dataset.one : (n >= 2 && n <= 4 ? live.dataset.few : live.dataset.many);
      return n === 1 ? live.dataset.one : live.dataset.many;
    };
    var apply = function (tag, push) {
      var ok = chips.some(function (c) { return c.dataset.tag === tag; }) ? tag : 'all';
      var run = function () {
        var n = 0;
        rows.forEach(function (r) {
          var show = ok === 'all' || (' ' + r.dataset.tags + ' ').indexOf(' ' + ok + ' ') > -1;
          r.hidden = !show; if (show) n++;
        });
        chips.forEach(function (c) { c.setAttribute('aria-pressed', c.dataset.tag === ok ? 'true' : 'false'); });
        if (push !== null) live.textContent = n + ' ' + word(n);
      };
      if (push !== null && doc.startViewTransition && !still()) doc.startViewTransition(run); else run();
      if (push) {
        var u = new URL(location.href);
        if (ok === 'all') u.searchParams.delete('tag'); else u.searchParams.set('tag', ok);
        history.replaceState(null, '', u.pathname + u.search + u.hash);
      }
    };
    chips.forEach(function (c) { c.addEventListener('click', function () { apply(c.dataset.tag, true); }); });
    var t0 = new URLSearchParams(location.search).get('tag');
    if (t0) apply(t0, null);
  }

  /* ---------- work: floating preview that follows the cursor ---------- */
  var pv = $('#pv'), rowsEl = $('#rows');
  if (pv && rowsEl && hover.matches) {
    var items = {};
    $$('.pv-i', pv).forEach(function (p) { items[p.dataset.slug] = p; });
    var cur = null, tx = 0, ty = 0, x = 0, y = 0, on = false, praf = 0;
    var move = function () {
      praf = 0;
      var k = still() ? 1 : 0.16;
      x += (tx - x) * k; y += (ty - y) * k;
      pv.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
      if (on && (Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3)) praf = requestAnimationFrame(move);
    };
    var target = function (e) {
      var w = pv.offsetWidth || 360, h = pv.offsetHeight || 225;
      tx = Math.min(window.innerWidth - w - 16, e.clientX + 28);
      ty = Math.max(16, Math.min(window.innerHeight - h - 16, e.clientY - h / 2));
    };
    $$('.row-a', rowsEl).forEach(function (a) {
      var slug = a.parentNode.dataset.slug;
      a.addEventListener('pointerenter', function (e) {
        var r = a.getBoundingClientRect();
        a.dataset.from = e.clientY < r.top + r.height / 2 ? 'top' : 'bottom';
        target(e);
        if (!on) { x = tx; y = ty; }
        if (cur && cur !== items[slug]) cur.classList.remove('on');
        cur = items[slug]; if (cur) cur.classList.add('on');
        on = true; pv.classList.add('on');
        if (!praf) praf = requestAnimationFrame(move);
      });
      a.addEventListener('pointermove', function (e) { target(e); if (!praf) praf = requestAnimationFrame(move); });
      a.addEventListener('pointerleave', function (e) {
        var r = a.getBoundingClientRect();
        a.dataset.from = e.clientY < r.top + r.height / 2 ? 'top' : 'bottom';
      });
    });
    rowsEl.addEventListener('pointerleave', function () {
      on = false; pv.classList.remove('on');
      var c = cur; setTimeout(function () { if (!on && c) c.classList.remove('on'); }, 260);
    });
    window.addEventListener('scroll', function () { if (on) { on = false; pv.classList.remove('on'); } }, { passive: true });
  }

  /* ---------- testing: scroll-linked route ---------- */
  var route = $('#route');
  if (route) {
    var fill = $('.route-fill', route), dot = $('.route-dot', route), line = $('.route-line', route), ris = $$('.ri', route);
    var rq = 0;
    var paintR = function () {
      rq = 0;
      var lr = line.getBoundingClientRect(), H = lr.height;
      var p = rmq.matches ? 1 : Math.min(1, Math.max(0, (window.innerHeight * 0.55 - lr.top) / H));
      fill.style.setProperty('--p', p.toFixed(4));
      dot.style.setProperty('--y', (p * H).toFixed(1) + 'px');
      var yAbs = lr.top + p * H;
      ris.forEach(function (li) { var r = li.getBoundingClientRect(); if (rmq.matches || r.top + 28 < yAbs) li.classList.add('lit'); });
    };
    window.addEventListener('scroll', function () { if (!rq) rq = requestAnimationFrame(paintR); }, { passive: true });
    window.addEventListener('resize', paintR);
    paintR();
  }

  /* ---------- terminal: types by elapsed time, done in about 2 s ---------- */
  var term = $('#term');
  if (term) {
    var parts = $$('.t-tx', term), lines = $$('.t-l', term);
    var full = parts.map(function (p) { return p.textContent; });
    onView([term], function () {
      if (still()) return;
      var total = full.reduce(function (a, s, i) { return a + (i % 2 ? 0 : s.length); }, 0);
      var t0 = performance.now(), dur = 1900;
      lines.forEach(function (l, i) { if (i) l.style.visibility = 'hidden'; });
      parts.forEach(function (p) { p.textContent = ''; });
      (function step(now) {
        var budget = Math.round(Math.min(1, (now - t0) / dur) * total);
        for (var i = 0; i < parts.length; i += 2) {
          var s = full[i], take = Math.max(0, Math.min(s.length, budget));
          lines[i].style.visibility = '';
          parts[i].textContent = s.slice(0, take);
          budget -= s.length;
          if (take < s.length) break;
          lines[i + 1].style.visibility = ''; parts[i + 1].textContent = full[i + 1];
        }
        if (now - t0 < dur) requestAnimationFrame(step);
        else parts.forEach(function (p, j) { p.textContent = full[j]; lines[j].style.visibility = ''; });
      })(t0);
    }, { threshold: 0.3 });
  }

  /* ---------- case: flow diagram draws, a signal travels node to node ---------- */
  $$('[data-flow]').forEach(function (fl) {
    var svg = $('svg', fl), base = $('.flow-base', fl), dr = $('.flow-draw', fl), dot = $('.flow-dot', fl), nodes = $$('.node', fl);
    var marks = [], L = 0, drawn = false, inView = false, loopRaf = 0;
    var build = function () {
      // one continuous path through the node centres (the nodes cover it), so the dash draws in order
      var fr = fl.getBoundingClientRect(), phone = window.innerWidth <= 800, pts = [], d = '';
      marks = [];
      nodes.forEach(function (n, i) {
        var r = n.getBoundingClientRect();
        var cx = phone ? 12 : r.left + r.width / 2 - fr.left, cy = phone ? r.top + 30 - fr.top : r.top + r.height / 2 - fr.top;
        if (i && !phone) {
          var p = pts[pts.length - 1];
          if (Math.abs(p[0] - cx) > 2 && Math.abs(p[1] - cy) > 2) pts.push([p[0], (p[1] + cy) / 2], [cx, (p[1] + cy) / 2]);
        }
        pts.push([cx, cy]);
        n._pt = pts.length - 1;
      });
      var len = 0, cum = [0];
      pts.forEach(function (p, i) {
        d += (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1);
        if (i) { len += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); cum.push(len); }
      });
      nodes.forEach(function (n) { marks.push(cum[n._pt]); });
      base.setAttribute('d', d); dr.setAttribute('d', d);
      L = len;
      dr.style.strokeDasharray = L + ' ' + L;
      dr.style.strokeDashoffset = (drawn || still()) ? '0' : String(L);
    };
    var at = function (s) {
      var p = dr.getPointAtLength(Math.max(0, Math.min(L, s)));
      dot.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ')');
    };
    var light = function (s) { nodes.forEach(function (n, i) { n.classList.toggle('lit', s >= marks[i] - 1); }); };
    var play = function () {
      if (still()) { drawn = true; dr.style.strokeDashoffset = '0'; light(L); return; }
      var per = 420, dur = per * Math.max(1, nodes.length - 1), t0 = performance.now();
      dot.style.opacity = '1';
      (function step(now) {
        var k = Math.min(1, (now - t0) / dur), s = k * L;
        dr.style.strokeDashoffset = String(L - s); at(s); light(s);
        if (k < 1) requestAnimationFrame(step); else { drawn = true; ambient(); }
      })(t0);
    };
    // after the draw: the signal keeps travelling the route while the diagram is in view
    var ambient = function () {
      cancelAnimationFrame(loopRaf);
      if (still() || !inView || doc.hidden) { dot.style.opacity = still() ? '0' : dot.style.opacity; return; }
      var t0 = performance.now(), dur = 900 * Math.max(1, nodes.length - 1), last = 0;
      (function step(now) {
        loopRaf = requestAnimationFrame(step);
        if (now - last < 32) return; last = now;
        var k = ((now - t0) % (dur + 1200)) / dur;
        if (k > 1) { dot.style.opacity = '0'; return; }
        dot.style.opacity = '1'; at(k * L);
      })(t0);
    };
    build(); light(still() ? L : -1);
    if (still()) light(L);
    if (IO) {
      new IntersectionObserver(function (en) {
        inView = en[0].isIntersecting;
        if (!inView) { cancelAnimationFrame(loopRaf); return; }
        if (!drawn) { if (!fl._go) { fl._go = 1; play(); } } else ambient();
      }, { threshold: 0.35 }).observe(fl);
    } else { drawn = true; build(); light(L); }
    doc.addEventListener('visibilitychange', function () { if (doc.hidden) cancelAnimationFrame(loopRaf); else if (drawn) ambient(); });
    doc.addEventListener('motionchange', function () { if (still()) { cancelAnimationFrame(loopRaf); dot.style.opacity = '0'; drawn = true; dr.style.strokeDashoffset = '0'; light(L); } else if (drawn) ambient(); });
    var ft;
    window.addEventListener('resize', function () { clearTimeout(ft); ft = setTimeout(function () { build(); if (drawn) light(L); }, 120); });
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(build);
  });

  /* ---------- FAQ ---------- */
  $$('.qa-b').forEach(function (b) {
    b.addEventListener('click', function () {
      var open = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      b.closest('.qa').classList.toggle('open', open);
    });
  });

  /* ---------- copy email ---------- */
  $$('.copy').forEach(function (b) {
    var label = b.textContent, tm;
    var done = function () { b.textContent = b.dataset.done; b.classList.add('done'); clearTimeout(tm); tm = setTimeout(function () { b.textContent = label; b.classList.remove('done'); }, 2000); };
    var fallback = function () {
      var a = $('#mail'), r = doc.createRange(), s = window.getSelection();
      r.selectNodeContents(a); s.removeAllRanges(); s.addRange(r);
      try { if (doc.execCommand('copy')) done(); } catch (e) {}
    };
    b.addEventListener('click', function () {
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(b.dataset.copy).then(done, fallback);
      else fallback();
    });
  });

  /* ---------- magnetic primary buttons ---------- */
  if (hover.matches) {
    $$('[data-magnet]').forEach(function (b) {
      var r = null;
      b.addEventListener('pointerenter', function () { r = b.getBoundingClientRect(); b.style.transition = 'transform .2s cubic-bezier(.23,1,.32,1)'; });
      b.addEventListener('pointermove', function (e) {
        if (still() || !r) return;
        var dx = (e.clientX - (r.left + r.width / 2)) / r.width, dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        b.style.transform = 'translate(' + (dx * 10).toFixed(1) + 'px,' + (dy * 8).toFixed(1) + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transition = 'transform .45s cubic-bezier(.23,1,.32,1)'; b.style.transform = ''; });
    });
  }

  /* ---------- hero: marquee sleeps off-screen ---------- */
  if (hero && IO) {
    new IntersectionObserver(function (en) { hero.classList.toggle('is-asleep', !en[0].isIntersecting); }).observe(hero);
    doc.addEventListener('visibilitychange', function () { hero.classList.toggle('is-asleep', doc.hidden); });
  }
})();
