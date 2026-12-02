/* UniBite Rescue — campus impact counters (demo base totals + this device's receipts). */
(function () {
  'use strict';
  const UBR = window.UBR;
  const { $$, fmtNum, fmtTHB, fmtKg, receipts, bus, IMPACT_BASE } = UBR;

  const seen = new WeakSet();

  function totals() {
    const mine = receipts.impact();
    return { mine, all: { meals: IMPACT_BASE.meals + mine.meals, thb: IMPACT_BASE.thb + mine.thb, kg: IMPACT_BASE.kg + mine.kg } };
  }

  function paint(el, animate) {
    const { all } = totals();
    const key = el.dataset.impact;
    const value = all[key];
    if (animate) UBR.countUp(el, value, { format: fmtNum, duration: 1400 });
    else { el.dataset.value = value; el.textContent = fmtNum(value); }
  }

  function refresh() {
    const { mine } = totals();
    // only numbers already revealed are updated (others count up when they scroll into view)
    $$('[data-impact]').forEach((el) => { if (seen.has(el)) paint(el, true); });
    $$('[data-impact-yours]').forEach((el) => {
      const k = el.dataset.impactYours;
      el.textContent = k === 'thb' ? fmtTHB(mine.thb) : k === 'kg' ? fmtKg(mine.kg) : fmtNum(mine.meals);
    });
  }

  function reveal(el) {
    if (seen.has(el)) return;
    seen.add(el);
    el.dataset.value = 0;
    paint(el, true);
  }

  function init() {
    const els = $$('[data-impact]');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => entries.forEach((en) => {
        if (en.isIntersecting && en.intersectionRatio > 0) reveal(en.target);
      }), { threshold: 0.4 });
      els.filter((el) => !el.closest('.chapter')).forEach((el) => io.observe(el));
    } else {
      els.forEach(reveal);
    }
    // hero chapter 5 counters animate when that chapter becomes active
    bus.on('hero:chapter', (i) => {
      if (i === 4) $$('.chapter [data-impact]').forEach((el) => { seen.delete(el); reveal(el); });
    });
    bus.on('receipts:change', refresh);
    refresh();
  }

  UBR.initImpact = init;
})();
