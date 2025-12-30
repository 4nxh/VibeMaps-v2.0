// Maps WeatherAPI condition codes to custom animated weather icons
// WeatherAPI condition codes: https://www.weatherapi.com/docs/weather_conditions.json

export interface WeatherCondition {
  code: number;
  day: string;
  night: string;
  icon: string;
}

// Map WeatherAPI condition codes to our custom animated icons
export const getWeatherIcon = (conditionCode: number, isDay: boolean = true): string => {
  const iconMap: Record<number, { day: string; night: string }> = {
    // Sunny/Clear
    1000: { day: 'clear-day.svg', night: 'clear-night.svg' },
    
    // Partly cloudy
    1003: { day: 'cloudy-1-day.svg', night: 'cloudy-1-night.svg' },
    
    // Cloudy
    1006: { day: 'cloudy-2-day.svg', night: 'cloudy-2-night.svg' },
    
    // Overcast
    1009: { day: 'cloudy-3-day.svg', night: 'cloudy-3-night.svg' },
    
    // Mist
    1030: { day: 'fog-day.svg', night: 'fog-night.svg' },
    
    // Patchy rain possible
    1063: { day: 'rainy-1-day.svg', night: 'rainy-1-night.svg' },
    
    // Patchy snow possible
    1066: { day: 'snowy-1-day.svg', night: 'snowy-1-night.svg' },
    
    // Patchy sleet possible
    1069: { day: 'rain-and-sleet-mix.svg', night: 'rain-and-sleet-mix.svg' },
    
    // Patchy freezing drizzle possible
    1072: { day: 'frost-day.svg', night: 'frost-night.svg' },
    
    // Thundery outbreaks possible
    1087: { day: 'isolated-thunderstorms-day.svg', night: 'isolated-thunderstorms-night.svg' },
    
    // Blowing snow
    1114: { day: 'snowy-3-day.svg', night: 'snowy-3-night.svg' },
    1117: { day: 'snowy-3-day.svg', night: 'snowy-3-night.svg' },
    
    // Blizzard
    1117: { day: 'snowy-3-day.svg', night: 'snowy-3-night.svg' },
    
    // Fog
    1135: { day: 'fog-day.svg', night: 'fog-night.svg' },
    1147: { day: 'fog-day.svg', night: 'fog-night.svg' },
    
    // Patchy light drizzle
    1150: { day: 'rainy-1-day.svg', night: 'rainy-1-night.svg' },
    1153: { day: 'rainy-1-day.svg', night: 'rainy-1-night.svg' },
    
    // Freezing drizzle
    1168: { day: 'frost-day.svg', night: 'frost-night.svg' },
    1171: { day: 'frost-day.svg', night: 'frost-night.svg' },
    
    // Patchy light rain
    1180: { day: 'rainy-1-day.svg', night: 'rainy-1-night.svg' },
    
    // Light rain
    1183: { day: 'rainy-2-day.svg', night: 'rainy-2-night.svg' },
    
    // Moderate rain at times
    1186: { day: 'rainy-2-day.svg', night: 'rainy-2-night.svg' },
    
    // Moderate rain
    1189: { day: 'rainy-2-day.svg', night: 'rainy-2-night.svg' },
    
    // Heavy rain at times
    1192: { day: 'rainy-3-day.svg', night: 'rainy-3-night.svg' },
    
    // Heavy rain
    1195: { day: 'rainy-3-day.svg', night: 'rainy-3-night.svg' },
    
    // Light freezing rain
    1198: { day: 'frost-day.svg', night: 'frost-night.svg' },
    1201: { day: 'frost-day.svg', night: 'frost-night.svg' },
    
    // Light sleet
    1204: { day: 'rain-and-sleet-mix.svg', night: 'rain-and-sleet-mix.svg' },
    1207: { day: 'rain-and-sleet-mix.svg', night: 'rain-and-sleet-mix.svg' },
    
    // Patchy light snow
    1210: { day: 'snowy-1-day.svg', night: 'snowy-1-night.svg' },
    
    // Light snow
    1213: { day: 'snowy-2-day.svg', night: 'snowy-2-night.svg' },
    
    // Patchy moderate snow
    1216: { day: 'snowy-2-day.svg', night: 'snowy-2-night.svg' },
    
    // Moderate snow
    1219: { day: 'snowy-2-day.svg', night: 'snowy-2-night.svg' },
    
    // Patchy heavy snow
    1222: { day: 'snowy-3-day.svg', night: 'snowy-3-night.svg' },
    
    // Heavy snow
    1225: { day: 'snowy-3-day.svg', night: 'snowy-3-night.svg' },
    
    // Ice pellets
    1237: { day: 'hail.svg', night: 'hail.svg' },
    
    // Light rain shower
    1240: { day: 'rainy-2-day.svg', night: 'rainy-2-night.svg' },
    
    // Moderate or heavy rain shower
    1243: { day: 'rainy-3-day.svg', night: 'rainy-3-night.svg' },
    1246: { day: 'rainy-3-day.svg', night: 'rainy-3-night.svg' },
    
    // Light sleet showers
    1249: { day: 'rain-and-sleet-mix.svg', night: 'rain-and-sleet-mix.svg' },
    1252: { day: 'rain-and-sleet-mix.svg', night: 'rain-and-sleet-mix.svg' },
    
    // Light snow showers
    1255: { day: 'snowy-2-day.svg', night: 'snowy-2-night.svg' },
    1258: { day: 'snowy-3-day.svg', night: 'snowy-3-night.svg' },
    
    // Light showers of ice pellets
    1261: { day: 'hail.svg', night: 'hail.svg' },
    1264: { day: 'hail.svg', night: 'hail.svg' },
    
    // Patchy light rain with thunder
    1273: { day: 'scattered-thunderstorms-day.svg', night: 'scattered-thunderstorms-night.svg' },
    
    // Moderate or heavy rain with thunder
    1276: { day: 'thunderstorms.svg', night: 'thunderstorms.svg' },
    
    // Patchy light snow with thunder
    1279: { day: 'scattered-thunderstorms-day.svg', night: 'scattered-thunderstorms-night.svg' },
    
    // Moderate or heavy snow with thunder
    1282: { day: 'severe-thunderstorm.svg', night: 'severe-thunderstorm.svg' },
  };

  const mapping = iconMap[conditionCode] || iconMap[1000]; // Default to clear
  return `/weather-icons/${isDay ? mapping.day : mapping.night}`;
};

// Determine if it's day or night based on condition text from API
export const isDayTime = (conditionText: string): boolean => {
  const lowerText = conditionText.toLowerCase();
  
  // Check if condition explicitly mentions night
  if (lowerText.includes('night')) return false;
  
  // Default to day
  return true;
};
