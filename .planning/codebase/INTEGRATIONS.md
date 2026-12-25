---
last_mapped_commit: 467cc83877cb31fcc7d7747882631b1d29e008b7
last_mapped_at: 2026-12-25
---
# Integrations

**Analysis Date:** 2026-12-25

## Map and place selection

- `src/components/CyberMap.tsx` creates the GL map and switches street/satellite styles.
- `src/pages/Dashboard.tsx` calls Mapbox geocoding and can request browser geolocation.
- `VITE_MAPBOX_TOKEN` is browser configuration documented in `.env.example`.
- Mapbox centers use longitude first. Dashboard place coordinates use latitude first.

## Weather

- `src/services/weatherApi.ts` sends a name, country and coordinates to `/api/weather`.
- `api/weather.js` calls Open-Meteo forecast and air-quality services and supports named searches.
- `api/temperatures.js` batches landmark coordinates in one forecast request.
- `src/components/WeatherCard.tsx` displays unavailable readings and offers retry.

## News and storage

- `api/news.js` aggregates Google News RSS, BBC, Guardian and optionally Currents.
- `NEWS_API_KEY` is consumed on the server for Currents requests.
- `src/services/newsApi.ts` converts articles into categorized feed entries.
- `src/pages/Dashboard.tsx` stores saved places and the selected ID in browser local storage.
