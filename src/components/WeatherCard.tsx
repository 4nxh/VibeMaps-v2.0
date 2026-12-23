import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Cloud, Wind, Droplets, Eye, Gauge, Sun, AlertTriangle, Loader2 } from 'lucide-react';
import { fetchWeatherData, WeatherData } from '../services/weatherApi';
import { getWeatherIcon, isDayTime } from '../services/weatherIconMapper';

interface WeatherCardProps {
  cityName: string;
}

const WeatherCard: React.FC<WeatherCardProps> = ({ cityName }) => {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadWeather = async () => {
      setIsLoading(true);
      setError(null);
      
      const data = await fetchWeatherData(cityName);
      
      if (data) {
        setWeather(data);
      } else {
        setError('Unable to fetch weather data');
      }
      
      setIsLoading(false);
    };

    if (cityName) {
      loadWeather();
    }
  }, [cityName]);

  if (isLoading) {
    return (
      <div className="squircle bg-white/[.04] border border-white/10 p-6 flex items-center justify-center h-[180px]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={32} className="text-primary animate-spin" />
          <span className="text-xs font-mono text-cyber-muted uppercase">Loading Weather...</span>
        </div>
      </div>
    );
  }

  if (error || !weather) {
    return (
      <div className="squircle bg-white/[.04] border border-white/10 p-6 flex items-center justify-center h-[180px]">
        <div className="flex flex-col items-center gap-2 text-center">
          <AlertTriangle size={32} className="text-destructive" />
          <span className="text-xs font-mono text-cyber-muted uppercase">{error || 'Weather data unavailable'}</span>
        </div>
      </div>
    );
  }

  const aqi = weather.air_quality?.us_aqi;
  const aqiColor = aqi == null ? '#999999'
    : aqi <= 50 ? '#00E400'
    : aqi <= 100 ? '#FFFF00'
    : aqi <= 150 ? '#FF7E00'
    : aqi <= 200 ? '#FF0000'
    : aqi <= 300 ? '#BF5AF2'
    : '#FF375F';

  // Determine if it's day or night
  const isDay = weather.current.is_day === 1;
  const iconPath = getWeatherIcon(weather.current.condition.code, isDay);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="squircle text-white bg-gradient-to-br from-[#123a6d] via-[#101a2e] to-[#2a1a3e] border border-white/15 overflow-hidden shadow-2xl"
    >
      {/* Header */}
      <div className="px-5 pt-5 pb-1">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-[19px] font-bold tracking-tight">
              Weather
            </h3>
            <p className="text-[13px] text-white/75 mt-0.5">
              {weather.location.name}, {weather.location.country}
              <span className={`ml-2 px-2 py-0.5 rounded text-[8px] font-bold ${isDay ? 'bg-yellow-500/20 text-yellow-400' : 'bg-blue-500/20 text-blue-400'}`}>
                {isDay ? '☀️ DAY' : '🌙 NIGHT'}
              </span>
            </p>
          </div>
          <Cloud size={20} className="text-primary" />
        </div>
      </div>

      {/* Main Weather Display */}
      <div className="px-5 pb-5 pt-2">
        <div className="flex items-start justify-between mb-6">
          {/* Temperature */}
          <div className="flex items-center gap-4">
            {/* Custom Animated Weather Icon */}
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 200, damping: 15 }}
              className="relative"
            >
              <img 
                src={iconPath}
                alt={weather.current.condition.text}
                className="w-20 h-20 drop-shadow-lg"
                style={{
                  filter: 'drop-shadow(0 0 10px rgba(0, 255, 153, 0.3))'
                }}
              />
            </motion.div>
            <div>
              <motion.div 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="text-6xl font-bold tracking-tight"
              >
                {Math.round(weather.current.temp_c)}°
              </motion.div>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="text-[13px] text-white/75 mt-1"
              >
                Feels like {Math.round(weather.current.feelslike_c)}°C
              </motion.div>
            </div>
          </div>

          {/* Condition */}
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-right"
          >
            <div className="text-[15px] font-semibold text-white/90">
              {weather.current.condition.text}
            </div>
          </motion.div>
        </div>

        {/* Weather Stats Grid */}
        <div className="grid grid-cols-3 gap-2.5 mb-3">
          <WeatherStat
            icon={<Wind size={14} />}
            label="Wind"
            value={`${Math.round(weather.current.wind_kph)} km/h`}
            sublabel={weather.current.wind_dir}
          />
          <WeatherStat
            icon={<Droplets size={14} />}
            label="Humidity"
            value={`${weather.current.humidity}%`}
          />
          <WeatherStat
            icon={<Eye size={14} />}
            label="Visibility"
            value={`${weather.current.vis_km} km`}
          />
          <WeatherStat
            icon={<Gauge size={14} />}
            label="Pressure"
            value={`${weather.current.pressure_mb} mb`}
          />
          <WeatherStat
            icon={<Sun size={14} />}
            label="UV Index"
            value={weather.current.uv.toString()}
          />
          <WeatherStat
            icon={<Cloud size={14} />}
            label="Cloud"
            value={`${weather.current.cloud}%`}
          />
        </div>

        {/* AQI */}
        {aqi != null && (
          <div className="mt-3 flex items-center justify-between px-5 py-4 squircle-sm bg-black/45 border border-white/15">
            <span className="text-[15px] font-bold">🍃 AQI</span>
            <span className="text-4xl font-bold tracking-tight" style={{ color: aqiColor }}>{Math.round(aqi)}</span>
          </div>
        )}
      </div>
    </motion.div>
  );
};

const WeatherStat: React.FC<{ 
  icon: React.ReactNode; 
  label: string; 
  value: string;
  sublabel?: string;
}> = ({ icon, label, value, sublabel }) => (
  <div className="flex flex-col items-center p-3 squircle-sm bg-black/30 border border-white/12 text-white">
    <div className="text-[#64d2ff] mb-1">{icon}</div>
    <div className="text-[11px] text-white/70 mb-0.5">{label}</div>
    <div className="text-[14px] font-bold">{value}</div>
    {sublabel && <div className="text-[8px] text-cyber-muted">{sublabel}</div>}
  </div>
);


export default WeatherCard;
