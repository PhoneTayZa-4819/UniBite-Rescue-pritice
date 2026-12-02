/* UniBite Rescue — bootstrap. */
(function () {
  'use strict';
  const UBR = window.UBR;
  const { $, $$ } = UBR;

  function initHeader() {
    const header = $('[data-header]');
    const hero = $('[data-hero]');
    if (!header) return;
    const update = () => {
      const heroEnd = hero ? hero.offsetTop + hero.offsetHeight - window.innerHeight - 4 : 40;
      header.classList.toggle('is-solid', window.scrollY > Math.max(40, heroEnd));
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  function initResetDemo() {
    $$('[data-reset-demo]').forEach((b) => b.addEventListener('click', () => {
      if (!window.confirm('Reset the demo? This clears your pickup bag, saved receipts and restores tonight’s stock.')) return;
      UBR.resetDemo();
      UBR.toast('Demo data reset — stock restored.', { icon: 'i-sparkle' });
    }));
  }

  function boot() {
    const steps = [
      ['header', initHeader], ['hero', UBR.initHero], ['menu', UBR.initMenu], ['product modal', UBR.initProductModal],
      ['cart', UBR.initCart], ['checkout', UBR.initCheckout], ['receipts', UBR.initReceipts], ['impact', UBR.initImpact], ['reset', initResetDemo],
    ];
    steps.forEach(([name, fn]) => {
      try { fn && fn(); } catch (err) { console.error(`[UniBite] ${name} failed to start`, err); }
    });
    document.documentElement.classList.add('is-ready');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
