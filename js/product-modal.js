/* UniBite Rescue — product detail modal with quantity selector. */
(function () {
  'use strict';
  const UBR = window.UBR;
  const { $, fmtTHB, fmtKg, pct, escapeHTML, icon, cart, stock, CATEGORY_LABEL } = UBR;

  let dlg, body, current = null, qty = 1, opener = null;

  function render() {
    const p = current;
    const left = stock.available(p.id);
    const inBag = cart.qtyOf(p.id);
    const room = cart.room(p.id);
    qty = Math.max(room > 0 ? 1 : 0, Math.min(qty, room));
    const deadline = UBR.nextDeadline(p);
    body.innerHTML = `
      <button type="button" class="modal__close" data-close aria-label="Close details">${icon('i-close')}</button>
      <div class="pm__media">
        <img src="${p.imgLarge}" alt="${escapeHTML(p.name)} — ${escapeHTML(p.short)}" width="1120" height="840">
        <span class="badge badge--discount">−${pct(p.price, p.rescue)}%</span>
      </div>
      <div class="pm__body">
        <div>
          <p class="pm__cat">${escapeHTML(CATEGORY_LABEL[p.category])}</p>
          <h2 class="pm__title" id="pm-title">${escapeHTML(p.name)}</h2>
        </div>
        <p class="pm__desc">${escapeHTML(p.description)}</p>
        <div class="pm__tags">${p.tags.map((t) => `<span class="tag${/vegan|vegetarian|organic/i.test(t) ? ' tag--emerald' : ''}">${escapeHTML(t)}</span>`).join('')}</div>
        <dl class="pm__facts">
          <div class="fact fact--wide"><dt>${icon('i-pin')} Pickup stall &amp; building</dt><dd>${escapeHTML(p.stall)} — ${escapeHTML(p.location.name)} (${p.location.code})<small>${escapeHTML(p.location.building)}</small></dd></div>
          <div class="fact"><dt>${icon('i-clock')} Pickup by</dt><dd>${UBR.fmtClock(deadline)}<small class="timer-inline" data-countdown="${p.id}"><span>--:--</span> left</small></dd></div>
          <div class="fact"><dt>${icon('i-bag')} Stock</dt><dd>${left === 0 ? 'Sold out' : `${left} left`}<small>${inBag ? `${inBag} already in your bag` : 'Held when you pay'}</small></dd></div>
          <div class="fact fact--emerald fact--wide"><dt>${icon('i-leaf')} Est. food waste saved</dt><dd data-pm-kg>${fmtKg(p.wasteKg * Math.max(1, qty))}<small>${fmtKg(p.wasteKg)} per item kept out of the bin</small></dd></div>
        </dl>
        <div class="pm__buy">
          <div class="pm__price-row">
            <p class="pm__price"><b data-pm-total>${fmtTHB(p.rescue * Math.max(1, qty))}</b><s>${fmtTHB(p.price * Math.max(1, qty))}</s><small data-pm-save>You save ${fmtTHB((p.price - p.rescue) * Math.max(1, qty))}</small></p>
            <div class="qty" role="group" aria-label="Quantity">
              <button type="button" data-qty="-1" aria-label="Decrease quantity">${icon('i-minus')}</button>
              <output data-pm-qty aria-live="polite">${qty}</output>
              <button type="button" data-qty="1" aria-label="Increase quantity">${icon('i-plus')}</button>
            </div>
          </div>
          <button type="button" class="btn btn--paprika btn--lg btn--block" data-pm-add ${room === 0 ? 'disabled' : ''}>
            ${icon('i-bag')} <span>${left === 0 ? 'Sold out' : room === 0 ? 'Max quantity in bag' : 'Add to Pickup Bag'}</span>
          </button>
          <p class="pm__stock-note">${room > 0 ? `You can add up to ${room} more.` : left === 0 ? 'This rescue is gone for today — check back at the next drop.' : 'You have every remaining portion in your bag.'}</p>
        </div>
      </div>`;
    updateQty();
    UBR.tickCountdowns();
  }

  function updateQty() {
    const p = current;
    const room = cart.room(p.id);
    const q = Math.max(1, qty);
    $('[data-pm-qty]', body).textContent = qty;
    $('[data-pm-total]', body).textContent = fmtTHB(p.rescue * q);
    $('[data-pm-total]', body).nextElementSibling.textContent = fmtTHB(p.price * q);
    $('[data-pm-save]', body).textContent = `You save ${fmtTHB((p.price - p.rescue) * q)}`;
    $('[data-pm-kg]', body).firstChild.textContent = fmtKg(p.wasteKg * q);
    $('[data-qty="-1"]', body).disabled = qty <= 1;
    $('[data-qty="1"]', body).disabled = qty >= room;
    const addLabel = $('[data-pm-add] span', body);
    if (room > 0) addLabel.textContent = `Add ${qty} to Pickup Bag · ${fmtTHB(p.rescue * qty)}`;
  }

  function open(id, from) {
    current = UBR.productById(id);
    if (!current) return;
    opener = from || document.activeElement;
    qty = 1;
    render();
    UBR.openDialog(dlg);
    const btn = $('[data-pm-add]', body);
    (btn && !btn.disabled ? btn : $('.modal__close', body)).focus({ preventScroll: true });
  }

  function init() {
    dlg = $('[data-product-modal]');
    body = $('[data-product-body]');
    if (!dlg) return;
    UBR.wireDialog(dlg);
    dlg.addEventListener('close', () => { if (opener && document.contains(opener)) opener.focus({ preventScroll: true }); });
    body.addEventListener('click', (e) => {
      const q = e.target.closest('[data-qty]');
      if (q) { qty = Math.min(Math.max(1, qty + Number(q.dataset.qty)), cart.room(current.id)); updateQty(); return; }
      if (e.target.closest('[data-pm-add]')) {
        const p = current;
        const n = cart.add(p.id, qty);
        if (n > 0) {
          UBR.closeDialog(dlg);
          UBR.toast(`<b>${n} × ${escapeHTML(p.name)}</b> added — ${fmtKg(p.wasteKg * n)} of waste saved.`, { img: p.img, action: 'View bag', onAction: UBR.openCart });
        }
      }
    });
    UBR.bus.on('stock:change', () => { if (dlg.open && current) render(); });
  }

  UBR.initProductModal = init;
  UBR.openProduct = open;
})();
