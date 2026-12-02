/* UniBite Rescue — multi-method checkout (all payments are simulated, nothing leaves the browser). */
(function () {
  'use strict';
  const UBR = window.UBR;
  const { $, $$, fmtTHB, fmtKg, escapeHTML, icon, cart } = UBR;

  const METHODS = [
    { id: 'promptpay', label: 'PromptPay QR', hint: 'Scan & confirm', icon: 'i-qr' },
    { id: 'cash', label: 'Cash at Counter', hint: 'Pay on pickup', icon: 'i-cash' },
    { id: 'credit', label: 'Credit Card', hint: 'Instant', icon: 'i-card' },
    { id: 'debit', label: 'Debit Card', hint: 'Instant', icon: 'i-debit' },
  ];
  // Public test-card numbers (Luhn-valid, never chargeable).
  const DEMO = {
    payer: { name: 'Demo Student', studentId: '6601234567' },
    credit: { number: '4242 4242 4242 4242', name: 'DEMO STUDENT', exp: '12/29', cvv: '123' },
    debit: { number: '5200 8282 8282 8210', name: 'DEMO STUDENT', exp: '11/28', cvv: '321' },
  };

  let dlg, form, method = 'promptpay', qrRef = '', qrTimer = null, qrExpires = 0, payer = { name: '', studentId: '' };
  const cardState = { credit: {}, debit: {} };

  /* ---------- validation helpers ---------- */
  const digits = (s) => String(s || '').replace(/\D/g, '');
  function luhn(num) {
    const d = digits(num);
    if (d.length < 13 || d.length > 19) return false;
    let sum = 0, alt = false;
    for (let i = d.length - 1; i >= 0; i--) {
      let n = +d[i];
      if (alt) { n *= 2; if (n > 9) n -= 9; }
      sum += n; alt = !alt;
    }
    return sum % 10 === 0;
  }
  function brandOf(num) {
    const d = digits(num);
    if (/^4/.test(d)) return 'Visa';
    if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(d)) return 'Mastercard';
    if (/^3[47]/.test(d)) return 'Amex';
    if (/^35/.test(d)) return 'JCB';
    if (/^62/.test(d)) return 'UnionPay';
    return 'Card';
  }
  function expValid(v) {
    const m = /^(\d{2})\s*\/\s*(\d{2})$/.exec(v || '');
    if (!m) return false;
    const mm = +m[1], yy = 2000 + +m[2];
    if (mm < 1 || mm > 12) return false;
    const end = new Date(yy, mm, 1).getTime(); // first day after expiry month
    return end > Date.now();
  }
  const fmtCardNum = (v) => digits(v).slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 ');
  const fmtExp = (v) => { const d = digits(v).slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; };

  /* ---------- rendering ---------- */
  function render() {
    const t = cart.totals();
    const items = cart.items();
    form.innerHTML = `
      <button type="button" class="modal__close" data-close aria-label="Close checkout">${icon('i-close')}</button>
      <h2 class="checkout__title" id="co-title">Checkout</h2>
      <p class="checkout__sub">Reserve now — your rescue is held for you until pickup.</p>
      <div class="checkout__grid">
        <div>
          <fieldset>
            <legend>Pickup details</legend>
            <button type="button" class="demo-fill fieldset-action" data-demo-fill="payer">${icon('i-bolt')} Demo Auto-Fill</button>
            <div class="field-row field-row--3">
              <div class="field">
                <label for="co-name">Name for pickup</label>
                <input id="co-name" name="name" autocomplete="name" required minlength="2" value="${escapeHTML(payer.name)}" aria-describedby="co-name-err">
                <p class="field__error" id="co-name-err" aria-live="polite"></p>
              </div>
              <div class="field">
                <label for="co-sid">Student ID <span style="font-weight:500">(optional)</span></label>
                <input id="co-sid" name="studentId" inputmode="numeric" autocomplete="off" value="${escapeHTML(payer.studentId)}" aria-describedby="co-sid-err">
                <p class="field__error" id="co-sid-err" aria-live="polite"></p>
              </div>
            </div>
          </fieldset>
          <fieldset>
            <legend>Payment method</legend>
            <div class="pay-methods">
              ${METHODS.map((m) => `
                <div class="pay-method">
                  <input type="radio" name="method" id="pm-${m.id}" value="${m.id}" ${m.id === method ? 'checked' : ''}>
                  <label for="pm-${m.id}">${icon(m.icon)}<span>${m.label}<small>${m.hint}</small></span></label>
                </div>`).join('')}
            </div>
            <div data-pay-panel></div>
          </fieldset>
          <p class="field__error" data-form-error role="alert"></p>
          <button type="submit" class="btn btn--paprika btn--lg btn--block" data-submit></button>
          <p class="notice">${icon('i-sparkle')}<span><b>Demo checkout.</b> No real payment is processed and nothing is sent anywhere — please don’t enter real card details. Use “Demo Auto-Fill” for test data.</span></p>
        </div>
        <aside class="co-summary" aria-label="Order summary">
          <h3>Your rescue (${t.count} item${t.count > 1 ? 's' : ''})</h3>
          <ul>${items.map((i) => `<li><span>${i.qty} × ${escapeHTML(i.product.name)}</span><span>${fmtTHB(i.total)}</span></li>`).join('')}</ul>
          <div class="summary">
            <div class="summary__row summary__row--muted"><span>Original</span><span>${fmtTHB(t.original)}</span></div>
            <div class="summary__row summary__row--save"><span>You save</span><span>−${fmtTHB(t.saved)}</span></div>
            <div class="summary__row summary__row--muted"><span>Waste prevented</span><span>${fmtKg(t.kg)}</span></div>
            <div class="summary__row summary__row--total"><span>Total</span><span>${fmtTHB(t.subtotal)}</span></div>
          </div>
        </aside>
      </div>`;
    renderPanel();
  }

  function renderPanel() {
    const panel = $('[data-pay-panel]', form);
    const t = cart.totals();
    clearInterval(qrTimer);
    if (method === 'promptpay') {
      if (!qrRef || Date.now() > qrExpires) newQr();
      panel.innerHTML = `
        <div class="pay-panel">
          <div class="qr-box">
            <canvas data-qr width="174" height="174" role="img" aria-label="Simulated PromptPay QR code for ${fmtTHB(t.subtotal)}"></canvas>
            <div>
              <span class="qr-brand">${icon('i-qr')} PromptPay · simulated</span>
              <p class="qr-box__amount">${fmtTHB(t.subtotal)}</p>
              <div class="qr-box__meta">
                <span>Ref <b data-qr-ref>${qrRef}</b></span>
                <span>1. Open any banking app &nbsp;2. Scan &nbsp;3. Tap confirm below</span>
                <span class="qr-box__timer">QR expires in <span data-qr-time>05:00</span></span>
              </div>
            </div>
          </div>
        </div>`;
      UBR.drawPseudoQR($('[data-qr]', panel), qrRef + t.subtotal, { modules: 29, scale: 6, center: '#0f8a5f' });
      tickQr();
      qrTimer = setInterval(tickQr, 1000);
    } else if (method === 'cash') {
      const points = [];
      cart.items().forEach(({ product: p }) => { if (!points.some((x) => x.code === p.location.code)) points.push(p.location); });
      const by = Math.min(...cart.items().map((i) => UBR.nextDeadline(i.product)));
      panel.innerHTML = `
        <div class="pay-panel">
          <div class="pay-panel__head"><p>${icon('i-cash')} Pay ${fmtTHB(t.subtotal)} in cash when you collect</p></div>
          <p>Show your pickup code at ${points.map((l) => `<b>${escapeHTML(l.name)} (${l.code})</b>`).join(' and ')} before <b>${UBR.fmtClock(by)}</b>. Exact change helps the stall close up faster.</p>
        </div>`;
    } else {
      const c = cardState[method];
      const debit = method === 'debit';
      panel.innerHTML = `
        <div class="pay-panel">
          <div class="pay-panel__head"><p>${debit ? 'Debit' : 'Credit'} card details</p>
            <button type="button" class="demo-fill" data-demo-fill="${method}">${icon('i-bolt')} Demo Auto-Fill</button></div>
          <div class="card-preview${debit ? ' card-preview--debit' : ''}" aria-hidden="true">
            <div class="card-preview__top"><span class="card-preview__chip"></span><span data-cp-brand>${brandOf(c.number || '')}</span></div>
            <div class="card-preview__num" data-cp-num>${c.number || '•••• •••• •••• ••••'}</div>
            <div class="card-preview__bottom"><span data-cp-name>${escapeHTML(c.name || 'NAME ON CARD')}</span><span data-cp-exp>${c.exp || 'MM/YY'}</span></div>
          </div>
          <div class="field">
            <label for="cc-num">Card number</label>
            <input id="cc-num" name="number" inputmode="numeric" autocomplete="off" placeholder="1234 5678 9012 3456" maxlength="23" value="${c.number || ''}" aria-describedby="cc-num-err">
            <p class="field__error" id="cc-num-err" aria-live="polite"></p>
          </div>
          <div class="field">
            <label for="cc-name">Name on card</label>
            <input id="cc-name" name="cardName" autocomplete="off" placeholder="As printed on the card" value="${escapeHTML(c.name || '')}" aria-describedby="cc-name-err">
            <p class="field__error" id="cc-name-err" aria-live="polite"></p>
          </div>
          <div class="field-row">
            <div class="field">
              <label for="cc-exp">Expiry (MM/YY)</label>
              <input id="cc-exp" name="exp" inputmode="numeric" autocomplete="off" placeholder="MM/YY" maxlength="5" value="${c.exp || ''}" aria-describedby="cc-exp-err">
              <p class="field__error" id="cc-exp-err" aria-live="polite"></p>
            </div>
            <div class="field">
              <label for="cc-cvv">CVV</label>
              <input id="cc-cvv" name="cvv" inputmode="numeric" autocomplete="off" placeholder="123" maxlength="4" value="${c.cvv || ''}" aria-describedby="cc-cvv-err">
              <p class="field__error" id="cc-cvv-err" aria-live="polite"></p>
            </div>
          </div>
        </div>`;
    }
    updateSubmit();
  }

  function updateSubmit() {
    const t = cart.totals();
    const btn = $('[data-submit]', form);
    const label = {
      promptpay: `${icon('i-check')} I’ve paid — confirm ${fmtTHB(t.subtotal)}`,
      cash: `${icon('i-cash')} Reserve · pay ${fmtTHB(t.subtotal)} at counter`,
      credit: `${icon('i-card')} Pay ${fmtTHB(t.subtotal)}`,
      debit: `${icon('i-debit')} Pay ${fmtTHB(t.subtotal)}`,
    }[method];
    btn.innerHTML = label;
  }

  function newQr() {
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    qrRef = 'PP-' + Array.from({ length: 8 }, () => A[Math.floor(Math.random() * A.length)]).join('');
    qrExpires = Date.now() + 5 * 60000;
  }
  function tickQr() {
    const el = $('[data-qr-time]', form);
    if (!el) return clearInterval(qrTimer);
    const left = qrExpires - Date.now();
    if (left <= 0) { newQr(); renderPanel(); UBR.toast('PromptPay QR refreshed.', { icon: 'i-qr' }); return; }
    el.textContent = UBR.fmtRemaining(left);
  }

  /* ---------- card preview + formatting ---------- */
  function syncCard() {
    if (method !== 'credit' && method !== 'debit') return;
    const c = cardState[method];
    const num = $('#cc-num', form), name = $('#cc-name', form), exp = $('#cc-exp', form), cvv = $('#cc-cvv', form);
    c.number = num.value; c.name = name.value; c.exp = exp.value; c.cvv = cvv.value;
    $('[data-cp-num]', form).textContent = c.number || '•••• •••• •••• ••••';
    $('[data-cp-name]', form).textContent = (c.name || 'NAME ON CARD').toUpperCase();
    $('[data-cp-exp]', form).textContent = c.exp || 'MM/YY';
    $('[data-cp-brand]', form).textContent = brandOf(c.number);
  }

  function setError(input, msg) {
    const err = input && $('#' + input.getAttribute('aria-describedby'), form);
    if (!input) return;
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (err) err.textContent = msg || '';
  }

  function validate() {
    let first = null;
    const fail = (el, msg) => { setError(el, msg); if (msg && !first) first = el; };
    const name = $('#co-name', form), sid = $('#co-sid', form);
    fail(name, name.value.trim().length < 2 ? 'Please enter the name we should call at pickup.' : '');
    fail(sid, sid.value && !/^[A-Za-z0-9]{5,12}$/.test(sid.value.trim()) ? 'Student ID should be 5–12 letters or digits.' : '');
    if (method === 'credit' || method === 'debit') {
      const num = $('#cc-num', form), cn = $('#cc-name', form), exp = $('#cc-exp', form), cvv = $('#cc-cvv', form);
      const amex = brandOf(num.value) === 'Amex';
      fail(num, !digits(num.value) ? 'Enter a card number.' : !luhn(num.value) ? 'That card number doesn’t look right (check digits).' : '');
      fail(cn, cn.value.trim().length < 2 ? 'Enter the name on the card.' : '');
      fail(exp, !/^\d{2}\/\d{2}$/.test(exp.value) ? 'Use MM/YY.' : !expValid(exp.value) ? 'This card has expired.' : '');
      fail(cvv, !new RegExp(`^\\d{${amex ? 4 : 3}}$`).test(cvv.value) ? `Enter the ${amex ? 4 : 3}-digit security code.` : '');
    }
    return first;
  }

  /* ---------- submit ---------- */
  async function submit(e) {
    e.preventDefault();
    const errEl = $('[data-form-error]', form);
    errEl.textContent = '';
    if (!cart.totals().count) { errEl.textContent = 'Your pickup bag is empty.'; return; }
    const bad = validate();
    if (bad) { bad.focus(); return; }
    payer = { name: $('#co-name', form).value.trim(), studentId: $('#co-sid', form).value.trim() };
    let card = null;
    if (method === 'credit' || method === 'debit') {
      const c = cardState[method];
      card = { brand: brandOf(c.number), last4: digits(c.number).slice(-4) };
    }
    const message = {
      promptpay: 'Verifying your PromptPay payment…',
      cash: 'Reserving your rescue…',
      credit: 'Authorising your credit card…',
      debit: 'Authorising your debit card…',
    }[method];
    clearInterval(qrTimer);
    dlg.dataset.locked = '1';
    form.innerHTML = `<div class="co-processing" role="status" aria-live="assertive"><span class="spinner-lg" aria-hidden="true"></span><p class="checkout__title" style="padding:0">${message}</p><p class="checkout__sub">Simulated — this takes a second.</p></div>`;
    await new Promise((r) => setTimeout(r, UBR.reduceMotion() ? 400 : 1500));
    delete dlg.dataset.locked;
    try {
      const receipt = UBR.placeOrder({ method, payer, card });
      cardState.credit = {}; cardState.debit = {};
      qrRef = '';
      await UBR.closeDialog(dlg);
      UBR.openReceipt(receipt.id, { fresh: true });
    } catch (err) {
      render();
      $('[data-form-error]', form).textContent = err.message;
    }
  }

  function demoFill(kind) {
    if (kind === 'payer' || !$('#co-name', form).value) {
      $('#co-name', form).value = DEMO.payer.name;
      $('#co-sid', form).value = DEMO.payer.studentId;
      setError($('#co-name', form), ''); setError($('#co-sid', form), '');
    }
    if (kind === 'credit' || kind === 'debit') {
      const d = DEMO[kind];
      $('#cc-num', form).value = d.number; $('#cc-name', form).value = d.name;
      $('#cc-exp', form).value = d.exp; $('#cc-cvv', form).value = d.cvv;
      $$('#cc-num, #cc-name, #cc-exp, #cc-cvv', form).forEach((el) => setError(el, ''));
      syncCard();
    }
    UBR.toast('Demo details filled in.', { icon: 'i-bolt', timeout: 1800 });
  }

  function open() {
    if (!cart.totals().count) { UBR.toast('Your pickup bag is empty.', { icon: 'i-bag' }); return; }
    render();
    UBR.openDialog(dlg);
    $('#co-name', form).focus({ preventScroll: true });
  }

  function init() {
    dlg = $('[data-checkout]');
    form = $('[data-checkout-form]');
    if (!dlg) return;
    UBR.wireDialog(dlg);
    dlg.addEventListener('close', () => clearInterval(qrTimer));
    form.addEventListener('submit', submit);
    form.addEventListener('change', (e) => {
      if (e.target.name === 'method') { method = e.target.value; renderPanel(); }
    });
    form.addEventListener('input', (e) => {
      const el = e.target;
      if (el.id === 'cc-num') el.value = fmtCardNum(el.value);
      if (el.id === 'cc-exp') el.value = fmtExp(el.value);
      if (el.id === 'cc-cvv') el.value = digits(el.value).slice(0, 4);
      if (el.getAttribute('aria-invalid') === 'true') setError(el, '');
      if (el.id === 'co-name') payer.name = el.value;
      if (el.id === 'co-sid') payer.studentId = el.value;
      syncCard();
    });
    form.addEventListener('click', (e) => {
      const fill = e.target.closest('[data-demo-fill]');
      if (fill) demoFill(fill.dataset.demoFill);
    });
    UBR.bus.on('cart:change', () => { if (dlg.open && !dlg.dataset.locked) { if (!cart.totals().count) UBR.closeDialog(dlg); } });
  }

  UBR.initCheckout = init;
  UBR.openCheckout = open;
  UBR._luhn = luhn;
})();
