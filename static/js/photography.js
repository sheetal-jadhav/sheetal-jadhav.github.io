(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let moving = !still.matches;

  // Moving rows: each row is a normal scroller that drifts, so swiping and dragging still work.
  const rows = $$('.pw-row').map(el => {
    const set = $('.pw-set', el), dir = +el.dataset.dir;
    const r = { el, set, dir, pos: null, hold: false, seen: false, until: 0 };
    const clone = () => {
      const c = set.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      $$('button', c).forEach(b => b.tabIndex = -1);
      $$('img', c).forEach(i => i.alt = '');
      el.append(c);
    };
    const fill = () => { while (el.children.length < 2 || el.scrollWidth < set.offsetWidth + el.clientWidth + 40) { if (!set.offsetWidth || el.children.length > 8) break; clone(); } };
    fill(); addEventListener('resize', fill);
    const wait = ms => { r.until = performance.now() + ms; r.pos = null; };
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') r.hold = true; });
    el.addEventListener('pointerleave', () => { r.hold = false; });
    el.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) r.hold = true; });
    el.addEventListener('focusout', () => { r.hold = false; });
    el.addEventListener('wheel', () => wait(1500), { passive: true });
    el.addEventListener('touchstart', () => wait(4000), { passive: true });
    el.addEventListener('touchmove', () => wait(3000), { passive: true });
    let sx = null, sl = 0, moved = false;
    el.addEventListener('mousedown', e => { sx = e.clientX; sl = el.scrollLeft; moved = false; });
    addEventListener('mousemove', e => { if (sx === null) return; const d = e.clientX - sx; if (Math.abs(d) > 5) moved = true; if (moved) { el.scrollLeft = sl - d; wait(800); } });
    addEventListener('mouseup', () => { sx = null; });
    el.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
    return r;
  });
  const io = new IntersectionObserver(es => es.forEach(e => { rows.find(r => r.el === e.target).seen = e.isIntersecting; }), { rootMargin: '80px' });
  rows.forEach(r => io.observe(r.el));
  let last = 0;
  const tick = t => {
    const dt = Math.min(50, t - last); last = t;
    if (moving && !box.open) for (const r of rows) {
      if (!r.seen || r.hold || t < r.until) { r.pos = null; continue; }
      const w = r.set.offsetWidth + parseFloat(getComputedStyle(r.el).columnGap || 0);
      if (r.pos === null) r.pos = r.el.scrollLeft;
      r.pos += r.dir * dt * 0.032;
      if (r.pos >= w) r.pos -= w; else if (r.pos < 0) r.pos += w;
      r.el.scrollLeft = r.pos;
    }
    requestAnimationFrame(tick);
  };

  still.addEventListener('change', e => { moving = !e.matches; });

  // Full-screen slideshow
  const box = $('#pw-box'), big = $('#pw-big'), cap = $('#pw-cap'), auto = $('#pw-auto');
  const sets = $$('.pw-theme').map(s => ({ title: $('h2', s).textContent, ph: $$('.pw-set:first-child img', s).map(i => ({ src: i.getAttribute('src').replace(/-s\.jpg/, '.jpg'), alt: i.alt })) }));
  let T = 0, I = 0, timer = 0, playing = false;
  const sched = () => { clearTimeout(timer); if (playing && box.open) timer = setTimeout(() => show(I + 1), 4500); };
  const show = i => {
    const s = sets[T]; I = (i + s.ph.length) % s.ph.length;
    const p = s.ph[I], pre = new Image();
    const put = () => { if (sets[T].ph[I] !== p) return; big.src = p.src; big.alt = p.alt; big.classList.remove('in'); void big.offsetWidth; big.classList.add('in'); sched(); };
    clearTimeout(timer); pre.onload = pre.onerror = put; pre.src = p.src;
    cap.textContent = `${s.title}, ${I + 1} of ${s.ph.length}`;
    new Image().src = s.ph[(I + 1) % s.ph.length].src;
  };
  const setPlay = on => { playing = on; auto.textContent = on ? 'Pause' : 'Play'; sched(); };
  const open = (t, i, play) => { T = t; big.removeAttribute('src'); box.showModal(); document.documentElement.style.overflow = 'hidden'; setPlay(play); show(i); };
  $('#pw').addEventListener('click', e => {
    const p = e.target.closest('.pw-ph'), b = e.target.closest('.pw-play');
    if (p) open(+p.dataset.theme, +p.dataset.i, false); else if (b) open(+b.dataset.theme, 0, true);
  });
  $('#pw-prev').onclick = () => show(I - 1);
  $('#pw-next').onclick = () => show(I + 1);
  auto.onclick = () => setPlay(!playing);
  $('#pw-close').onclick = () => box.close();
  box.addEventListener('close', () => { clearTimeout(timer); document.documentElement.style.overflow = ''; });
  box.addEventListener('click', e => { if (e.target === box) box.close(); });
  box.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') show(I + 1); else if (e.key === 'ArrowLeft') show(I - 1);
  });
  let tx = null;
  box.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', e => { if (tx === null) return; const d = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(d) > 45) show(I + (d < 0 ? 1 : -1)); });

  requestAnimationFrame(tick);
})();
