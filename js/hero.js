/* UniBite Rescue — scroll-driven cinematic hero.
   Maps scroll progress through the pinned hero to 100 pre-rendered WebP frames
   (assets/frames/{desktop|mobile}/hero-000.webp …) and to 5 storytelling chapters.
   Scrolling up plays the same frames in reverse. */
(function () {
  'use strict';
  const UBR = window.UBR;
  const { $, $$, clamp, bus } = UBR;

  const FRAME_COUNT = 100;
  const CHAPTERS = 5;
  // backdrop colour per chapter: dim waste → paprika drop → terracotta quality → charcoal pickup → emerald impact
  const BG = ['#1d1916', '#a9351e', '#b9532d', '#241b17', '#0f241b'];
  const GLOW = [[150, 160, 190, 0.12], [255, 180, 110, 0.30], [255, 214, 160, 0.34], [232, 169, 35, 0.22], [31, 191, 134, 0.30]];

  const hexToRgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const BG_RGB = BG.map(hexToRgb);
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  function init() {
    const hero = $('[data-hero]');
    if (!hero) return;
    const sticky = $('.hero__sticky', hero);
    const canvas = $('[data-hero-canvas]', hero);
    const ctx = canvas.getContext('2d', { alpha: true });
    const chapters = $$('.chapter', hero);
    const copies = $$('.chapter__copy', hero);
    const railBtns = $$('[data-goto-chapter]', hero);
    const bar = $('[data-hero-progress]', hero);
    const loader = $('[data-hero-loader]', hero);
    const loaderText = $('[data-hero-loader-text]', hero);

    const saveData = !!(navigator.connection && navigator.connection.saveData);
    const set = window.innerWidth <= 600 || saveData ? 'mobile' : 'desktop';
    const src = (i) => `assets/frames/${set}/hero-${String(i).padStart(3, '0')}.webp`;

    const frames = new Array(FRAME_COUNT).fill(null);
    let loadedCount = 0;
    let target = 0, current = 0, drawn = -1, needsDraw = true, running = false, visible = true;
    let stage = { x: 0, y: 0, size: 0 }, dpr = 1, activeChapter = -1, progress = 0, lastImg = null;

    /* ---------- progressive frame loading (keyframes first) ---------- */
    // pass 1: first + last frame, pass 2: every 10th, pass 3: every 5th, then every 2nd, then the rest
    const order = [0, FRAME_COUNT - 1];
    const seen = new Set(order);
    [10, 5, 2, 1].forEach((step) => {
      for (let i = 0; i < FRAME_COUNT; i += step) if (!seen.has(i)) { seen.add(i); order.push(i); }
    });
    const KEYFRAMES = 2 + Math.ceil(FRAME_COUNT / 10) - 1; // enough to scrub the whole story
    let cursor = 0, inflight = 0;
    const MAX_INFLIGHT = 6;
    function pump() {
      while (inflight < MAX_INFLIGHT && cursor < order.length) {
        const i = order[cursor++];
        inflight++;
        const img = new Image();
        img.decoding = 'async';
        img.src = src(i);
        const done = (ok) => {
          inflight--;
          if (ok) { frames[i] = img; loadedCount++; needsDraw = true; kick(); }
          updateLoader();
          pump();
        };
        if (img.decode) img.decode().then(() => done(true), () => done(img.complete && img.naturalWidth > 0));
        else { img.onload = () => done(true); img.onerror = () => done(false); }
      }
    }
    function updateLoader() {
      const pct = Math.round((loadedCount / FRAME_COUNT) * 100);
      if (loaderText) loaderText.textContent = `Plating the rescue box… ${pct}%`;
      if (loader && (loadedCount >= KEYFRAMES || cursor >= order.length) && !loader.classList.contains('is-done')) {
        loader.classList.add('is-done');
        loader.setAttribute('aria-hidden', 'true');
      }
    }
    function nearest(i) {
      if (frames[i]) return frames[i];
      for (let d = 1; d < FRAME_COUNT; d++) {
        if (i - d >= 0 && frames[i - d]) return frames[i - d];
        if (i + d < FRAME_COUNT && frames[i + d]) return frames[i + d];
      }
      return null;
    }

    /* ---------- layout ---------- */
    function layout() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = sticky.clientWidth, h = sticky.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const compact = w <= 860 || w / h <= 1;
      if (compact) {
        const maxCopy = Math.max(...copies.map((c) => c.offsetHeight), 160);
        sticky.style.setProperty('--copy-h', maxCopy + 'px');
        const headerH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 60;
        const top = headerH + 6;
        const bottom = h - (86 + maxCopy + 6);
        const size = Math.max(180, Math.min(w * 1.06, bottom - top + 40));
        stage = { x: w / 2, y: top + Math.max(0, bottom - top) / 2 + 10, size };
      } else {
        const size = Math.min(h * 0.96, w * 0.58);
        stage = { x: w / 2, y: h * 0.53, size };
      }
      needsDraw = true;
      kick();
    }

    /* ---------- scroll → progress ---------- */
    function readScroll() {
      const rect = hero.getBoundingClientRect();
      const scrollable = rect.height - window.innerHeight;
      progress = scrollable > 0 ? clamp(-rect.top / scrollable, 0, 1) : 0;
      target = progress * (FRAME_COUNT - 1);
      if (UBR.reduceMotion()) current = target;
      setChapter(progress);
      if (bar) bar.style.transform = `scaleX(${progress.toFixed(4)})`;
      hero.classList.toggle('is-scrolled', progress > 0.015);
      paintBackdrop(progress);
      kick();
    }

    function setChapter(p) {
      const idx = Math.min(CHAPTERS - 1, Math.floor(p * CHAPTERS + 1e-6));
      if (idx === activeChapter) return;
      activeChapter = idx;
      chapters.forEach((c, j) => {
        c.classList.toggle('is-active', j === idx);
        c.classList.toggle('is-past', j < idx);
      });
      railBtns.forEach((b, j) => {
        b.classList.toggle('is-active', j === idx);
        if (j === idx) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      });
      bus.emit('hero:chapter', idx);
    }

    function paintBackdrop(p) {
      const pos = clamp(p * CHAPTERS - 0.5, 0, CHAPTERS - 1);
      const i = Math.floor(pos), f = pos - i, j = Math.min(CHAPTERS - 1, i + 1);
      const ease = f * f * (3 - 2 * f);
      const bg = mix(BG_RGB[i], BG_RGB[j], ease).map(Math.round);
      const gl = mix(GLOW[i], GLOW[j], ease);
      sticky.style.setProperty('--hero-bg', `rgb(${bg.join(',')})`);
      sticky.style.setProperty('--hero-glow', `rgba(${Math.round(gl[0])},${Math.round(gl[1])},${Math.round(gl[2])},${gl[3].toFixed(3)})`);
    }

    /* ---------- render loop (only runs while something changes) ---------- */
    function kick() {
      if (!running && visible) { running = true; requestAnimationFrame(tick); }
    }
    function tick() {
      const diff = target - current;
      current = Math.abs(diff) < 0.01 ? target : current + diff * 0.2;
      if (needsDraw || Math.round(current) !== Math.round(drawn) || nearest(Math.round(current)) !== lastImg) draw(current);
      if (Math.abs(target - current) > 0.001 && visible) requestAnimationFrame(tick);
      else running = false;
    }
    function draw(pos) {
      // nearest frame only (no cross-fade) keeps every frame crisp, with no ghosting
      const a = nearest(Math.round(pos));
      if (!a) return;
      needsDraw = false;
      drawn = pos;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const s = stage.size * dpr, x = stage.x * dpr - s / 2, y = stage.y * dpr - s / 2;
      ctx.drawImage(a, x, y, s, s);
      lastImg = a;
    }

    /* ---------- chapter rail ---------- */
    railBtns.forEach((btn) => btn.addEventListener('click', () => {
      const i = Number(btn.dataset.gotoChapter);
      const top = hero.getBoundingClientRect().top + window.scrollY;
      const scrollable = hero.offsetHeight - window.innerHeight;
      window.scrollTo({ top: top + scrollable * ((i + 0.45) / CHAPTERS), behavior: UBR.reduceMotion() ? 'auto' : 'smooth' });
    }));

    /* ---------- events ---------- */
    window.addEventListener('scroll', readScroll, { passive: true });
    let rT;
    window.addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(() => { layout(); readScroll(); }, 80); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        if (visible) { needsDraw = true; kick(); }
      }).observe(hero);
    }

    layout();
    readScroll();
    pump();
    UBR.hero = { get chapter() { return activeChapter; }, get progress() { return progress; } };
  }

  UBR.initHero = init;
})();
