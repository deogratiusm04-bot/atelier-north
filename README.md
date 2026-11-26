# Atelier North

An interactive 3D fashion storefront built with React, TypeScript, Vite, Tailwind CSS, three.js (React Three Fiber + drei) and Lucide icons.

## What's in it

- **Photo-motion hero and Atelier section**: real fashion photography with slow zoom-and-drift crossfades (a moving, GIF-like effect), story-style progress bars, pause/play and "Shop the look" links. The full-bleed Atelier section uses the same treatment as a background. Both pause off-screen and hold still for reduced motion.
- **Procedural 3D garments** (used in the inspect studio): every piece is modelled in code (no 3D files to download). Coats, trenches, blazers, knits, shirts, trousers, denim, skirts, loafers, sandals, a crossbody bag, a beanie and a belt are built from padded cloth panels with drape folds, hangers, lapels, buttons, belts and pockets. Each fabric family (wool, knit, silk, denim, twill, leather) gets its own procedurally painted weave and sheen.
- **Inspect studio**: orbit, zoom, turntable, and front/back/detail camera presets. Pinned hotspots explain the fabric, construction and care. Colourways recolour the model live, and the model scales with the selected size.
- **Fit finder**: height, chest and fit preference give an Atelier size. It is remembered in this browser and marked on every size picker.
- **Saved pieces**: a wishlist shared across the product grid and the studio.
- **Checkout**: a multi-step bag (Bag → Delivery → Details → Review) with standard or express delivery, or **reserve a fitting** at an Atelier: pick a studio, day and time slot, then pay online or in the studio. Includes field validation and a confirmation. This is a demo: no payment is taken.
- **Performance**: the three.js code only loads when a shopper opens the inspect studio.

## Getting started

```sh
npm install
npm run dev
```

## Quality checks

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

The production build runs the strict TypeScript check before bundling. `vercel.json` rewrites application routes to `index.html` for SPA hosting.

## Structure

- `src/three/`: the 3D layer for the inspect studio (`InspectScene`, `Garment` builders, cloth `geometry`, fabric textures, and the product → silhouette map in `forms.ts`)
- `src/components/`: motion hero, Atelier photo section, inspect studio, fit finder, saved drawer, checkout drawer, product card, and layout UI
- `src/context/`: shopping bag, plus studio state (wishlist, fit profile, colourways)
- `src/data/`: seasonal product catalog
- `src/hooks/`: shared cart and keyboard hooks
- `src/pages/`: storefront page sections
- `src/types/`: shared TypeScript models

To add a product to the 3D inspect studio, add it to `src/data/products.ts` and map its id to a silhouette and fabric in `src/three/forms.ts`. Unmapped products fall back to a silhouette chosen by category.
