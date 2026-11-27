# Abu Haami Artisanal Parfumerie — Shopify Theme

> **Official Native Shopify Theme** for **Abu Haami Artisanal Parfumerie** ([abu-haami-attar.vercel.app](https://abu-haami-attar.vercel.app)).

Crafted with a luxury royal aesthetic: **Cream & 24K Gold**, bespoke Islamic typography (*Cinzel*, *Playfair Display*), instant AJAX cart drawer, luxury search modal, and dynamic custom sections.

---

## 🌟 Architecture & Directory Structure

This repository is structured specifically for Shopify's **"Connect from GitHub"** automated two-way synchronization:

```
├── assets/           # CSS, JS, branding images & icons
│   ├── theme.css     # Luxury gold/cream responsive styles
│   ├── theme.js      # AJAX cart, drawer controllers & micro-interactions
│   └── logo.png      # High-res official brand mark
├── config/           # Shopify Theme Editor settings
│   ├── settings_data.json
│   └── settings_schema.json
├── layout/           # Base HTML skeletons
│   └── theme.liquid
├── locales/          # Translations & string constants
│   └── en.default.json
├── sections/         # Modular liquid sections
│   ├── announcement-bar.liquid
│   ├── header.liquid
│   ├── hero-video.liquid
│   ├── featured-collection.liquid
│   ├── main-product.liquid
│   ├── main-cart.liquid
│   ├── main-collection.liquid
│   └── footer.liquid
├── snippets/         # Reusable liquid components
│   ├── cart-drawer.liquid
│   ├── menu-drawer.liquid
│   ├── product-card.liquid
│   └── search-modal.liquid
└── templates/        # JSON templates for Shopify OS 2.0
    ├── 404.json
    ├── cart.json
    ├── collection.json
    ├── index.json
    ├── page.json
    ├── product.json
    └── search.json
```

---

## 🔄 How Shopify "Connect from GitHub" Works

1. **Auto-Deployment:** Any `git push` to `main` branch automatically deploys to Shopify within seconds.
2. **Two-Way Sync:** Any visual edits made in the Shopify Theme Customizer will automatically create commits from Shopify back into this repository.

---

© Abu Haami Artisanal Parfumerie. All rights reserved.
