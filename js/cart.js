/* UniBite Rescue — slide-out Pickup Bag drawer. */
(function () {
  'use strict';
  const UBR = window.UBR;
  const { $, $$, fmtTHB, fmtKg, escapeHTML, icon, cart, stock, bus } = UBR;

  let dlg, body, foot;

  function render() {
    const items = cart.items();
    const t = cart.totals();
    if (!items.length) {
      body.innerHTML = `
        <div class="bag-empty">
          <span class="bag-empty__icon">${icon('i-bag')}</span>
          <h3>Your bag is empty</h3>
          <p>Rescue something delicious before the stalls close tonight.</p>
          <button type="button" class="btn btn--paprika" data-browse>Browse the rescue menu</button>
        </div>`;
      foot.innerHTML = '';
      return;
    }
    body.innerHTML = `<ul class="line-items" aria-label="Items in your pickup bag">${items.map(({ product: p, qty, total, original }) => `
      <li class="line-item" data-line="${p.id}">
        <button type="button" class="line-item__img" data-open-product="${p.id}" aria-label="View ${escapeHTML(p.name)}"><img src="${p.img}" alt="" width="78" height="78" loading="lazy"></button>
        <div>
          <div class="line-item__top">
            <div>
              <h3>${escapeHTML(p.name)}</h3>
              <p class="line-item__meta">${icon('i-pin')} ${escapeHTML(p.location.code)} · ${escapeHTML(p.stall)} · ${fmtTHB(p.rescue)} each</p>
            </div>
            <button type="button" class="remove-btn" data-remove="${p.id}" aria-label="Remove ${escapeHTML(p.name)} from bag">${icon('i-trash')}</button>
          </div>
          <div class="line-item__bottom">
            <div class="qty qty--sm" role="group" aria-label="Quantity of ${escapeHTML(p.name)}">
              <button type="button" data-step="-1" data-id="${p.id}" aria-label="Decrease quantity">${icon('i-minus')}</button>
              <output aria-live="polite">${qty}</output>
              <button type="button" data-step="1" data-id="${p.id}" aria-label="Increase quantity" ${qty >= stock.available(p.id) ? 'disabled' : ''}>${icon('i-plus')}</button>
            </div>
            <p class="line-item__price">${fmtTHB(total)}<s>${fmtTHB(original)}</s></p>
          </div>
        </div>
      </li>`).join('')}</ul>`;

    const points = [];
    items.forEach(({ product: p }) => { if (!points.some((x) => x.code === p.location.code)) points.push(p.location); });
    foot.innerHTML = `
      <div class="summary">
        <div class="summary__row summary__row--muted"><span>Original price</span><span>${fmtTHB(t.original)}</span></div>
        <div class="summary__row summary__row--save"><span>Total THB saved</span><span>−${fmtTHB(t.saved)}</span></div>
        <div class="summary__row summary__row--muted"><span>Food waste prevented</span><span>${fmtKg(t.kg)}</span></div>
        <div class="summary__row summary__row--total"><span>Subtotal (${t.count} item${t.count > 1 ? 's' : ''})</span><span>${fmtTHB(t.subtotal)}</span></div>
      </div>
      <div class="pickup-points"><strong>Pickup point${points.length > 1 ? 's' : ''}</strong><ul>${points.map((l) => `<li>${icon('i-pin')} ${escapeHTML(l.name)} — ${l.code}</li>`).join('')}</ul></div>
      <button type="button" class="btn btn--gold btn--lg btn--block" data-checkout-open>Checkout · ${fmtTHB(t.subtotal)} ${icon('i-arrow-right')}</button>`;
  }

  function updateBadge(totals) {
    const t = totals || cart.totals();
    $$('[data-cart-count]').forEach((el) => { el.textContent = t.count; el.hidden = t.count === 0; });
    const btn = $('[data-open-cart]');
    if (btn) btn.setAttribute('aria-label', `Open pickup bag, ${t.count} item${t.count === 1 ? '' : 's'}`);
  }

  function open() { render(); UBR.openDialog(dlg); }

  function init() {
    dlg = $('[data-cart-drawer]'); body = $('[data-cart-body]'); foot = $('[data-cart-foot]');
    if (!dlg) return;
    UBR.wireDialog(dlg);
    $$('[data-open-cart]').forEach((b) => b.addEventListener('click', open));

    dlg.addEventListener('click', (e) => {
      const step = e.target.closest('[data-step]');
      if (step) {
        const id = step.dataset.id;
        cart.setQty(id, cart.qtyOf(id) + Number(step.dataset.step));
        const again = $(`[data-step="${step.dataset.step}"][data-id="${id}"]`, dlg);
        (again && !again.disabled ? again : $('[data-checkout-open], [data-browse]', dlg))?.focus();
        return;
      }
      const rm = e.target.closest('[data-remove]');
      if (rm) {
        const p = UBR.productById(rm.dataset.remove);
        const q = cart.qtyOf(p.id);
        cart.remove(p.id);
        UBR.toast(`Removed ${escapeHTML(p.name)}.`, { icon: 'i-trash', action: 'Undo', onAction: () => cart.add(p.id, q) });
        ($('[data-remove]', dlg) || $('[data-browse]', dlg))?.focus();
        return;
      }
      if (e.target.closest('[data-browse]')) {
        UBR.closeDialog(dlg).then(() => document.getElementById('menu').scrollIntoView({ behavior: UBR.reduceMotion() ? 'auto' : 'smooth' }));
        return;
      }
      const prod = e.target.closest('[data-open-product]');
      if (prod) { UBR.openProduct(prod.dataset.openProduct, prod); return; }
      if (e.target.closest('[data-checkout-open]')) {
        UBR.closeDialog(dlg).then(() => UBR.openCheckout());
      }
    });

    let last = cart.totals().count;
    bus.on('cart:change', (t) => {
      updateBadge(t);
      if (dlg.open) render();
      if (t.count > last) {
        const btn = $('[data-open-cart]');
        btn.classList.remove('is-bumped'); void btn.offsetWidth; btn.classList.add('is-bumped');
      }
      last = t.count;
    });
    bus.on('stock:change', () => { cart.revalidate(); });
    updateBadge();
  }

  UBR.initCart = init;
  UBR.openCart = open;
})();
