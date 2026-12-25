import type { CityVibe } from "../types/vibe";

const DEFAULT_PLACES: Record<string, { coords: [number, number]; safety: number; state: string }> = {
  Delhi: { coords: [28.6139, 77.209], safety: 68, state: "Delhi" },
  "Uttar Pradesh": { coords: [26.8467, 80.9462], safety: 65, state: "Uttar Pradesh" },
  Mumbai: { coords: [19.076, 72.8777], safety: 70, state: "Maharashtra" },
  "Himachal Pradesh": { coords: [31.1048, 77.1734], safety: 85, state: "Himachal Pradesh" },
  Bangalore: { coords: [12.9716, 77.5946], safety: 75, state: "Karnataka" },
};

function seededValue(text: string, offset = 0): number {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = (hash << 5) - hash + text.charCodeAt(i);
    hash &= hash;
  }
  const value = Math.abs(Math.sin(hash + offset) * 10000);
  return value - Math.floor(value);
}

export function defaultPlaces(): CityVibe[] {
  return Object.entries(DEFAULT_PLACES).map(([name, place]) => {
    const vibeScore = 55 + seededValue(name) * 35;
    return {
      id: name.toLowerCase().replace(" ", "-"),
      name,
      vibeScore,
      sentimentComponent: 60 + seededValue(name, 1) * 30,
      activityComponent: 50 + seededValue(name, 2) * 40,
      safetyComponent: place.safety,
      coordinates: place.coords,
      state: place.state,
      trend: Array.from({ length: 24 }, (_, i) =>
        vibeScore + Math.sin(i / 3 + seededValue(name, 3)) * 8
      ),
    };
  });
}

export function refreshPlaceScore(city: CityVibe): CityVibe {
  const clamp = (value: number) => Math.max(0, Math.min(100, value));
  const vibeScore = clamp(city.vibeScore + (Math.random() - 0.5) * 2);
  return {
    ...city,
    vibeScore,
    sentimentComponent: clamp(city.sentimentComponent + (Math.random() - 0.5) * 1.5),
    activityComponent: clamp(city.activityComponent + (Math.random() - 0.5) * 1.5),
    trend: [...city.trend.slice(1), vibeScore],
  };
}

export function placeFromSearch(
  name: string,
  coordinates: [number, number],
  state?: string
): CityVibe {
  const latitudeSeed = Math.abs(Math.sin(coordinates[0] * 43758.5453));
  const longitudeSeed = Math.abs(Math.cos(coordinates[1] * 43758.5453));
  const seed = (latitudeSeed + longitudeSeed) / 2;
  const vibeScore = 55 + seed * 35;
  return {
    id: `search-${name.toLowerCase().replace(/[^a-z0-9]/g, "-")}`,
    name,
    vibeScore,
    sentimentComponent: 60 + Math.abs(Math.sin(coordinates[0] * 2)) * 30,
    activityComponent: 50 + Math.abs(Math.cos(coordinates[1] * 2)) * 40,
    safetyComponent: 60 + Math.abs(Math.sin(coordinates[0] * coordinates[1])) * 35,
    coordinates,
    state,
    trend: Array.from({ length: 24 }, (_, i) =>
      vibeScore + Math.sin(i / 3 + seed) * 8
    ),
  };
}
