/* home.js: home page only. Runs after main.js (same defer order). */
(function () {
  var root = document.documentElement, still = window.__still || function () { return true; };
  var IO = 'IntersectionObserver' in window;

  /* hero: word swap + counter; both stop with paused or reduced motion */
  var words = document.querySelectorAll('.word-slot .word'), wi = 0, wTimer = null;
  function nextWord() {
    var cur = words[wi]; wi = (wi + 1) % words.length; var nxt = words[wi];
    cur.classList.remove('active'); cur.classList.add('leaving'); nxt.classList.add('active');
    setTimeout(function () { cur.classList.remove('leaving'); }, 450);
  }
  function syncWords() {
    var run = words.length && !still() && !document.hidden;
    root.classList.toggle('swap-on', !!words.length && !still());
    if (run && !wTimer) wTimer = setInterval(nextWord, 2400);
    if (!run && wTimer) { clearInterval(wTimer); wTimer = null; }
  }
  syncWords();
  document.addEventListener('visibilitychange', syncWords);
  document.addEventListener('motionchange', syncWords);
  var counter = document.querySelector('.counter');
  if (counter && !still()) {
    var target = +counter.dataset.target, t0 = 0;
    (function tick(ts) {
      if (ts) { if (!t0) t0 = ts; var p = Math.min(1, (ts - t0) / 900); counter.textContent = p < 1 ? Math.round((1 - Math.pow(1 - p, 3)) * target) : target; if (p >= 1) return; }
      requestAnimationFrame(tick);
    })();
  }

  /* work filter: aria-pressed chips, polite count, ?tag= in the URL, View Transitions when available */
  var chips = [].slice.call(document.querySelectorAll('.chip')), cards = [].slice.call(document.querySelectorAll('#grid .case'));
  var live = document.getElementById('work-live');
  function plural(n) {
    if (live.dataset.lang === 'cs') return n === 1 ? live.dataset.one : (n >= 2 && n <= 4 ? live.dataset.few : live.dataset.many);
    return n === 1 ? live.dataset.one : live.dataset.many;
  }
  function apply(tag, announce) {
    var n = 0;
    chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.dataset.tag === tag)); });
    cards.forEach(function (c) { var on = tag === 'all' || c.dataset.tags.split(' ').indexOf(tag) > -1; c.hidden = !on; if (on) n++; });
    if (announce) live.textContent = n + ' ' + plural(n);
  }
  function choose(tag) {
    var u = new URL(location.href);
    if (tag === 'all') u.searchParams.delete('tag'); else u.searchParams.set('tag', tag);
    history.replaceState(null, '', u.pathname + u.search + u.hash);
    var run = function () { apply(tag, true); };
    if (document.startViewTransition && !still()) document.startViewTransition(run).finished.then(refresh, refresh);
    else { run(); refresh(); }
  }
  function refresh() { if (window.ScrollTrigger) ScrollTrigger.refresh(); }
  chips.forEach(function (c) { c.addEventListener('click', function () { choose(c.dataset.tag); }); });
  var initial = new URLSearchParams(location.search).get('tag');
  if (initial && chips.some(function (c) { return c.dataset.tag === initial; })) apply(initial, false);

  /* terminal: types the real commands once visible, done within ~2 s; outputs appear as written */
  var term = document.querySelector('.term');
  if (term && IO && !still()) {
    var cmds = [].slice.call(term.querySelectorAll('.tc')), outs = [].slice.call(term.querySelectorAll('.to'));
    var texts = cmds.map(function (c) { return c.textContent; }), total = texts.join('').length;
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return; io.disconnect();
      term.classList.add('typing');
      var body = term.querySelector('.term-body'); body.setAttribute('aria-busy', 'true');
      cmds.forEach(function (c) { c.textContent = ''; });
      var caret = document.createElement('span'); caret.className = 'caret'; caret.setAttribute('aria-hidden', 'true');
      var per = 1500 / total, t0 = 0;
      function step(ts) {
        if (!t0) t0 = ts;
        var left = Math.floor((ts - t0) / per), done = true;
        for (var j = 0; j < cmds.length; j++) {
          if (left >= texts[j].length) { if (cmds[j].textContent !== texts[j]) cmds[j].textContent = texts[j]; outs[j].classList.add('on'); left -= texts[j].length; continue; }
          cmds[j].textContent = texts[j].slice(0, Math.max(0, left)); cmds[j].after(caret); done = false; break;
        }
        if (!done) requestAnimationFrame(step);
        else { caret.remove(); term.classList.remove('typing'); body.removeAttribute('aria-busy'); }
      }
      requestAnimationFrame(step);
    }, { threshold: 0.4 });
    io.observe(term);
  }

  /* featured: pinned horizontal strip on desktop with motion; a plain stack everywhere else */
  document.addEventListener('DOMContentLoaded', function () {
    var G = window.gsap && window.ScrollTrigger, pin = document.querySelector('.feat-pin'), track = document.querySelector('.feat-track');
    if (!G || !pin || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.matchMedia().add('(min-width: 1001px)', function () {
      root.classList.add('hscroll');
      var dist = function () { return Math.max(0, track.scrollWidth - innerWidth); };
      var tw = gsap.to(track, { x: function () { return -dist(); }, ease: 'none',
        scrollTrigger: { trigger: pin, start: 'top top', end: function () { return '+=' + dist(); }, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 } });
      ScrollTrigger.refresh();
      return function () { root.classList.remove('hscroll'); tw.scrollTrigger && tw.scrollTrigger.kill(); tw.kill(); gsap.set(track, { clearProps: 'transform' }); };
    });
  });
})();
