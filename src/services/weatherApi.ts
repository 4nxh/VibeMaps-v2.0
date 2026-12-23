export interface WeatherData {
  location: {
    name: string;
    region: string;
    country: string;
  };
  current: {
    temp_c: number;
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
    vis_km: number;
    uv: number;
    gust_kph: number;
  };
  air_quality?: {
    co: number;
    no2: number;
    o3: number;
    so2: number;
    pm2_5: number;
    pm10: number;
    'us-epa-index': number;
    'gb-defra-index': number;
    us_aqi?: number;
  };
}

export interface WeatherApiResponse {
  location: WeatherData['location'];
  current: WeatherData['current'] & {
    air_quality?: WeatherData['air_quality'];
  };
}

export const fetchWeatherData = async (cityName: string): Promise<WeatherData | null> => {

  try {
    // Add country disambiguation for common city names to get the right location
    // WeatherAPI supports format: "city,country" or using coordinates
    let query = cityName;
    
    // Map of ambiguous city names to their primary country
    const cityCountryMap: Record<string, string> = {
      'Delhi': 'India',
      'Mumbai': 'India',
      'Bangalore': 'India',
      'Kolkata': 'India',
      'Chennai': 'India',
      'Hyderabad': 'India',
      'Pune': 'India',
      'Ahmedabad': 'India',
      'Jaipur': 'India',
      'Lucknow': 'India',
      'Paris': 'France',
      'London': 'United Kingdom',
      'Moscow': 'Russia',
      'Tokyo': 'Japan',
      'Beijing': 'China',
      'Sydney': 'Australia',
      'Melbourne': 'Australia',
      'Cairo': 'Egypt',
      'Lagos': 'Nigeria',
      'Lima': 'Peru',
    };
    
    // Check if this city needs country specification
    if (cityCountryMap[cityName]) {
      query = `${cityName},${cityCountryMap[cityName]}`;
    }
    
    // Fetch weather with AQI data
    const url = `/api/weather?q=${encodeURIComponent(query)}`;
    
    console.log(`Fetching weather for: ${query}`);
    
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Weather API error: ${response.status}`);
    }
    
    const data: WeatherApiResponse = await response.json();
    
    return {
      location: data.location,
      current: {
        temp_c: data.current.temp_c,
        temp_f: data.current.temp_f,
        is_day: data.current.is_day,
        condition: data.current.condition,
        wind_kph: data.current.wind_kph,
        wind_dir: data.current.wind_dir,
        pressure_mb: data.current.pressure_mb,
        precip_mm: data.current.precip_mm,
        humidity: data.current.humidity,
        cloud: data.current.cloud,
        feelslike_c: data.current.feelslike_c,
        feelslike_f: data.current.feelslike_f,
        vis_km: data.current.vis_km,
        uv: data.current.uv,
        gust_kph: data.current.gust_kph,
      },
      air_quality: data.current.air_quality,
    };
  } catch (error) {
    console.error('Error fetching weather data:', error);
    return null;
  }
};
