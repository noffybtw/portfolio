/* The headline is a subtitle line: hover a word for its translation, click to save it. Until a visitor does, a cursor shows it. */
(() => {
  'use strict';
  const d = document, $ = (s) => d.querySelector(s);
  d.documentElement.classList.add('js');
  const D = JSON.parse($('#dict').textContent);
  const hero = $('#hero'), subs = $('#subs'), tip = $('#tip'), cur = $('#cur'), toast = $('#toast');
  const words = [...subs.querySelectorAll('.w')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The English page translates into the visitor's language when the dictionary has it.
  let lang = D.lang;
  if (D.auto) for (const l of navigator.languages || []) { const c = String(l).slice(0, 2).toLowerCase(); if (D.tr[c]) { lang = c; break; } }
  if (D.auto && lang !== D.lang) { const t = subs.querySelector('.tr'); t.textContent = D.tr[lang].s; t.lang = lang; }
  const dst = D.tr[lang].w;

  const saved = new Set();
  let shown = null, toastT = 0;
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
    tip.children[2].textContent = saved.has(el) ? D.ui.drop : D.ui.save;
    place(el); tip.classList.add('on');
  }
  function toggle(el) {
    const add = !saved.has(el);
    if (add) saved.add(el); else saved.delete(el);
    el.classList.toggle('saved', add);
    toast.textContent = (add ? D.ui.saved : D.ui.gone) + ': ' + el.textContent + ' · ' + D.ui.total.replace('{n}', saved.size);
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
    const w = e.target.closest('.w'); take();
    if (!w) return hide();
    if (e.pointerType === 'mouse' || shown === w) toggle(w); else show(w);
  });
  addEventListener('resize', () => { if (shown) place(shown); }, { passive: true });

  const wait = (ms, n) => new Promise((ok, no) => setTimeout(() => (n === run ? ok() : no()), ms));
  function point(el) {
    const h = hero.getBoundingClientRect(), r = el.getBoundingClientRect();
    cur.style.setProperty('--cx', Math.round(r.left - h.left + r.width * .6) + 'px');
    cur.style.setProperty('--cy', Math.round(r.top - h.top + r.height * .58) + 'px');
  }
  async function play() {
    const n = ++run;
    try {
      for (let i = 0; ; i++) {
        const el = words[D.order[i % D.order.length]];
        point(el); cur.classList.add('on'); await wait(i ? 800 : 500, n);
        show(el); await wait(i ? 2300 : 3400, n);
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

  // The moving frame: only on a large screen, never with reduced motion or a data saver. A closed root keeps
  // the extension itself (it looks for <video> on every page) away from this decoration.
  const src = hero.dataset.video, net = navigator.connection || {};
  if (src && !calm && !net.saveData && matchMedia('(min-width: 700px)').matches) {
    const go = () => {
      const box = d.createElement('div'); box.className = 'still'; box.style.cssText = 'opacity:0;transition:opacity .9s';
      const v = d.createElement('video');
      v.muted = v.loop = v.playsInline = v.autoplay = true; v.disablePictureInPicture = true;
      v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:60% 40%';
      for (const [t, f] of [['video/webm', 'webm'], ['video/mp4', 'mp4']]) { const s = d.createElement('source'); s.type = t; s.src = src + '.' + f; v.append(s); }
      box.attachShadow({ mode: 'closed' }).append(v);
      v.addEventListener('playing', () => {
        // Same framing as the poster under it: stop the slow drift where it is and give the video that scale.
        const img = hero.querySelector('.still img');
        img.style.animationPlayState = 'paused';
        v.style.transform = getComputedStyle(img).transform;
        box.style.opacity = 1;
      }, { once: true });
      hero.querySelector('.still').after(box);
      new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }).observe(hero);
    };
    if (d.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
  }

  // A phone cannot install it: offer the store link for the computer instead.
  if (matchMedia('(hover: none) and (pointer: coarse)').matches) {
    const btn = $('#share'), url = $('.act .btn').href;
    $('#phone').hidden = false;
    btn.addEventListener('click', async () => {
      if (navigator.share) { try { await navigator.share({ title: 'Subtitle Translator', url }); } catch (_) { /* closed */ } return; }
      try { await navigator.clipboard.writeText(url); btn.textContent = btn.dataset.done; } catch (_) { location.href = url; }
    });
  }
})();
