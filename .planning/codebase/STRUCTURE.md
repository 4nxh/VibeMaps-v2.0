---
last_mapped_commit: 467cc83877cb31fcc7d7747882631b1d29e008b7
last_mapped_at: 2026-12-25
---
# Structure

**Analysis Date:** 2026-12-25

## Application

- `src/pages/Dashboard.tsx` is the primary screen and owns the search box.
- `src/pages/Dashboard.css` defines the rail, map overlays, weather panel and feed layout.
- `src/components/FeedPanel.tsx` renders stories. `src/components/WeatherCard.tsx` renders conditions.
- `src/components/GlobalRanking.tsx` renders the editable Places list.

## Shared code and assets

- `src/types/vibe.ts` holds place and feed contracts.
- `src/services/` contains provider adapters, geographic mappings and simulated data.
- `src/lib/vibes.ts` supplies categories, colors and nearby landmarks.
- `public/vibes/` and `public/weather-icons/` supply display assets.

## Repository boundaries

- `api/news.js`, `api/weather.js` and `api/temperatures.js` are deployment entry points.
- `tests/api.test.mjs` is the executable API suite. `tests/browser-checks.md` lists manual scenarios.
- `vercel.json` and `vite.config.ts` live beside the root `package.json`.
- `Vibe-Maps-2.0` is a Git link. The runnable application mapped here is at the repository root.
