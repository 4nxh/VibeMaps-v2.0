<p align="center">
  <img src="public/logo.png" alt="VibeMaps logo" width="96" />
</p>

<h1 align="center">VibeMaps</h1>

<p align="center">
  A live city vibe dashboard that turns a place, its weather, its air and its local headlines into one visual read of how the place feels right now.
</p>

<p align="center">
  <a href="https://vibe-maps-v2-0.vercel.app"><strong>Open the live app</strong></a>
</p>

![VibeMaps desktop dashboard showing Delhi on a dark Mapbox map with weather, AQI, a Sentiment Analyzer score of 56, vibe filter chips, landmark pins and local news](docs/images/desktop-overview.jpg)

The desktop view keeps the map at the centre. The floating dashboard on the left shows the selected place, current weather, air quality, the Sentiment Analyzer and local stories. Colour coded pins mark the selected city and nearby landmarks, while the chips across the top filter the news by vibe. Map controls for satellite view, bearing and zoom stay in one compact capsule on the right.

## What you can do

### Search for a place

![Searching for Mumbai in VibeMaps, with the saved Mumbai result shown above the Delhi dashboard and map](docs/images/place-search.jpg)

Search works worldwide through Mapbox place search. Saved places appear first, followed by new place results. Selecting a result moves the map, saves the place in the browser and refreshes the weather, sentiment score and regional news for that location. The locate button can also resolve the approximate city from the device location, then save the city centre rather than the exact device position.

### Read the vibe score

<p align="center">
  <img src="docs/images/sentiment-analyzer.png" alt="Sentiment Analyzer card for Delhi showing a Balanced vibe score of 56 out of 100, a Heavy to Peak meter, 20 percent positive, 70 percent neutral and 10 percent negative stories, Business as the dominant vibe and High confidence" width="420" />
</p>

The Sentiment Analyzer gives every searched location a vibe score from 0 to 100. In this Delhi example, the score is **56**, labelled **Balanced**. The meter shows where the place sits between Heavy and Peak, the split bar shows the positive, neutral and negative share of stories, and the card also names the dominant vibe and the confidence level.

The score is calculated from the stories currently shown for the region. Headline sentiment carries the most weight, the story category adds context, and newer stories count more than older ones. Calm, Culture, Sports and Tech stories lift the score, while Tense stories pull it down. Confidence rises with the number of local stories available.

| Score | Label |
| ---: | --- |
| 75 to 100 | Peak vibe |
| 62 to 74 | Positive |
| 45 to 61 | Balanced |
| 32 to 44 | Tense |
| 0 to 31 | Heavy |

This is an experimental visualisation of headline mood, not a measured fact about everyone in a city. A small story set, a major incident or a run of similar headlines can move the score quickly.

### Filter local news by vibe

![VibeMaps with the Tech filter selected, showing one Tech story for Delhi beside the map and Sentiment Analyzer](docs/images/vibe-news-filter.jpg)

Stories are grouped into **Calm, Tense, Business, Tech, Sports, Culture, Civic** and **General**. Selecting a chip filters the feed without changing the map or the overall sentiment score, which continues to use the full regional story set. Each story keeps its category, publisher, age and original link, so the score can always be traced back to the headlines behind it.

News is resolved at state or region level rather than only city level. That gives smaller places a useful feed while keeping foreign places on their own regional coverage instead of falling back to India.

### Save and compare places

![Places view in VibeMaps ranking Bangalore, Delhi, Himachal Pradesh, Mumbai and Uttar Pradesh with experimental scores](docs/images/saved-places.jpg)

The Places view keeps saved locations in one ranked list. Selecting a place returns to its map, weather, sentiment and news. Edit mode removes places that are no longer needed. New places are added through search and stored in the browser, so the list belongs to the device being used.

The scores in this list are the older experimental place scores. They are useful for a quick comparison, while the Sentiment Analyzer card is the live headline based score for the place currently open.

### Use it on a phone

<p align="center">
  <img src="docs/images/phone-overview.jpg" alt="VibeMaps on a phone showing Delhi landmark pins on the map, search and vibe chips at the top, and a bottom sheet with Delhi weather" width="360" />
  <img src="docs/images/phone-sentiment.jpg" alt="VibeMaps on a phone with the bottom sheet scrolled to the Sentiment Analyzer meter and positive, neutral and negative split" width="360" />
</p>

On a phone, the map stays full screen. Search and vibe chips float at the top, map controls stay within thumb reach, and the dashboard becomes a bottom sheet. The first screenshot shows the sheet resting over the map with Delhi weather visible. The second shows the same sheet scrolled into the Sentiment Analyzer, where the meter and story split remain readable without covering the whole map. The Map and Places tab bar stays fixed at the bottom.

## Data behind the map

| Part of VibeMaps | Source | How it is used |
| --- | --- | --- |
| Map, place search and landmark pins | Mapbox | Dark street map, satellite view, worldwide geocoding, bearing and zoom controls |
| Regional headlines | Currents, Google News RSS, BBC RSS and The Guardian RSS | Merged, deduplicated and labelled by publisher before category and sentiment analysis |
| Weather and air quality | Open-Meteo | Temperature, conditions, wind, humidity, visibility, pressure, UV, cloud cover, AQI and PM2.5 |
| Landmark temperatures | Open-Meteo | One batched request adds the temperature shown beside landmark pins |
| Saved places | Browser storage | Saved locations and the selected place stay on the user's device |

Headlines are cached for one hour and weather for thirty minutes. That keeps repeat visits fast and reduces pressure on the upstream services while still refreshing the dashboard through the day.

## How it fits together

```mermaid
flowchart LR
    A[Search or tap a place] --> B[Mapbox map and pins]
    A --> C[Regional news route]
    A --> D[Weather route]
    C --> E[Category and sentiment analysis]
    E --> F[Vibe score and story split]
    D --> G[Weather and AQI card]
    B --> H[Dashboard]
    F --> H
    G --> H
```

The browser handles the map, search, saved places, filtering and visual score. Serverless routes handle news and weather requests, so provider credentials for news stay on the server and never reach the browser. Each upstream source can fail independently without taking the whole dashboard down. If one news provider is unavailable, the remaining providers can still fill the feed.

## Design

VibeMaps uses a dark Apple inspired interface with a full bleed map, frosted glass surfaces, solid content cards, colour coded vibe categories and spring based motion. Desktop uses one floating sidebar. Phone uses a non modal bottom sheet and a floating tab bar, so the map remains part of the experience instead of becoming a background behind a form.

The interface is built to stay readable at phone width, keep touch targets comfortable, respect reduced motion and reduced transparency settings, and keep the selected place, score and stories visible without decorative clutter.

## Tech stack

- React, TypeScript and Vite
- Mapbox GL for the interactive map
- Tailwind CSS for layout and styling
- Framer Motion and Vaul for interface motion and the phone sheet
- Phosphor icons
- TanStack Query for weather and news state
- Vercel serverless routes for news, weather and landmark temperatures

## Project structure

```text
api/
  news.js                  Regional headline merge and caching
  weather.js               Weather and air quality route
  temperatures.js          Batched landmark temperatures
docs/
  images/                  Real screenshots used in this README
src/
  components/
    CyberMap.tsx           Map, pins and map controls
    SentimentAnalyzerCard.tsx
    WeatherCard.tsx
    FeedPanel.tsx
    GlobalRanking.tsx      Saved places view
  lib/
    sentiment.ts           Vibe score calculation
    vibes.ts               Categories, colours and landmarks
  pages/
    Dashboard.tsx          Search, dashboard and phone sheet
  services/
    newsApi.ts             Headline category and sentiment parsing
    stateNews.ts           City to region resolution
    weatherApi.ts          Weather response handling
```

## Current limits

- The vibe score reflects headline mood and story mix. It does not measure safety, happiness or public opinion directly.
- Regional news can be broader than the exact searched neighbourhood, especially for small towns.
- Landmark pins are curated for a small set of cities. Search, weather, sentiment and regional news still work for other places.
- Saved places are stored in one browser and do not sync between devices.
- Weather, AQI and headline availability depend on the upstream providers for that region.

## Built by

VibeMaps is built by [Ansh Dubey](https://ansh.space). More of his work is on [GitHub](https://github.com/4nxh).
