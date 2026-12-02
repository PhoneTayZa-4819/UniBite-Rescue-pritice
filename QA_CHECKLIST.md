# QA Test Checklist — UniBite Rescue

Run this on the deployed GitHub Pages URL in **desktop Chrome/Edge/Firefox/Safari** and on **one real phone** (iOS Safari or Android Chrome). Start from a clean state with **Footer → Reset demo data**.

## 1. Load & hero (5 chapters)
- [ ] Page loads with no console errors and no 404s (DevTools → Console / Network).
- [ ] The "Plating the rescue box…" loader appears briefly, then fades out.
- [ ] Scrolling down, the meal box assembles smoothly through all 5 chapters: Problem → Rescue Drop (gold −50% tag swings in) → Quality (layers drop into the box) → Pickup (lid closes, green sleeve slides on, tag attaches) → Impact (badge, rings, leaves).
- [ ] Scrolling back up plays the sequence in reverse with no jumps.
- [ ] Chapter text, backdrop colour and the bottom progress rail change with each chapter. Clicking a rail label jumps to that chapter.
- [ ] Chapter 5 counters count up. "Open tonight's rescue menu" scrolls to the menu.
- [ ] Mobile: the box sits above the text with no horizontal scrolling, and the copy is readable.

## 2. Rescue menu
- [ ] All 16 items show the original price struck through, the rescue price in ฿, a discount badge, a stock badge, the building/stall, and a countdown that ticks every second.
- [ ] The filters show the right counts: All 16 · Hot Canteen Meals 6 · Bakery & Drinks 6 · Study Gear 4.
- [ ] Search works on names, stalls and buildings (try `LIB-1`, `curry`, `vegan`). A nonsense query shows the empty state, and **Show all rescues** resets it.
- [ ] Each sort option reorders the cards (Lowest price → ฿22 first).
- [ ] The toolbar sticks under the header with a solid background while you scroll the grid.

## 3. Product detail modal
- [ ] Clicking the **image** or the **title** opens the modal with description, tags, pickup stall and building, pickup-by time with a countdown, stock, and est. waste saved (kg).
- [ ] The quantity +/− updates the total, savings and kg. `+` disables at the stock limit.
- [ ] **Add to Pickup Bag** closes the modal, shows a toast and bumps the bag badge.
- [ ] Esc, the ✕ button and a backdrop click all close the modal, and focus returns to the card.

## 4. Pickup Bag drawer
- [ ] Quick **Add** on cards increments the badge. Items that are fully in the bag read "All in bag".
- [ ] In the drawer, +/− and remove work. **Undo** in the toast restores a removed item.
- [ ] The subtotal, **Total THB saved**, kg prevented and pickup points are correct. For example, 3 × Basil Chicken + 2 × Thai Tea gives a subtotal of ฿134 and saves ฿136.
- [ ] An empty bag shows the empty state and the **Browse** button.

## 5. Checkout: all 4 methods
- [ ] Submitting with an empty name shows an inline error. **Demo Auto-Fill** fills name and student ID.
- [ ] **PromptPay QR**: a QR, the amount, a reference and a 5-minute timer appear, and **I've paid — confirm** produces a receipt.
- [ ] **Cash at Counter**: shows the pickup point and pickup-by time, and the receipt says "Reserved · pay at counter".
- [ ] **Credit Card**: `4242 4242 4242 4241` is rejected by the Luhn check. **Demo Auto-Fill** then **Pay** gives a receipt showing "Visa •••• 4242".
- [ ] **Debit Card**: **Demo Auto-Fill** then **Pay** gives a receipt showing "Mastercard •••• 8210".
- [ ] An expired date such as `01/20` and a short CVV are rejected.

## 6. Receipt & My Receipts
- [ ] The receipt shows an Order ID in the format `UBR-2026-XXXX`, a pickup code, items, payment method, pickup building(s), pickup-by time, timestamp and kg waste saved.
- [ ] **Print / Save PDF** prints only the receipt.
- [ ] After paying, the bag is empty, the stock badges went down, and the "You" impact figures increased.
- [ ] **My Receipts** lists every order, newest first, and clicking one reopens it.
- [ ] Reloading the page keeps the receipts, the bag and the reduced stock. **Clear all** and **Reset demo data** both work.

## 7. Quality bar
- [ ] Keyboard only: Tab reaches every control, focus rings are visible, and dialogs trap focus.
- [ ] With `prefers-reduced-motion` on, there is no smoothing or text animation and the ticker is still.
- [ ] Lighthouse (mobile) shows Accessibility ≥ 90 and no layout shift from the hero.
- [ ] There is no horizontal scrollbar at 360px, 390px, 768px, 1024px or 1440px wide.
