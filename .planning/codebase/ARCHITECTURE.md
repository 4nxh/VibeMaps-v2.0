---
last_mapped_commit: 467cc83877cb31fcc7d7747882631b1d29e008b7
last_mapped_at: 2026-12-25
---
# Architecture

**Analysis Date:** 2026-12-25

## Application entry

- `index.html` mounts `src/main.tsx`.
- `src/App.tsx` owns routing, the loading overlay and query provider.
- The root route lazy-loads `src/pages/Dashboard.tsx`.
- `src/pages/NotFound.tsx` handles the wildcard route.

## Place selection

- `src/pages/Dashboard.tsx` owns saved cities, selection, inspected landmark and navigation.
- A Mapbox search result becomes a saved place keyed by its feature ID.
- `src/services/stateNews.ts` resolves a regional news query for the selected city.
- The weather target may instead be the inspected landmark.

## Rendering and refresh

- `src/components/CyberMap.tsx` draws markers and handles camera controls.
- Dashboard keys weather by name, coordinates and country, and news by query and country.
- Dashboard refreshes news every five minutes and weather every thirty minutes.
- `src/services/mockData.ts` simulates the ranking scores independently of the provider requests.
