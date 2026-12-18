# Vibe Maps 2.0

**Live app:** https://vibe-maps-v2-0.vercel.app/

Vibe Maps 2.0 is a city vibe dashboard that puts a place's mood on a map. Pick a city and it shows a single vibe index built from sentiment, activity, and safety scores, alongside the weather, air quality, a 24 hour projection, and a feed of posts about the city.

The interface is a dark, terminal styled map view. Delhi loads by default, and searching for a place moves the map and refreshes every panel for the new city.

## Features

- **Interactive map** with glowing city markers, zoom and bearing controls, and a score card for the selected city
- **City search** that separates tracked cities from worldwide place results
- **Vibe index** combining sentiment, activity, and safety percentages, with a short written summary of the city's current state
- **Weather and air quality panel** covering temperature, feels like, wind, humidity, visibility, pressure, UV index, cloud cover, AQI category, and PM2.5, PM10, and ozone levels
- **24 hour vibe projection** chart with critical, nominal, and prime energy bands
- **Live ingestion feed** of timestamped posts with sentiment labels and scores, plus links out to search the city on X
- **Global rankings** comparing tracked locations by vibe index and their sentiment, activity, and safety split

## Current state

The tracked locations are five Indian places for now, and the rankings mix cities and states. Notifications and settings screens are placeholders marked as coming soon. Treat the vibe scores as an experimental visualisation rather than a measured fact about a city.

## Environment setup

Create a `.env` file in the root directory:

```env
VITE_MAPBOX_TOKEN=your_mapbox_token
VITE_NEWS_API_KEY=your_news_api_key
VITE_WEATHER_API_KEY=your_weather_api_key
```

You can get keys from Mapbox, NewsAPI, and WeatherAPI. Keep real keys out of version control.

## Run locally

```bash
npm install
npm run dev
```

To build for production:

```bash
npm run build
```

## Tech stack

- **Frontend:** React, TypeScript, and Vite
- **Map:** Mapbox GL
- **UI:** Tailwind CSS, shadcn/ui components, Framer Motion, and Lucide icons
- **Data:** Weather, news, and sentiment services configured through environment variables
- **Deployment:** Vercel
