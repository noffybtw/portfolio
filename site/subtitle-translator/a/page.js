/* The headline is a subtitle line: hover a word for its translation, click to save it. Until a visitor does, a cursor shows it. */
(() => {
  'use strict';
  const d = document, $ = (s) => d.querySelector(s);
  const D = JSON.parse($('#dict').textContent);
  const hero = $('#hero'), subs = $('#subs'), tip = $('#tip'), cur = $('#cur'), toast = $('#toast');
  const words = [...subs.querySelectorAll('.w')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The English page translates into the visitor's language when the dictionary has it.
  let lang = D.lang;
  if (D.auto) for (const l of navigator.languages || []) { const c = String(l).slice(0, 2).toLowerCase(); if (D.tr[c]) { lang = c; break; } }
  if (D.auto && lang !== D.lang) { const t = subs.querySelector('.tr'); t.firstElementChild.textContent = D.tr[lang].s; t.lang = lang; }
  const dst = D.tr[lang].w;

  const saved = new Set();
  let shown = null, toastT = 0, finger = false;       // the hint speaks of a click or of a tap
  function hide() { tip.classList.remove('on'); if (shown) shown.classList.remove('on'); shown = null; }
  function place(el) {
    const h = hero.getBoundingClientRect(), r = el.getBoundingClientRect(), w = tip.offsetWidth;
    // Always above the whole line block, so the tooltip never covers a line of the headline.
    const x = Math.max(12, Math.min(r.left + r.width / 2 - h.left - w / 2, h.width - w - 12));
    tip.style.setProperty('--x', Math.round(x) + 'px');
    tip.style.setProperty('--y', Math.round(subs.firstElementChild.getBoundingClientRect().top - h.top - tip.offsetHeight - 12) + 'px');
  }
  function show(el) {
    if (shown && shown !== el) shown.classList.remove('on');
    shown = el; el.classList.add('on');
    tip.children[0].textContent = el.textContent;
    tip.children[1].textContent = dst[words.indexOf(el)]; tip.children[1].lang = lang;
    tip.children[2].textContent = D.ui[(saved.has(el) ? 'drop' : 'save') + (finger ? '_m' : '')];
    place(el); tip.classList.add('on');
  }
  function toggle(el) {
    const add = !saved.has(el);
    if (add) saved.add(el); else saved.delete(el);
    el.classList.toggle('saved', add);
    toast.textContent = (add ? D.ui.saved : D.ui.gone) + ': ' + el.textContent + ', ' + D.ui.total.replace('{n}', saved.size);
    toast.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('on'), 2200);
    show(el);
  }

  // The visitor takes over: a real mouse move or a tap stops the show for good.
  let run = 0, mine = false;
  function take() { if (mine) return; mine = true; run++; cur.classList.remove('on', 'down'); hide(); }
  subs.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !(e.movementX || e.movementY || mine)) return;
    take(); const w = e.target.closest('.w');
    if (w) { if (w !== shown) show(w); } else hide();
  });
  subs.addEventListener('pointerleave', (e) => { if (mine && e.pointerType === 'mouse') hide(); });
  subs.addEventListener('click', (e) => {
    const w = e.target.closest('.w'); finger = e.pointerType === 'touch'; take();
    if (!w) return hide();
    if (e.pointerType === 'mouse' || shown === w) toggle(w); else show(w);
  });
  addEventListener('resize', () => { if (shown) place(shown); }, { passive: true });

  const wait = (ms, n) => new Promise((ok, no) => setTimeout(() => (n === run ? ok() : no()), ms));
  function point(el) {
    const h = hero.getBoundingClientRect(), r = el.getBoundingClientRect();
    cur.style.setProperty('--cx', Math.round(r.left - h.left + r.width * .6) + 'px');
    cur.style.setProperty('--cy', Math.round(r.top - h.top + r.height * .74) + 'px');
  }
  // Once through the four words, then it rests on the first one.
  let turn = 0;
  async function play() {
    const n = ++run;
    try {
      for (let i = 0; ; i++) {
        const el = words[D.order[turn % D.order.length]];
        point(el); cur.classList.add('on'); await wait(i ? 800 : 500, n);
        show(el); if (turn === D.order.length) return;
        await wait(i ? 2300 : 3400, n); turn++;
        hide(); await wait(260, n);
      }
    } catch (_) { /* taken over or off screen */ }
  }
  const start = () => (d.fonts && d.fonts.ready ? d.fonts.ready : Promise.resolve()).then(() => {
    if (calm) { show(words[D.order[0]]); return; }
    new IntersectionObserver(([e]) => {
      if (mine) return;
      if (e.isIntersecting) play(); else { run++; hide(); cur.classList.remove('on'); }
    }, { threshold: .3 }).observe(subs);
  });
  start();

  // Films: muted, looped, only while on screen, never with reduced motion or a data saver. A closed root keeps
  // the extension itself (it looks for <video> on every page) away from these decorations.
  const still = calm || (navigator.connection || {}).saveData;
  function film(host, src, fit) {
    const box = d.createElement('div'), v = d.createElement('video');
    box.style.cssText = 'position:absolute;inset:0;opacity:0;transition:opacity .3s';
    v.muted = v.loop = v.playsInline = true; v.disablePictureInPicture = true; v.preload = 'auto';
    v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:' + (fit || '50% 50%');
    for (const x of ['webm', 'mp4']) { const s = d.createElement('source'); s.type = 'video/' + x; s.src = src + '.' + x; v.append(s); }
    box.attachShadow({ mode: 'closed' }).append(v);
    v.addEventListener('playing', () => { box.style.opacity = 1; }, { once: true });
    host.append(box);
    return { v, box };
  }
  const start1 = (v) => v.play().catch(() => { /* a phone that saves power keeps the still */ });
  const heroSrc = hero.dataset.video;
  if (heroSrc && !still) {
    const go = () => {
      // The phone picture is a crop of the film (its middle is at 58 % of the width): keep the same crop.
      const w = hero.clientWidth, vw = hero.clientHeight * 1280 / 704;
      const f = film(hero.querySelector('.still'), heroSrc, innerWidth < 700 && vw > w ? (100 * (.581 * vw - w / 2) / (vw - w)).toFixed(1) + '% 50%' : '60% 40%');
      new IntersectionObserver(([e]) => { if (e.isIntersecting) start1(f.v); else f.v.pause(); }).observe(hero);
    };
    if (d.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
  }

  // Pictures start to load long before they come on screen.
  const near = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.loading = 'eager'; near.unobserve(e.target); } }), { rootMargin: '1500px 0px' });
  d.querySelectorAll('img[loading=lazy]').forEach((i) => near.observe(i));

  // The four steps: on a wide screen the player shows the step that is read.
  const steps = [...d.querySelectorAll('.steps li')], wide = matchMedia('(min-width: 1024px)');
  const films = new Map(), seen = new Set();
  let now = steps[0];
  function playSteps() {
    for (const [li, f] of films) if (seen.has(li) && (!wide.matches || li === now)) start1(f.v); else f.v.pause();
  }
  function turnTo(li) {
    if (li === now) return;
    now.classList.remove('now'); now = li; now.classList.add('now');
    if (films.has(li)) films.get(li).v.currentTime = 0;
    playSteps();
  }
  now.classList.add('now');
  const read = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) turnTo(e.target.closest('li')); }), { rootMargin: '-50% 0px -50% 0px' });
  steps.forEach((li) => read.observe(li.querySelector('.step')));
  if (!still) {
    const load = (li) => { const p = li.querySelector('figure'); films.set(li, film(p.querySelector('picture'), p.dataset.film + (wide.matches ? '-d' : '-m'))); };
    const look = new IntersectionObserver((es) => {
      es.forEach((e) => { const li = e.target.closest('li'); if (e.isIntersecting) { seen.add(li); if (!films.has(li)) load(li); } else seen.delete(li); });
      playSteps();
    }, { threshold: .35 });
    steps.filter((li) => li.querySelector('[data-film]')).forEach((li) => look.observe(li.querySelector('figure')));
    wide.addEventListener('change', () => { const had = [...films]; films.clear(); had.forEach(([li, f]) => { f.v.pause(); f.box.remove(); load(li); }); playSteps(); });
  }

  // The keys: folded on a phone; on a computer a pressed key lights its line up. The browser keeps its own shortcuts.
  const keys = $('#keys'), narrow = matchMedia('(max-width: 767px)');
  const fold = () => { keys.open = !narrow.matches; };
  fold(); narrow.addEventListener('change', fold);
  let hitT = 0;
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || narrow.matches) return;
    const li = keys.querySelector('[data-key="' + String(e.code).replace(/^Key/, '') + '"]');
    if (!li) return;
    keys.querySelectorAll('.hit').forEach((x) => x.classList.remove('hit'));
    li.classList.add('hit'); clearTimeout(hitT); hitT = setTimeout(() => li.classList.remove('hit'), 1600);
  });

  // The lights: the visitor's choice stays, without one the page follows the device.
  const root = d.documentElement, night = matchMedia('(prefers-color-scheme: dark)');
  const kept = () => { try { return localStorage.getItem('st-theme'); } catch (_) { return null; } };
  function lights(t) {
    const set = () => { root.dataset.theme = t; d.querySelectorAll('meta[name=theme-color]').forEach((m) => { m.content = t === 'dark' ? '#070d1a' : '#ffffff'; }); };
    if (d.startViewTransition && !calm) d.startViewTransition(set); else set();
  }
  $('#sw').addEventListener('click', () => {
    const t = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('st-theme', t); } catch (_) { /* private mode: the choice lives on this page only */ }
    lights(t);
  });
  night.addEventListener('change', () => { if (!kept()) lights(night.matches ? 'dark' : 'light'); });

  // A phone cannot install it: send the store link to the computer instead.
  const url = $('.act .get').href;
  d.querySelectorAll('.send').forEach((b) => b.addEventListener('click', async () => {
    if (navigator.share) { try { await navigator.share({ title: 'Subtitle Translator', url }); } catch (_) { /* closed */ } return; }
    try { await navigator.clipboard.writeText(url); b.textContent = b.dataset.done; } catch (_) { location.href = url; }
  }));
})();
