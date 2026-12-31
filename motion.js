/* RoleDrill motion: voice wave, scroll-spoken drill, reveals. No dependencies.
   Everything is visible without this file; it only adds movement. */
(function () {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* Header */
  const header = document.querySelector('.site-header');
  const stick = () => header.classList.toggle('is-stuck', scrollY > 24);
  addEventListener('scroll', stick, { passive: true });
  stick();

  /* Voice wave. The middle bar is "now"; older sound travels outward, like the logo mark. */
  function level(t) {
    const phrase = clamp(Math.sin(t * 0.9) * 1.4 + 0.85, 0.1, 1);
    const syllable = 0.5 * Math.abs(Math.sin(t * 4.7)) + 0.32 * Math.abs(Math.sin(t * 7.9 + 1)) + 0.18 * Math.abs(Math.sin(t * 13.3 + 2));
    return phrase * syllable;
  }

  function Wave(canvas) {
    const mode = canvas.dataset.wave;
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, accent = '', pointer = -1e4, push = 0, visible = false, raf = 0;

    function theme() {
      accent = getComputedStyle(root).getPropertyValue(mode === 'light' ? '--accent' : '--accent-luminous').trim();
    }
    function size() {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function draw(ms) {
      const t = calm ? 7.4 : ms / 1000;
      const bar = mode === 'light' ? 5 : w < 720 ? 5 : 8;
      const step = bar * 2.1;
      const n = Math.ceil(w / 2 / step);
      const tall = h * (mode === 'quiet' ? 0.62 : 0.94);
      const intro = calm ? 1 : clamp((ms - born) / 1400, 0, 1);
      ctx.clearRect(0, 0, w, h);
      for (let i = -n; i <= n; i++) {
        const d = Math.abs(i), far = d / n;
        const x = w / 2 + i * step;
        const near = push * Math.exp(-Math.pow((x - pointer) / 110, 2));
        const grow = clamp(intro * 1.8 - far * 0.8, 0, 1);
        const v = clamp(level(t * 0.8 - d * 0.055 + 20) * (1 - far * 0.45) + near * 0.35, 0, 1);
        const len = Math.max(bar, tall * v * grow);
        if (d === 0) { ctx.globalAlpha = 1; ctx.fillStyle = mode === 'light' ? '#0E1324' : '#fff'; }
        else { ctx.globalAlpha = clamp(1 - far * 0.85 + near * 0.5, 0.12, 1); ctx.fillStyle = accent; }
        ctx.beginPath();
        ctx.roundRect(x - bar / 2, (h - len) / 2, bar, len, bar / 2);
        ctx.fill();
      }
    }
    function loop(ms) {
      push *= 0.97;
      draw(ms);
      raf = visible ? requestAnimationFrame(loop) : 0;
    }
    const born = performance.now();
    theme(); size(); draw(born);
    new ResizeObserver(() => { size(); draw(performance.now()); }).observe(canvas);
    new MutationObserver(() => { theme(); draw(performance.now()); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    if (calm) return;
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(loop);
    }).observe(canvas);
    canvas.addEventListener('pointermove', (e) => { pointer = e.offsetX; push = 1; });
  }
  if (CanvasRenderingContext2D.prototype.roundRect) document.querySelectorAll('[data-wave]').forEach(Wave);

  if (calm) return;

  /* Drill: scroll speaks the answer, beats fill, then the score lands */
  const drill = document.querySelector('.drill');
  if (drill && innerHeight >= 560) {
    const beats = [...drill.querySelectorAll('[data-beat]')].map((el) => {
      const words = el.textContent.split(' ');
      el.textContent = '';
      return words.map((word, i) => {
        const s = document.createElement('span');
        s.className = 'w';
        s.textContent = word;
        if (i) el.append(' ');
        el.append(s);
        return s;
      });
    });
    const marks = [...drill.querySelectorAll('.drill-foot li')];
    const result = drill.querySelector('.drill-result');
    const nums = [...drill.querySelectorAll('[data-count]')].map((el) => ({ el, to: +el.textContent }));
    const total = beats.flat().length;
    let shown = false;
    drill.classList.add('is-live');

    function count() {
      const start = performance.now();
      (function tick(now) {
        const p = clamp((now - start) / 1100, 0, 1), e = 1 - Math.pow(1 - p, 3);
        nums.forEach((n) => { n.el.textContent = Math.round(n.to * e); });
        if (p < 1) requestAnimationFrame(tick);
      })(start);
    }
    function speak() {
      const r = drill.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - innerHeight), 0, 1);
      let said = clamp((p - 0.02) / 0.7, 0, 1) * total;
      beats.forEach((words, b) => {
        const f = clamp(said / words.length, 0, 1);
        marks[b].style.setProperty('--fill', f);
        marks[b].classList.toggle('on', f > 0);
        words.forEach((el, i) => el.classList.toggle('said', i < said));
        said -= words.length;
      });
      const show = p > 0.75;
      if (show && !shown) count();
      shown = show;
      result.classList.toggle('show', show);
    }
    addEventListener('scroll', speak, { passive: true });
    addEventListener('resize', speak);
    speak();
  }

  /* Reveals */
  const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.remove('wait'); seen.unobserve(e.target); }
  }), { threshold: 0.15 });
  document.querySelectorAll('.reveal').forEach((el) => {
    if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('wait'); seen.observe(el); }
  });

  /* Table of contents follows the reader */
  const links = [...document.querySelectorAll('.doc-toc a')];
  if (links.length) {
    const targets = links.map((a) => document.querySelector(a.getAttribute('href')));
    const here = () => {
      let k = 0;
      targets.forEach((t, i) => { if (t.getBoundingClientRect().top < innerHeight * 0.35) k = i; });
      if (innerHeight + scrollY >= document.body.scrollHeight - 4) k = links.length - 1;
      links.forEach((a, i) => a.classList.toggle('is-here', i === k));
    };
    addEventListener('scroll', here, { passive: true });
    here();
  }
})();
