# THAI FRESH MART

Storefront for THAI FRESH MART, built with [Astro](https://astro.build), React islands and Tailwind CSS.
Products and orders live in a Google Sheet behind a Google Apps Script web app (unchanged).

## Develop

```sh
npm install
npm run dev      # http://localhost:4321/thai-fresh-mart/
npm run build    # type-check + production build into dist/
```

Pushing to `main` builds and deploys to GitHub Pages (`.github/workflows/deploy.yml`).

## Structure

```
src/
  config/      site constants (backend URL)
  domain/      business rules, no UI/network: products & stock, pricing, quantities
  data/        Apps Script API: catalogue (GET), orders (POST), offline fallback list
  stores/      app state (nanostores): catalogue, cart (saved in the browser), language, UI
  i18n/        Georgian / English texts
  components/
    ui/        reusable primitives: Button, Segmented, Stepper, Overlay (sheet/dialog)
    layout/    header, footer
    sections/  static page sections (hero, perks, marquee, market)
    catalog/   product grid, card, stock badge, purchase-mode toggle
    cart/      cart sheet and checkout form
    product/   description dialog
  layouts/     HTML shell
  pages/       routes
public/
  images/      product photos
  Admin.html   admin panel (Google sign-in)
```

### Business rules (src/domain)

- Stock has two states: **in stock** (local purchase or pre-order) and **out of stock** (pre-order only).
- Pre-order: −5 GEL/kg; pre-order of 10 kg or more of one product: another −3 GEL/kg.
