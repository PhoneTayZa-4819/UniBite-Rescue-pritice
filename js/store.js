/* UniBite Rescue — state: pickup bag, live stock and receipts (persisted in localStorage). */
(function () {
  'use strict';
  const UBR = window.UBR;
  const { storage, bus, productById, PRODUCTS } = UBR;

  const KEYS = { cart: 'ubr.cart.v1', stock: 'ubr.stock.v1', receipts: 'ubr.receipts.v1' };
  const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

  /* ---------------- stock (resets every day) ---------------- */
  function loadSold() {
    const s = storage.get(KEYS.stock, null);
    if (!s || s.day !== todayKey()) return { day: todayKey(), sold: {} };
    return s;
  }
  let soldState = loadSold();
  const stock = {
    available(id) {
      if (soldState.day !== todayKey()) soldState = { day: todayKey(), sold: {} };
      const p = productById(id);
      return p ? Math.max(0, p.stock - (soldState.sold[id] || 0)) : 0;
    },
    consume(lines) {
      lines.forEach(({ id, qty }) => { soldState.sold[id] = (soldState.sold[id] || 0) + qty; });
      storage.set(KEYS.stock, soldState);
      bus.emit('stock:change');
    },
    reset() { soldState = { day: todayKey(), sold: {} }; storage.remove(KEYS.stock); bus.emit('stock:change'); },
  };

  /* ---------------- pickup bag ---------------- */
  let lines = sanitize(storage.get(KEYS.cart, []));
  function sanitize(arr) {
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((l) => l && productById(l.id))
      .map((l) => ({ id: l.id, qty: Math.min(Math.max(1, Math.floor(l.qty) || 1), stock.available(l.id)) }))
      .filter((l) => l.qty > 0);
  }
  const save = () => { storage.set(KEYS.cart, lines); bus.emit('cart:change', cart.totals()); };

  const cart = {
    lines: () => lines.slice(),
    qtyOf: (id) => (lines.find((l) => l.id === id) || { qty: 0 }).qty,
    // how many more of this item can still go in the bag
    room: (id) => Math.max(0, stock.available(id) - cart.qtyOf(id)),
    add(id, qty = 1) {
      const room = cart.room(id);
      const n = Math.min(qty, room);
      if (n <= 0) return 0;
      const line = lines.find((l) => l.id === id);
      if (line) line.qty += n; else lines.push({ id, qty: n });
      save();
      return n;
    },
    setQty(id, qty) {
      const line = lines.find((l) => l.id === id);
      if (!line) return;
      const q = Math.min(Math.max(0, Math.floor(qty)), stock.available(id));
      if (q <= 0) lines = lines.filter((l) => l.id !== id); else line.qty = q;
      save();
    },
    remove(id) { lines = lines.filter((l) => l.id !== id); save(); },
    clear() { lines = []; save(); },
    items() {
      return lines.map(({ id, qty }) => {
        const p = productById(id);
        return { product: p, qty, total: p.rescue * qty, original: p.price * qty, saved: (p.price - p.rescue) * qty, kg: p.wasteKg * qty };
      });
    },
    totals() {
      return cart.items().reduce((t, i) => {
        t.count += i.qty; t.subtotal += i.total; t.original += i.original; t.saved += i.saved; t.kg += i.kg;
        return t;
      }, { count: 0, subtotal: 0, original: 0, saved: 0, kg: 0 });
    },
    revalidate() { lines = sanitize(lines); save(); },
  };

  /* ---------------- receipts ---------------- */
  let receipts = storage.get(KEYS.receipts, []);
  if (!Array.isArray(receipts)) receipts = [];
  const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  function newOrderId() {
    const year = new Date().getFullYear();
    let id;
    do {
      let s = '';
      const buf = new Uint32Array(4);
      (window.crypto || {}).getRandomValues ? window.crypto.getRandomValues(buf) : buf.forEach((_, i) => { buf[i] = Math.random() * 1e9; });
      buf.forEach((n) => { s += ALPHABET[n % ALPHABET.length]; });
      id = `UBR-${year}-${s}`;
    } while (receipts.some((r) => r.id === id));
    return id;
  }

  const METHOD_LABEL = { promptpay: 'PromptPay QR', cash: 'Cash at Counter', credit: 'Credit Card', debit: 'Debit Card' };

  function placeOrder({ method, payer = {}, card = null }) {
    const items = cart.items();
    if (!items.length) throw new Error('Your pickup bag is empty.');
    // final stock check
    for (const i of items) {
      if (i.qty > stock.available(i.product.id)) throw new Error(`Only ${stock.available(i.product.id)} × ${i.product.name} left — please update your bag.`);
    }
    const totals = cart.totals();
    const now = Date.now();
    const points = [];
    items.forEach(({ product: p }) => {
      if (!points.some((x) => x.code === p.location.code)) points.push({ code: p.location.code, name: p.location.name, building: p.location.building });
    });
    const pickupBy = Math.min(...items.map((i) => UBR.nextDeadline(i.product, now)));
    const receipt = {
      id: newOrderId(),
      createdAt: now,
      items: items.map((i) => ({ id: i.product.id, name: i.product.name, qty: i.qty, unit: i.product.rescue, orig: i.product.price, kg: i.product.wasteKg, loc: i.product.location.code, stall: i.product.stall })),
      totals,
      method: { type: method, label: METHOD_LABEL[method], detail: card ? `${card.brand} •••• ${card.last4}` : (method === 'promptpay' ? 'Simulated QR payment' : 'Pay when you collect') },
      status: method === 'cash' ? 'pay-at-counter' : 'paid',
      payer: { name: payer.name || 'Student', studentId: payer.studentId || '' },
      pickup: { points, by: pickupBy },
      pickupCode: String(100000 + Math.floor(Math.random() * 900000)),
    };
    stock.consume(items.map((i) => ({ id: i.product.id, qty: i.qty })));
    receipts.unshift(receipt);
    storage.set(KEYS.receipts, receipts);
    cart.clear();
    bus.emit('receipts:change', receipts);
    return receipt;
  }

  const receiptsApi = {
    all: () => receipts.slice(),
    get: (id) => receipts.find((r) => r.id === id),
    remove(id) { receipts = receipts.filter((r) => r.id !== id); storage.set(KEYS.receipts, receipts); bus.emit('receipts:change', receipts); },
    clear() { receipts = []; storage.remove(KEYS.receipts); bus.emit('receipts:change', receipts); },
    impact() {
      return receipts.reduce((t, r) => {
        t.meals += r.totals.count; t.thb += r.totals.saved; t.kg += r.totals.kg; return t;
      }, { meals: 0, thb: 0, kg: 0 });
    },
  };

  function resetDemo() {
    lines = []; storage.remove(KEYS.cart);
    receiptsApi.clear();
    stock.reset();
    bus.emit('cart:change', cart.totals());
  }

  // keep multiple tabs in sync
  window.addEventListener('storage', (e) => {
    if (e.key === KEYS.cart) { lines = sanitize(storage.get(KEYS.cart, [])); bus.emit('cart:change', cart.totals()); }
    if (e.key === KEYS.receipts) { receipts = storage.get(KEYS.receipts, []) || []; bus.emit('receipts:change', receipts); }
    if (e.key === KEYS.stock) { soldState = loadSold(); bus.emit('stock:change'); }
  });

  Object.assign(UBR, { cart, stock, receipts: receiptsApi, placeOrder, resetDemo, METHOD_LABEL, ALL_PRODUCTS: PRODUCTS });
})();
