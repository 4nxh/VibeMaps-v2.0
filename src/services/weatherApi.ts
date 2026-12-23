export interface WeatherData {
  location: {
    name: string;
    region: string;
    country: string;
  };
  current: {
    temp_c: number;
    high_c?: number | null;
    low_c?: number | null;
    temp_f: number;
    is_day: number; // 1 for day, 0 for night
    condition: {
      text: string;
      icon: string;
      code: number;
    };
    wind_kph: number;
    wind_dir: string;
    pressure_mb: number;
    precip_mm: number;
    humidity: number;
    cloud: number;
    feelslike_c: number;
    feelslike_f: number;
    vis_km: number | null;
    uv: number | null;
    gust_kph: number;
  };
  air_quality?: {
    co: number | null;
    no2: number | null;
    o3: number | null;
    so2: number | null;
    pm2_5: number | null;
    pm10: number | null;
    'us-epa-index': number | null;
    'gb-defra-index': number | null;
    us_aqi?: number | null;
  };
}

export interface WeatherApiResponse {
  location: WeatherData['location'];
  current: WeatherData['current'] & {
    air_quality?: WeatherData['air_quality'];
  };
}

export const fetchWeatherData = async (
  name: string, [lat, lon]: [number, number], country: string, signal: AbortSignal
): Promise<WeatherData | null> => {
  const params = new URLSearchParams({ name, country, lat: String(lat), lon: String(lon) });
  try {
    const response = await fetch(`/api/weather?${params}`, { signal });
    if (!response.ok) throw new Error(`Weather API error: ${response.status}`);
    const { location, current }: WeatherApiResponse = await response.json();
    return { location, current, air_quality: current.air_quality };
  } catch (error) {
    if (!signal.aborted) console.error('Error fetching weather data:', error);
    return null;
  }
};
