# Atelier North

An interactive 3D fashion storefront built with React, TypeScript, Vite, Tailwind CSS, three.js (React Three Fiber + drei) and Lucide icons.

## What's in it

- **The Atelier Rail**: the hero is a real-time 3D clothing rack. Drag or flick it (with momentum and rubber-banding), click a piece to bring it forward, and watch garments swing on their hangers as the rail moves. Footwear and accessories sit on plinths beneath the rail. Category chips, a numbered index, arrow keys and a **Spotlight** mode (dimmed room, single key light) are all included.
- **Procedural garments**: every piece is modelled in code (no 3D files to download). Coats, trenches, blazers, knits, shirts, trousers, denim, skirts, loafers, sandals, a crossbody bag, a beanie and a belt are built from padded cloth panels with drape folds, hangers, lapels, buttons, belts and pockets. Each fabric family (wool, knit, silk, denim, twill, leather) gets its own procedurally painted weave and sheen.
- **Inspect studio**: orbit, zoom, turntable, and front/back/detail camera presets. Pinned hotspots explain the fabric, construction and care. Colourways recolour the model live, and the model scales with the selected size.
- **Fit finder**: height, chest and fit preference give an Atelier size. It is remembered in this browser and marked on every size picker and the rail's quick-add.
- **Saved pieces**: a wishlist shared across the rail, the grid and the studio.
- **Checkout**: a multi-step bag (Bag → Delivery → Details → Review) with standard or express delivery, or **reserve a fitting** at an Atelier: pick a studio, day and time slot, then pay online or in the studio. Includes field validation and a confirmation. This is a demo: no payment is taken.
- **Resilience**: the 3D code is lazy-loaded after first paint and paused while off-screen or behind a dialog. Without WebGL the rail falls back to a photo strip, and reduced-motion preferences are respected.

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

- `src/three/`: the 3D layer (`AtelierRail` scene, `InspectScene`, `Garment` builders, cloth `geometry`, fabric textures, and the product → silhouette map in `forms.ts`)
- `src/components/`: rail section, inspect studio, fit finder, saved drawer, checkout drawer, product card, and layout UI
- `src/context/`: shopping bag, plus studio state (wishlist, fit profile, colourways)
- `src/data/`: seasonal product catalog
- `src/hooks/`: shared cart and keyboard hooks
- `src/pages/`: storefront page sections
- `src/types/`: shared TypeScript models

To add a product to the 3D rail, add it to `src/data/products.ts` and map its id to a silhouette and fabric in `src/three/forms.ts`. Unmapped products fall back to a silhouette chosen by category.
