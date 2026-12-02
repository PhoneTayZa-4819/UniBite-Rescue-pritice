# UniBite Rescue — Campus Surplus Food & Gear Marketplace

A cinematic, scroll-driven marketplace where students rescue end-of-day canteen meals, bakery items and study gear at **40–60% off**. You reserve online, pay by PromptPay QR, card or cash, and skip the line at pickup.

It's 100% static HTML, CSS and JS, with no build step and no frameworks. It runs on GitHub Pages on desktop and mobile.

> **Demo notice:** payments are simulated. No money moves, nothing is sent to a server, and card details never leave the browser. All 3D imagery is generated in code (see `tools/render`), so the project contains no third-party photos, models or logos.

---

## Features

| Area | What works |
| --- | --- |
| **Cinematic hero** | One continuous 3D shot (100 WebP frames) of a rescue meal box. It starts as separated floating layers and assembles as you scroll, then plays in reverse when you scroll back up. The scene stays centred while five chapters run: *Campus Problem → Rescue Drop → Layer-by-Layer Quality → Instant Pickup → Campus Impact*. The backdrop colour, chapter copy, progress rail and impact counters all follow the scroll. |
| **Rescue menu** | Category filters (All, Hot Canteen Meals, Bakery & Drinks, Study Gear) with counts. Live search across names, stalls, buildings and tags. Sorting by ending soonest, discount, price or waste saved. Each card shows the original and rescue price in THB, a remaining-stock badge, the building/stall, and a live pickup countdown (it pulses for "last call" under 15 minutes). |
| **Product modal** | Opened from the image or the title. It has the full description, dietary tags, pickup stall and building, pickup-by time with a countdown, stock left, and estimated food waste saved (kg). The quantity selector is capped by stock, and the *Add to Pickup Bag* button shows the live price. |
| **Pickup Bag drawer** | Slide-out drawer with live quantity controls, item removal (with Undo), subtotal, **total THB saved**, kg of waste prevented, and a summary of pickup points. |
| **Checkout** | Four working methods: **PromptPay QR** (simulated QR, 5-minute expiry, confirm button), **Cash at Counter**, **Credit Card** and **Debit Card**. Cards get Luhn and expiry validation, brand detection and a live card preview. A 1-click **Demo Auto-Fill** fills in test data for judging. |
| **Digital receipt** | Order ID `UBR-<year>-XXXX`, a pickup code with a decorative QR, items, payment method (masked card), paid/unpaid status, pickup building(s), pickup-by time, timestamp and food waste saved. It can be printed or saved as PDF. |
| **My Receipts** | Every receipt is saved in `localStorage` and listed in the *My Receipts* drawer, where you can reopen or clear them. Stock decrements per day, and the impact counters include your own rescues. |
| **Accessibility** | Native `<dialog>` focus handling, Esc/backdrop close, skip link, `aria-live` results and toasts, labelled controls, visible focus rings, and `prefers-reduced-motion` support. |

## Project structure

```
index.html              # single page (hero, menu, how-it-works, impact, dialogs)
css/
  base.css              # tokens, fonts, reset, buttons, header/footer
  hero.css              # sticky 5-chapter hero
  menu.css              # filters, search, product cards
  sections.css          # ticker, pickup flow, impact
  overlays.css          # modal, drawers, checkout, receipt, toasts
  print.css             # print only the open receipt
js/                     # classic deferred scripts sharing window.UBR (works from file:// too)
  utils.js              # helpers: storage, event bus, dialogs, toasts, countdowns, pseudo-QR
  data.js               # demo catalogue: 16 products, 6 campus pickup points
  store.js              # pickup bag, daily stock, receipts, order placement
  hero.js               # scroll → frame player (progressive loading, retina canvas)
  menu.js               # filters, search, sort, live countdowns
  product-modal.js  cart.js  checkout.js  receipts.js  impact.js  main.js
assets/
  frames/desktop/       # 100 × 900px WebP hero frames with alpha (~5.8 MB)
  frames/mobile/        # 100 × 540px WebP hero frames (~2.9 MB), used on phones / Save-Data
  products/             # 16 product shots, 640×480 + @2x 1120×840 WebP
  fonts/                # Syne + DM Sans (SIL Open Font License), self-hosted
  favicon.svg  og-cover.jpg
tools/
  render/               # three.js + Playwright offline renderer that generated every image
  og/og.html            # source of og-cover.jpg
```

All paths are relative, so the site works from any sub-path such as `https://<user>.github.io/<repo>/`.

## Run locally

You can open `index.html` directly, but a local server is closer to how GitHub Pages behaves:

```bash
python3 -m http.server 8080
# then visit http://localhost:8080
```

## Deploy to GitHub Pages

1. Push the repository to GitHub (it must be public on a free plan).
2. Open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, pick your branch and the `/ (root)` folder, then save.
4. After about a minute the site is live at `https://<user>.github.io/<repo>/`.

`.nojekyll` is included so GitHub Pages serves every file as-is.

Optional: for rich link previews, change `og:image` in `index.html` to the absolute URL of `assets/og-cover.jpg`.

## Regenerating the 3D assets (optional)

Every frame and product image is generated by code in `tools/render`. Requirements are Node 18+ and Playwright with Chromium.

```bash
cd tools/render
npm install                       # installs three.js locally (git-ignored)
node render.mjs hero              # 100 hero frames → assets/frames/{desktop,mobile}
node render.mjs products          # 16 product shots → assets/products
node render.mjs preview 0 0.5 1   # quick look at given timeline positions → tools/render/out
```

You can tune the output with environment variables, for example `FRAMES=100 RENDER_SIZE=1400 DESKTOP=900 MOBILE=540 node render.mjs hero`. If you change `FRAMES`, update `FRAME_COUNT` in `js/hero.js` to match.

The scene is defined in `tools/render/hero.js`. Each value of `t ∈ [0, 1]` gives exactly one frame, so reverse playback is the same frames in the opposite order. The props (meal box, rice, basil chicken, fried egg, croissant, sleeve, price tag, drinks, notebooks and so on) are built from three.js primitives in `tools/render/props.js`.

## Demo data & resets

- Stock resets automatically every day. Use **Reset demo data** in the footer to clear the bag and receipts and restore stock immediately.
- Pickup windows repeat throughout the day for each stall, so there is always a live countdown whenever the demo is opened.
- The campus impact totals are illustrative pilot figures (`IMPACT_BASE` in `js/data.js`) plus your own rescues on this device.
- Demo test cards: `4242 4242 4242 4242` (credit) and `5200 8282 8282 8210` (debit), with any future expiry and any 3-digit CVV.

See **[QA_CHECKLIST.md](QA_CHECKLIST.md)** for a short manual test pass.

## Credits & licences

- Fonts: [Syne](https://fonts.google.com/specimen/Syne) and [DM Sans](https://fonts.google.com/specimen/DM+Sans), both SIL Open Font License 1.1, self-hosted from Fontsource.
- 3D rendering: [three.js](https://threejs.org) (MIT), used offline only and not shipped to the browser.
- All product names, stalls, buildings and figures are fictional.
