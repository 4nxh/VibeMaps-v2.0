# Vibe Maps 2.0

A real-time city vibe tracking dashboard with weather monitoring and live data feeds.

## Features

- 🗺️ Interactive cyber-themed map visualization
- 🌡️ Real-time weather data
- 📊 City vibe scores and trends
- 📰 Live news feed integration with smooth loading animations
- 🏆 Global city rankings
- ⚡ Smooth transitions and blur effects during data loading

## Environment Setup

Create a `.env` file in the root directory with the following keys:

```env
# Mapbox token (embedded in code, but can be overridden)
VITE_MAPBOX_TOKEN=your_mapbox_public_token_here

# News API key for fetching real news articles
# Get yours at https://newsapi.org
VITE_NEWS_API_KEY=your_news_api_key_here

# Weather API key for weather data
# Get yours at https://weatherapi.com
VITE_WEATHER_API_KEY=your_weather_api_key_here
```

## Installation

```bash
npm install
```

## Development

```bash
npm run dev
```

## Build

```bash
npm run build
```
