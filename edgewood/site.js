{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const top = $('.top'), hero = $('.hero'), stage = $('.stage'), walk = $('.walk'), dock = $('.dock');
  const shots = $$('.pin figure'), steps = $$('.steps button');

  const still = () => root.classList.toggle('still', reduced.matches);
  still(); reduced.addEventListener('change', () => { still(); frame(); });

  // 0..1 progress of a sticky section
  const progress = el => clamp(-el.getBoundingClientRect().top / Math.max(1, el.offsetHeight - el.firstElementChild.offsetHeight));

  // Keep the roofline at a good height whatever the window shape
  const fit = () => {
    if (innerWidth <= 700) { stage.style.setProperty('--lift', '0px'); return; }
    const h = $('.scene').offsetHeight, roof = h * .40;
    const want = innerHeight * .45;
    stage.style.setProperty('--lift', clamp(want - roof, innerHeight - h, 0) + 'px');
  };

  let queued = false, current = 0;
  const frame = () => {
    queued = false;
    const past = scrollY > hero.offsetHeight - innerHeight * .9;
    top.classList.toggle('solid', scrollY > hero.offsetHeight - 80);
    dock.classList.toggle('up', past);
    if (root.classList.contains('still')) { stage.style.setProperty('--t', 0); return; }
    stage.style.setProperty('--t', progress(hero).toFixed(4));
    // each view holds, then the next one rises over it
    const p = progress(walk) * (shots.length - .5);
    shots.forEach((s, i) => {
      const r = i ? clamp((p - i + .75) / .5) : 1;
      s.style.setProperty('--r', (r * r * (3 - 2 * r)).toFixed(4));
      s.style.setProperty('--q', (i ? clamp(p - i + .5) : clamp(p * 2)).toFixed(4));
      s.style.setProperty('--z', clamp((p - i) / 1.5).toFixed(3));
    });
    const now = clamp(Math.round(p), 0, shots.length - 1);
    if (now !== current) {
      current = now;
      steps.forEach((b, i) => i === now ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
    }
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', () => { fit(); ask(); });
  fit(); frame();

  // Opening move: the firs part and the name rises behind the roof
  if (!reduced.matches && scrollY < 50) {
    const t0 = performance.now(), run = t => {
      const u = clamp((t - t0) / 1900), e = 1 - Math.pow(1 - u, 4);
      stage.style.setProperty('--in', e.toFixed(4));
      if (u < 1) requestAnimationFrame(run);
    };
    stage.style.setProperty('--in', 0);
    requestAnimationFrame(run);
  }

  steps.forEach((b, i) => b.addEventListener('click', () => {
    const span = walk.offsetHeight - walk.firstElementChild.offsetHeight;
    scrollTo({ top: walk.getBoundingClientRect().top + scrollY + span * (i / (shots.length - .5)) + 2 });
  }));

  // current section in the menu
  const links = $$('#menu a, .dock a[href^="#"]');
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) links.forEach(a => a.hash === '#' + e.target.id ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'));
  }), { rootMargin: '-45% 0px -50%' });
  ['#homes', '#services', '#contact'].forEach(id => spy.observe($(id)));

  // full-size photos
  const view = $('#view');
  $$('[data-full]').forEach(b => b.addEventListener('click', () => {
    const from = $('img', b), to = $('img', view);
    to.src = from.src; to.alt = from.alt; view.showModal();
    const pan = to.parentElement; pan.scrollLeft = (pan.scrollWidth - pan.clientWidth) / 2;
  }));
  view.addEventListener('click', e => { if (e.target === view) view.close(); });

  // The form has no server: it composes an email for the visitor to send
  $('#ask').addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(e.target), v = k => String(d.get(k) || '').trim();
    const body = [v('msg'), '', v('name'), v('phone')].join('\n').trim();
    location.href = 'mailto:kyle@edgewoodconstruction.ca?subject=' + encodeURIComponent(v('kind') + ' enquiry from ' + v('name')) + '&body=' + encodeURIComponent(body);
    $('.note').textContent = 'Your email should be open now. If nothing happened, call 604-983-3330 or write to kyle@edgewoodconstruction.ca.';
  });
  $('#yr').textContent = new Date().getFullYear();
}
