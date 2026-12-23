import { FeedItem, CityVibe, Sentiment } from "../types/vibe";

const CITIES: Record<string, { coords: [number, number]; safety: number; state: string }> = {
  "Delhi": { coords: [28.6139, 77.2090], safety: 68, state: "Delhi" },
  "Uttar Pradesh": { coords: [26.8467, 80.9462], safety: 65, state: "Uttar Pradesh" },
  "Mumbai": { coords: [19.0760, 72.8777], safety: 70, state: "Maharashtra" },
  "Himachal Pradesh": { coords: [31.1048, 77.1734], safety: 85, state: "Himachal Pradesh" },
  "Bangalore": { coords: [12.9716, 77.5946], safety: 75, state: "Karnataka" }
};

const MOCK_MESSAGES = [
  "Incredible energy at the tech summit today! 🚀",
  "Traffic is absolute chaos near the bridge, avoid at all costs. 🛑",
  "A new community park just opened in the district, very peaceful vibe.",
  "Concern rising over local utility prices, residents demanding answers.",
  "Stunning sunset over the skyline, city feels alive tonight. ✨",
  "Police activity reported near the downtown terminal. Use caution.",
  "Public transport strikes announced for next Tuesday.",
  "The coffee culture here is unmatched, what a vibe!",
  "Increasing reports of air quality issues in the industrial zone.",
  "Major concert happening downtown - streets are packed!",
  "Local startup just raised Series A, tech scene is booming!",
  "Food festival this weekend in the central plaza.",
  "Breaking: New metro line officially opens tomorrow.",
  "Housing prices continue to climb in the urban core.",
  "Community cleanup initiative launched - great turnout!",
];

const AUTHORS = [
  "@urban_pulse",
  "@city_vibes",
  "@metro_news",
  "@local_insider",
  "@street_reporter",
  "@community_voice",
  "@tech_hub",
  "@daily_observer",
];

export const generateMockFeed = (city: string): FeedItem[] => {
  return Array.from({ length: 15 }).map((_, i) => {
    const isPositive = Math.random() > 0.4;
    const isNeutral = Math.random() > 0.7;
    let sentiment: Sentiment = 'Positive';
    let score = Math.random();
    
    if (isNeutral) {
      sentiment = 'Neutral';
      score = (Math.random() - 0.5) * 0.4;
    } else if (!isPositive) {
      sentiment = 'Negative';
      score = -Math.random();
    }

    return {
      id: Math.random().toString(36).substr(2, 9),
      source: Math.random() > 0.3 ? 'Twitter/X' : 'Local News',
      author: AUTHORS[Math.floor(Math.random() * AUTHORS.length)],
      content: `${city}: ${MOCK_MESSAGES[Math.floor(Math.random() * MOCK_MESSAGES.length)]}`,
      timestamp: new Date(Date.now() - Math.random() * 3600000 * 24),
      sentiment,
      sentimentScore: score
    };
  });
};

// Helper to generate consistent seed from string
const getSeededRandom = (str: string, index: number = 0): number => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash = hash & hash;
  }
  // Add index for variation
  const seed = Math.abs(Math.sin(hash + index) * 10000);
  return seed - Math.floor(seed);
};

export const getInitialCityVibes = (): CityVibe[] => {
  return Object.entries(CITIES).map(([name, data]) => {
    // Generate consistent base scores for each city
    const vibeScore = 55 + getSeededRandom(name, 0) * 35; // 55-90
    const sentimentComponent = 60 + getSeededRandom(name, 1) * 30; // 60-90
    const activityComponent = 50 + getSeededRandom(name, 2) * 40; // 50-90
    
    return {
      id: name.toLowerCase().replace(' ', '-'),
      name,
      vibeScore,
      sentimentComponent,
      activityComponent,
      safetyComponent: data.safety,
      coordinates: data.coords,
      state: data.state,
      trend: Array.from({ length: 24 }).map((_, i) => 
        vibeScore + Math.sin(i / 3 + getSeededRandom(name, 3)) * 8
      )
    };
  });
};

export const simulateCityUpdate = (city: CityVibe): CityVibe => {
  // Much smaller, more realistic changes (±0.5 to ±2 points)
  const vibeChange = (Math.random() - 0.5) * 2;
  const sentimentChange = (Math.random() - 0.5) * 1.5;
  const activityChange = (Math.random() - 0.5) * 1.5;
  
  const newVibe = Math.max(0, Math.min(100, city.vibeScore + vibeChange));
  const newSentiment = Math.max(0, Math.min(100, city.sentimentComponent + sentimentChange));
  const newActivity = Math.max(0, Math.min(100, city.activityComponent + activityChange));
  
  return {
    ...city,
    vibeScore: newVibe,
    sentimentComponent: newSentiment,
    activityComponent: newActivity,
    trend: [...city.trend.slice(1), newVibe]
  };
};

// Generate vibe data for any searched location
export const generateVibeForLocation = (name: string, coordinates: [number, number], state?: string): CityVibe => {
  // Use coordinate-based seed for consistency (same location = same scores)
  const latSeed = Math.abs(Math.sin(coordinates[0] * 43758.5453));
  const lngSeed = Math.abs(Math.cos(coordinates[1] * 43758.5453));
  const combinedSeed = (latSeed + lngSeed) / 2;
  
  // Generate consistent scores based on coordinates (55-90 range)
  const baseVibe = 55 + combinedSeed * 35;
  const sentiment = 60 + Math.abs(Math.sin(coordinates[0] * 2)) * 30;
  const activity = 50 + Math.abs(Math.cos(coordinates[1] * 2)) * 40;
  const safety = 60 + Math.abs(Math.sin(coordinates[0] * coordinates[1])) * 35;
  
  return {
    id: `search-${name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
    name,
    vibeScore: baseVibe,
    sentimentComponent: sentiment,
    activityComponent: activity,
    safetyComponent: safety,
    coordinates,
    state,
    // Generate smooth trend line based on base score
    trend: Array.from({ length: 24 }).map((_, i) => baseVibe + Math.sin(i / 3 + combinedSeed) * 8)
  };
};
