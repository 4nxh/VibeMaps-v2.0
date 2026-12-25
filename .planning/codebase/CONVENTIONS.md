---
last_mapped_commit: 467cc83877cb31fcc7d7747882631b1d29e008b7
last_mapped_at: 2026-12-25
---
# Conventions

**Analysis Date:** 2026-12-25

## Components and state

- `src/pages/Dashboard.tsx` uses function components, typed local state and hooks.
- `src/components/WeatherCard.tsx` declares its props beside the component.
- `src/App.tsx` imports shared UI through `@/`. Dashboard also uses relative imports.
- `src/pages/Dashboard.css` scopes most rules with `vm-` class names.

## Data contracts

- `src/types/vibe.ts` defines a coordinate tuple in latitude/longitude order.
- `src/pages/Dashboard.tsx` reverses the Mapbox center tuple at the selection boundary.
- `src/services/newsApi.ts` maps provider fields into `FeedItem` and categorizes article text.
- `src/services/weatherApi.ts` lifts air quality from the server’s nested response.

## Failure and interaction

- News throws on provider errors. Weather logs an active request error and returns null.
- `src/pages/Dashboard.tsx` passes query cancellation signals to both clients.
- `src/components/WeatherCard.tsx` exposes Retry and distinguishes pending from unavailable.
- `src/components/GlobalRanking.tsx` uses explicit accessible names on removal buttons.
