/* UniBite Rescue — shared helpers (classic script; exposes window.UBR) */
(function () {
  'use strict';
  const UBR = (window.UBR = window.UBR || {});

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const thb = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  const fmtTHB = (n) => '฿' + thb.format(Math.round(n));
  const fmtNum = (n) => thb.format(Math.round(n));
  const fmtKg = (n) => (n >= 100 ? thb.format(Math.round(n)) : n.toFixed(n < 10 ? 2 : 1)) + ' kg';
  const pad = (n, l = 2) => String(n).padStart(l, '0');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const pct = (orig, now) => Math.round((1 - now / orig) * 100);

  const escapeHTML = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---- storage (safe: private mode / blocked storage never breaks the app) ----
  const memory = {};
  const storage = {
    get(key, fallback) {
      try {
        const raw = window.localStorage.getItem(key);
        return raw == null ? fallback : JSON.parse(raw);
      } catch (e) {
        return key in memory ? memory[key] : fallback;
      }
    },
    set(key, value) {
      memory[key] = value;
      try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage unavailable */ }
    },
    remove(key) {
      delete memory[key];
      try { window.localStorage.removeItem(key); } catch (e) { /* ignore */ }
    },
  };

  // ---- tiny event bus ----
  const listeners = {};
  const bus = {
    on(evt, fn) { (listeners[evt] = listeners[evt] || []).push(fn); return () => bus.off(evt, fn); },
    off(evt, fn) { listeners[evt] = (listeners[evt] || []).filter((f) => f !== fn); },
    emit(evt, data) { (listeners[evt] || []).forEach((fn) => fn(data)); },
  };

  // ---- deterministic pseudo random ----
  function hashStr(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---- pickup windows ----
  // Each item has repeating pickup windows anchored to local midnight (period + phase, minutes),
  // so the countdown is stable across reloads and there is always a live window.
  function nextDeadline(product, now = Date.now()) {
    const d = new Date(now);
    const midnight = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const period = product.window.period * 60000;
    const phase = product.window.phase * 60000;
    const since = now - midnight - phase;
    const k = Math.floor(since / period) + 1;
    return midnight + phase + k * period;
  }
  function fmtRemaining(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
  }
  const fmtClock = (ts) => new Date(ts).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const fmtDateTime = (ts) => new Date(ts).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });

  // ---- decorative QR-like code (NOT a real payment code) ----
  function drawPseudoQR(canvas, seedText, opts = {}) {
    const n = opts.modules || 29;
    const scale = opts.scale || 6;
    const fg = opts.fg || '#1c1917';
    const bg = opts.bg || '#ffffff';
    canvas.width = canvas.height = n * scale;
    const g = canvas.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, canvas.width, canvas.height);
    const r = rng(hashStr(String(seedText)));
    const isFinder = (x, y) => (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
    g.fillStyle = fg;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (isFinder(x, y)) continue;
        const timing = (x === 6 || y === 6) ? (x + y) % 2 === 0 : r() > 0.53;
        if (timing) g.fillRect(x * scale, y * scale, scale, scale);
      }
    }
    const finder = (fx, fy) => {
      g.fillStyle = fg; g.fillRect(fx * scale, fy * scale, 7 * scale, 7 * scale);
      g.fillStyle = bg; g.fillRect((fx + 1) * scale, (fy + 1) * scale, 5 * scale, 5 * scale);
      g.fillStyle = fg; g.fillRect((fx + 2) * scale, (fy + 2) * scale, 3 * scale, 3 * scale);
    };
    finder(0, 0); finder(n - 7, 0); finder(0, n - 7);
    if (opts.center) {
      const c = (n * scale) / 2, rad = scale * 3.2;
      g.fillStyle = bg; g.beginPath(); g.arc(c, c, rad + scale * 0.8, 0, Math.PI * 2); g.fill();
      g.fillStyle = opts.center; g.beginPath(); g.arc(c, c, rad, 0, Math.PI * 2); g.fill();
      g.fillStyle = bg; g.font = `800 ${scale * 2.6}px Syne, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('UB', c, c + scale * 0.2);
    }
  }

  // ---- dialogs with enter/exit animation ----
  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CLOSE_ANIMS = ['pop-out', 'slide-out', 'sheet-down', 'fade-out'];
  function openDialog(dlg) {
    if (!dlg) return;
    if (dlg._closing) { dlg._closing.then(() => openDialog(dlg)); return; }
    if (dlg.open) return;
    dlg.classList.remove('is-closing');
    dlg.showModal();
    UBR.bus.emit('dialog:open', dlg);
  }
  // Plays the exit animation, then closes. Every path cleans up its listener + timer,
  // so a later re-open can never be closed by a stale handler.
  function closeDialog(dlg) {
    if (!dlg || !dlg.open) return Promise.resolve();
    if (dlg._closing) return dlg._closing;
    if (reduceMotion()) { dlg.close(); return Promise.resolve(); }
    dlg.classList.add('is-closing');
    dlg._closing = new Promise((resolve) => {
      let timer = 0;
      const finish = () => {
        clearTimeout(timer);
        dlg.removeEventListener('animationend', onEnd);
        dlg.classList.remove('is-closing');
        if (dlg.open) dlg.close();
        dlg._closing = null;
        resolve();
      };
      const onEnd = (e) => { if (CLOSE_ANIMS.includes(e.animationName) && e.target !== dlg) finish(); };
      timer = setTimeout(finish, 320);
      dlg.addEventListener('animationend', onEnd);
    });
    return dlg._closing;
  }
  // Wire Esc (cancel), backdrop clicks and [data-close] buttons for every dialog.
  function wireDialog(dlg) {
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); if (!dlg.dataset.locked) closeDialog(dlg); });
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg && !dlg.dataset.locked) closeDialog(dlg);
      const closer = e.target.closest('[data-close]');
      if (closer && dlg.contains(closer) && !dlg.dataset.locked) closeDialog(dlg);
    });
  }

  // ---- toasts ----
  function toast(message, { img, action, onAction, icon = 'i-check', timeout = 3200 } = {}) {
    const host = $('[data-toasts]');
    if (!host) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `${img ? `<img src="${img}" alt="">` : `<svg class="ico" aria-hidden="true"><use href="#${icon}"/></svg>`}<p>${message}</p>${action ? `<button type="button">${escapeHTML(action)}</button>` : ''}`;
    if (action) el.querySelector('button').addEventListener('click', () => { onAction && onAction(); remove(); });
    host.appendChild(el);
    while (host.children.length > 3) host.firstElementChild.remove();
    let timer = setTimeout(remove, timeout);
    el.addEventListener('mouseenter', () => clearTimeout(timer));
    el.addEventListener('mouseleave', () => { timer = setTimeout(remove, 1400); });
    function remove() {
      el.classList.add('is-leaving');
      setTimeout(() => el.remove(), 300);
    }
  }

  // ---- count-up animation ----
  function countUp(el, to, { format = fmtNum, duration = 1100 } = {}) {
    const from = Number(el.dataset.value || 0);
    el.dataset.value = to;
    if (reduceMotion() || from === to) { el.textContent = format(to); return; }
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / duration);
      const e = 1 - Math.pow(1 - k, 3);
      el.textContent = format(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  const icon = (id, cls = 'ico') => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;

  Object.assign(UBR, {
    $, $$, fmtTHB, fmtNum, fmtKg, pad, clamp, pct, escapeHTML, storage, bus, rng, hashStr,
    nextDeadline, fmtRemaining, fmtClock, fmtDateTime, drawPseudoQR,
    openDialog, closeDialog, wireDialog, toast, countUp, icon, reduceMotion,
  });
})();
