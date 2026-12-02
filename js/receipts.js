/* UniBite Rescue — digital pickup receipts + "My Receipts" drawer (localStorage). */
(function () {
  'use strict';
  const UBR = window.UBR;
  const { $, $$, fmtTHB, fmtKg, escapeHTML, icon, receipts, bus } = UBR;

  let modal, mBody, drawer, dBody, currentId = null;

  function receiptHTML(r, fresh) {
    const pending = r.status === 'pay-at-counter';
    const points = r.pickup.points.map((p) => `${escapeHTML(p.name)} (${p.code})`).join(' · ');
    return `
      <article class="receipt" aria-labelledby="rc-title">
        <header class="receipt__head">
          <span class="receipt__status${pending ? ' receipt__status--pending' : ''}">${icon(pending ? 'i-cash' : 'i-check')} ${pending ? 'Reserved · pay at counter' : 'Paid'}</span>
          <h2 class="receipt__title" id="rc-title">${fresh ? 'Rescue confirmed!' : 'Pickup receipt'}</h2>
          <p class="receipt__id">Order ${r.id}</p>
        </header>
        <div class="receipt__body">
          <dl class="receipt__code">
            <canvas data-rc-qr width="104" height="104" role="img" aria-label="Pickup QR code for order ${r.id}"></canvas>
            <div><dt>Pickup code</dt><dd>${r.pickupCode.slice(0, 3)} ${r.pickupCode.slice(3)}</dd><small>Show this at the stall for ${escapeHTML(r.payer.name)}</small></div>
          </dl>
          <ul class="receipt__items" aria-label="Items">
            ${r.items.map((i) => `<li><span>${i.qty} × ${escapeHTML(i.name)}<small>${escapeHTML(i.stall)} · ${i.loc}</small></span><span>${fmtTHB(i.unit * i.qty)}</span></li>`).join('')}
          </ul>
          <div class="summary">
            <div class="summary__row summary__row--muted"><span>Original price</span><span>${fmtTHB(r.totals.original)}</span></div>
            <div class="summary__row summary__row--save"><span>Total THB saved</span><span>−${fmtTHB(r.totals.saved)}</span></div>
            <div class="summary__row summary__row--total"><span>${pending ? 'Due at counter' : 'Total paid'}</span><span>${fmtTHB(r.totals.subtotal)}</span></div>
          </div>
          <dl class="receipt__meta">
            <div><dt>Payment method</dt><dd>${escapeHTML(r.method.label)}<br><small>${escapeHTML(r.method.detail)}</small></dd></div>
            <div><dt>Pick up before</dt><dd>${UBR.fmtClock(r.pickup.by)}<br><small>${new Date(r.pickup.by).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' })}</small></dd></div>
            <div class="wide"><dt>Pickup building${r.pickup.points.length > 1 ? 's' : ''}</dt><dd>${points}</dd></div>
            <div class="wide"><dt>Timestamp</dt><dd>${UBR.fmtDateTime(r.createdAt)}</dd></div>
          </dl>
          <p class="receipt__impact">${icon('i-leaf')}<span>${fmtKg(r.totals.kg)} of food waste saved with this order</span></p>
        </div>
      </article>
      <div class="receipt-actions">
        <button type="button" class="btn btn--ghost-light" data-print>${icon('i-print')} Print / Save PDF</button>
        <button type="button" class="btn btn--ghost-light" data-all-receipts>${icon('i-receipt')} My Receipts</button>
        <button type="button" class="btn btn--gold" data-close>Done</button>
      </div>`;
  }

  function openReceipt(id, { fresh = false } = {}) {
    const r = receipts.get(id);
    if (!r) return;
    currentId = id;
    mBody.innerHTML = receiptHTML(r, fresh);
    UBR.drawPseudoQR($('[data-rc-qr]', mBody), `${r.id}:${r.pickupCode}`, { modules: 25, scale: 4 });
    UBR.openDialog(modal);
    $('[data-close]', mBody).focus({ preventScroll: true });
    if (fresh) UBR.toast(`Order <b>${r.id}</b> saved to My Receipts.`, { icon: 'i-receipt' });
  }

  function renderList() {
    const all = receipts.all();
    if (!all.length) {
      dBody.innerHTML = `
        <div class="bag-empty">
          <span class="bag-empty__icon">${icon('i-receipt')}</span>
          <h3>No receipts yet</h3>
          <p>Complete a checkout and your digital pickup receipt will be saved here on this device.</p>
          <button type="button" class="btn btn--paprika" data-browse>Find a rescue</button>
        </div>`;
      return;
    }
    const impact = receipts.impact();
    dBody.innerHTML = `
      <div class="receipts-tools"><span>${all.length} order${all.length > 1 ? 's' : ''} · ${fmtTHB(impact.thb)} saved · ${fmtKg(impact.kg)} rescued</span>
        <button type="button" class="link-btn" data-clear-receipts>Clear all</button></div>
      <ul class="receipt-list">${all.map((r) => `
        <li><button type="button" class="receipt-row" data-receipt="${r.id}" aria-label="Open receipt ${r.id}">
          <span class="receipt-row__id">${r.id}</span>
          <span class="receipt-row__total">${fmtTHB(r.totals.subtotal)}</span>
          <span class="receipt-row__meta">
            <span>${icon('i-clock')} ${UBR.fmtDateTime(r.createdAt)}</span>
            <span>${icon(r.method.type === 'cash' ? 'i-cash' : r.method.type === 'promptpay' ? 'i-qr' : 'i-card')} ${escapeHTML(r.method.label)}${r.status === 'pay-at-counter' ? ' (unpaid)' : ''}</span>
            <span>${icon('i-pin')} ${r.pickup.points.map((p) => p.code).join(', ')}</span>
            <span>${icon('i-leaf')} ${fmtKg(r.totals.kg)}</span>
          </span>
        </button></li>`).join('')}</ul>`;
  }

  function openDrawer() { renderList(); UBR.openDialog(drawer); }

  function updateBadge() {
    const n = receipts.all().length;
    $$('[data-receipt-count]').forEach((el) => { el.textContent = n; el.hidden = n === 0; });
  }

  function init() {
    modal = $('[data-receipt-modal]'); mBody = $('[data-receipt-body]');
    drawer = $('[data-receipts-drawer]'); dBody = $('[data-receipts-body]');
    if (!modal || !drawer) return;
    UBR.wireDialog(modal);
    UBR.wireDialog(drawer);
    $$('[data-open-receipts]').forEach((b) => b.addEventListener('click', openDrawer));

    mBody.addEventListener('click', (e) => {
      if (e.target.closest('[data-print]')) { window.print(); return; }
      if (e.target.closest('[data-all-receipts]')) { UBR.closeDialog(modal).then(openDrawer); }
    });
    dBody.addEventListener('click', (e) => {
      const row = e.target.closest('[data-receipt]');
      if (row) { openReceipt(row.dataset.receipt); return; }
      if (e.target.closest('[data-clear-receipts]')) {
        if (window.confirm('Delete all saved receipts from this device?')) { receipts.clear(); UBR.toast('Receipts cleared.', { icon: 'i-trash' }); }
        return;
      }
      if (e.target.closest('[data-browse]')) {
        UBR.closeDialog(drawer).then(() => document.getElementById('menu').scrollIntoView({ behavior: UBR.reduceMotion() ? 'auto' : 'smooth' }));
      }
    });
    bus.on('receipts:change', () => { updateBadge(); if (drawer.open) renderList(); });
    updateBadge();
  }

  UBR.initReceipts = init;
  UBR.openReceipt = openReceipt;
  UBR.openReceipts = openDrawer;
})();
