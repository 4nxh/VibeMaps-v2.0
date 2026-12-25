---
last_mapped_commit: 467cc83877cb31fcc7d7747882631b1d29e008b7
last_mapped_at: 2026-12-25
---
# Stack

**Analysis Date:** 2026-12-25

## Browser application

- `package.json` declares React 18, TypeScript and Vite 5.
- `vite.config.ts` uses React SWC, the `@` alias and port 8080.
- `src/App.tsx` uses React Router and a shared TanStack Query client.
- `src/components/CyberMap.tsx` integrates Mapbox GL JS.

## Presentation

- `src/index.css` supplies Tailwind layers and base styling.
- `src/pages/Dashboard.css` owns the dashboard grid and its breakpoints.
- `src/App.tsx` uses Framer Motion for the loading transition.
- `src/components/ui/` holds shared primitives, including Radix-based components.

## Server and deployment

- `api/` contains JavaScript ES module handlers with a request/response interface.
- `vercel.json` publishes `dist` and rewrites frontend routes to the HTML entry.
- `package-lock.json` records the npm dependency resolution.
- `tests/api.test.mjs` runs on Node’s built-in test runner.
