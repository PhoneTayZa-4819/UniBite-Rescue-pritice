/* UniBite Rescue — rescue menu: category filters, live search, sorting, countdowns, stock badges. */
(function () {
  'use strict';
  const UBR = window.UBR;
  const { $, $$, fmtTHB, fmtKg, pct, escapeHTML, icon, bus, cart, stock, PRODUCTS, CATEGORIES, CATEGORY_LABEL } = UBR;

  const state = { category: 'all', query: '', sort: 'ending' };
  let grid, empty, note, filtersEl, searchEl, clearEl, sortEl;

  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  function haystack(p) {
    return norm([p.name, p.short, p.description, p.stall, p.location.code, p.location.name, p.location.building, CATEGORY_LABEL[p.category], ...p.tags].join(' '));
  }
  PRODUCTS.forEach((p) => { p._hay = haystack(p); });

  function matches(p) {
    if (state.category !== 'all' && p.category !== state.category) return false;
    if (!state.query) return true;
    return norm(state.query).split(/\s+/).filter(Boolean).every((w) => p._hay.includes(w));
  }
  function sorted(list) {
    const now = Date.now();
    const by = {
      ending: (a, b) => UBR.nextDeadline(a, now) - UBR.nextDeadline(b, now),
      discount: (a, b) => pct(b.price, b.rescue) - pct(a.price, a.rescue),
      price: (a, b) => a.rescue - b.rescue,
      waste: (a, b) => b.wasteKg - a.wasteKg,
    }[state.sort];
    // sold-out items sink to the bottom
    return list.slice().sort((a, b) => (stock.available(a.id) === 0) - (stock.available(b.id) === 0) || by(a, b));
  }

  /* ---------- filters ---------- */
  function renderFilters() {
    filtersEl.innerHTML = CATEGORIES.map((c) => {
      const count = c.id === 'all' ? PRODUCTS.length : PRODUCTS.filter((p) => p.category === c.id).length;
      return `<button type="button" class="chip" data-cat="${c.id}" aria-pressed="${state.category === c.id}">${escapeHTML(c.label)} <span class="chip__count">${count}</span></button>`;
    }).join('');
  }

  /* ---------- cards ---------- */
  function stockBadge(p) {
    const left = stock.available(p.id);
    if (left === 0) return '<span class="badge badge--stock is-out">Sold out</span>';
    if (left <= 3) return `<span class="badge badge--stock is-low">Only ${left} left</span>`;
    return `<span class="badge badge--stock">${left} left</span>`;
  }
  function addLabel(p) {
    if (stock.available(p.id) === 0) return 'Sold out';
    if (cart.room(p.id) === 0) return 'All in bag';
    return cart.qtyOf(p.id) > 0 ? `Add · ${cart.qtyOf(p.id)} in bag` : 'Add';
  }
  function cardHTML(p, i) {
    const left = stock.available(p.id);
    const diet = p.tags.find((t) => /vegan|vegetarian/i.test(t));
    return `
      <li class="card${left === 0 ? ' is-soldout' : ''}" data-id="${p.id}" style="animation-delay:${Math.min(i, 8) * 40}ms">
        <button type="button" class="card__media" data-open-product="${p.id}" aria-label="View details: ${escapeHTML(p.name)}">
          <img src="${p.img}" alt="${escapeHTML(p.name)} — ${escapeHTML(p.short)}" width="640" height="480" loading="lazy" decoding="async">
          <span class="badge badge--discount">−${pct(p.price, p.rescue)}%</span>
          <span data-stock-badge>${stockBadge(p)}</span>
          ${diet ? `<span class="badge badge--diet">${icon('i-leaf')} ${escapeHTML(diet)}</span>` : ''}
        </button>
        <div class="card__body">
          <p class="card__cat">${escapeHTML(CATEGORY_LABEL[p.category])}</p>
          <h3 class="card__title"><button type="button" data-open-product="${p.id}">${escapeHTML(p.name)}</button></h3>
          <p class="card__loc">${icon('i-pin')} ${escapeHTML(p.location.name)} · <b>${p.location.code}</b></p>
          <div class="card__row">
            <p class="price"><b>${fmtTHB(p.rescue)}</b><s aria-label="Original price ${fmtTHB(p.price)}">${fmtTHB(p.price)}</s></p>
            <p class="timer" data-countdown="${p.id}" title="Pickup window closes">${icon('i-clock')}<span>--:--</span></p>
          </div>
          <div class="card__foot">
            <p class="card__waste">${icon('i-leaf')} ${fmtKg(p.wasteKg)} saved</p>
            <button type="button" class="btn btn--ink btn--sm add-btn" data-quick-add="${p.id}" ${cart.room(p.id) === 0 ? 'disabled' : ''} aria-label="Add ${escapeHTML(p.name)} to pickup bag">${icon('i-plus')}<span>${addLabel(p)}</span></button>
          </div>
        </div>
      </li>`;
  }

  function render() {
    const list = sorted(PRODUCTS.filter(matches));
    grid.innerHTML = list.map(cardHTML).join('');
    empty.hidden = list.length > 0;
    const cat = CATEGORIES.find((c) => c.id === state.category);
    note.textContent = list.length
      ? `Showing ${list.length} of ${PRODUCTS.length} rescues${state.category !== 'all' ? ` in ${cat.label}` : ''}${state.query ? ` matching “${state.query}”` : ''}.`
      : 'No rescues match your search.';
    tickCountdowns();
    renderStats();
  }

  // update stock badges + add buttons in place (keeps scroll/focus stable)
  function refreshCards() {
    $$('.card', grid).forEach((card) => {
      const p = UBR.productById(card.dataset.id);
      const left = stock.available(p.id);
      card.classList.toggle('is-soldout', left === 0);
      $('[data-stock-badge]', card).innerHTML = stockBadge(p);
      const btn = $('[data-quick-add]', card);
      btn.disabled = cart.room(p.id) === 0;
      $('span', btn).textContent = addLabel(p);
    });
    renderStats();
  }

  function renderStats() {
    const live = PRODUCTS.filter((p) => stock.available(p.id) > 0);
    const avg = live.length ? Math.round(live.reduce((s, p) => s + pct(p.price, p.rescue), 0) / live.length) : 0;
    const kg = live.reduce((s, p) => s + p.wasteKg * stock.available(p.id), 0);
    const set = (k, v) => { const el = $(`[data-stat="${k}"]`); if (el) el.textContent = v; };
    set('live', live.length);
    set('discount', avg + '%');
    set('kg', fmtKg(kg));
  }

  /* ---------- countdowns (one timer for every [data-countdown]) ---------- */
  function tickCountdowns() {
    const now = Date.now();
    $$('[data-countdown]').forEach((el) => {
      const p = UBR.productById(el.dataset.countdown);
      const left = UBR.nextDeadline(p, now) - now;
      const span = $('span', el) || el;
      const txt = UBR.fmtRemaining(left);
      if (span.textContent !== txt) span.textContent = txt;
      const urgent = left < 15 * 60000;
      el.classList.toggle('is-urgent', urgent);
      el.setAttribute('aria-label', `Pickup closes at ${UBR.fmtClock(UBR.nextDeadline(p, now))}, in ${txt}${urgent ? ' — last call' : ''}`);
    });
  }

  /* ---------- wiring ---------- */
  function init() {
    grid = $('[data-grid]'); empty = $('[data-empty]'); note = $('[data-results-note]');
    filtersEl = $('[data-filters]'); searchEl = $('[data-search]'); clearEl = $('[data-search-clear]'); sortEl = $('[data-sort]');
    if (!grid) return;
    renderFilters();
    render();

    filtersEl.addEventListener('click', (e) => {
      const b = e.target.closest('[data-cat]');
      if (!b || b.dataset.cat === state.category) return;
      state.category = b.dataset.cat;
      $$('[data-cat]', filtersEl).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      render();
    });
    let t;
    searchEl.addEventListener('input', () => {
      clearEl.hidden = !searchEl.value;
      clearTimeout(t);
      t = setTimeout(() => { state.query = searchEl.value.trim(); render(); }, 90);
    });
    searchEl.addEventListener('keydown', (e) => { if (e.key === 'Escape' && searchEl.value) { e.preventDefault(); clearSearch(); } });
    clearEl.addEventListener('click', () => { clearSearch(); searchEl.focus(); });
    sortEl.addEventListener('change', () => { state.sort = sortEl.value; render(); });
    $('[data-reset-filters]').addEventListener('click', resetFilters);

    grid.addEventListener('click', (e) => {
      const open = e.target.closest('[data-open-product]');
      if (open) return UBR.openProduct(open.dataset.openProduct, open);
      const add = e.target.closest('[data-quick-add]');
      if (add) {
        const p = UBR.productById(add.dataset.quickAdd);
        const n = cart.add(p.id, 1);
        if (n > 0) {
          UBR.toast(`<b>${escapeHTML(p.name)}</b> added to your Pickup Bag.`, { img: p.img, action: 'View bag', onAction: UBR.openCart });
          add.classList.add('is-added');
          setTimeout(() => add.classList.remove('is-added'), 900);
        }
      }
    });

    // sticky toolbar gets a solid background once it is pinned under the header
    const toolbar = $('.toolbar');
    if (toolbar) {
      const menu = $('#menu');
      const onScroll = () => {
        const pinnedAt = parseFloat(getComputedStyle(toolbar).top) || 0;
        const r = toolbar.getBoundingClientRect();
        const stuck = r.top <= pinnedAt + 1 && menu.getBoundingClientRect().top < pinnedAt - 40;
        toolbar.classList.toggle('is-stuck', stuck);
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    // tick exactly on wall-clock seconds so every timer changes together
    const loop = () => { tickCountdowns(); setTimeout(loop, 1000 - (Date.now() % 1000) + 5); };
    setTimeout(loop, 1000 - (Date.now() % 1000) + 5);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) tickCountdowns(); });
    bus.on('cart:change', refreshCards);
    bus.on('stock:change', () => render());
  }
  function clearSearch() { searchEl.value = ''; clearEl.hidden = true; state.query = ''; render(); }
  function resetFilters() {
    state.category = 'all'; state.query = ''; searchEl.value = ''; clearEl.hidden = true;
    $$('[data-cat]', filtersEl).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.cat === 'all')));
    render();
  }

  UBR.initMenu = init;
  UBR.tickCountdowns = tickCountdowns;
})();
