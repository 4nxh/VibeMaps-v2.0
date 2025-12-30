import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Cloud, Wind, Droplets, Eye, Gauge, Sun, AlertTriangle, Loader2 } from 'lucide-react';
import { fetchWeatherData, getAQICategory, WeatherData } from '../services/weatherApi';
import { getWeatherIcon, isDayTime } from '../services/weatherIconMapper';

interface WeatherCardProps {
  cityName: string;
  apiKey: string;
}

const WeatherCard: React.FC<WeatherCardProps> = ({ cityName, apiKey }) => {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadWeather = async () => {
      setIsLoading(true);
      setError(null);
      
      const data = await fetchWeatherData(cityName, apiKey);
      
      if (data) {
        setWeather(data);
      } else {
        setError('Unable to fetch weather data');
      }
      
      setIsLoading(false);
    };

    if (cityName && apiKey) {
      loadWeather();
    }
  }, [cityName, apiKey]);

  if (isLoading) {
    return (
      <div className="rounded-xl border border-cyber-border bg-card p-6 shadow-2xl flex items-center justify-center h-[200px]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={32} className="text-primary animate-spin" />
          <span className="text-xs font-mono text-cyber-muted uppercase">Loading Weather...</span>
        </div>
      </div>
    );
  }

  if (error || !weather) {
    return (
      <div className="rounded-xl border border-cyber-border bg-card p-6 shadow-2xl flex items-center justify-center h-[200px]">
        <div className="flex flex-col items-center gap-2 text-center">
          <AlertTriangle size={32} className="text-destructive" />
          <span className="text-xs font-mono text-cyber-muted uppercase">{error || 'Weather data unavailable'}</span>
        </div>
      </div>
    );
  }

  const aqiInfo = weather.air_quality 
    ? getAQICategory(weather.air_quality['us-epa-index']) 
    : null;

  // Determine if it's day or night
  const isDay = weather.current.is_day === 1;
  const iconPath = getWeatherIcon(weather.current.condition.code, isDay);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-cyber-border bg-card shadow-2xl overflow-hidden"
    >
      {/* Header */}
      <div className="p-4 border-b border-cyber-border bg-secondary/50">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-black uppercase tracking-widest text-foreground">
              Weather & Air Quality
            </h3>
            <p className="text-[9px] font-mono text-cyber-muted mt-1">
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
      <div className="p-6">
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
                className="text-5xl font-black text-foreground"
              >
                {Math.round(weather.current.temp_c)}°
              </motion.div>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="text-xs text-cyber-muted uppercase font-mono mt-1"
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
            <div className="text-sm font-bold text-primary uppercase">
              {weather.current.condition.text}
            </div>
          </motion.div>
        </div>

        {/* Weather Stats Grid */}
        <div className="grid grid-cols-3 gap-3 mb-4">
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

        {/* Air Quality Index */}
        {aqiInfo && weather.air_quality && (
          <div className="mt-4 p-4 rounded-lg border border-cyber-border bg-secondary/20">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle size={14} className="text-primary" />
                <span className="text-[10px] font-black uppercase tracking-widest text-foreground">
                  Air Quality Index
                </span>
              </div>
              <div 
                className="px-2 py-1 rounded text-[9px] font-black uppercase"
                style={{ 
                  backgroundColor: `${aqiInfo.color}22`,
                  color: aqiInfo.color,
                  border: `1px solid ${aqiInfo.color}44`
                }}
              >
                {aqiInfo.label}
              </div>
            </div>
            
            <p className="text-[9px] text-cyber-muted mb-3">{aqiInfo.description}</p>

            {/* AQI Components */}
            <div className="grid grid-cols-3 gap-2">
              <AQIStat label="PM2.5" value={weather.air_quality.pm2_5.toFixed(1)} unit="μg/m³" />
              <AQIStat label="PM10" value={weather.air_quality.pm10.toFixed(1)} unit="μg/m³" />
              <AQIStat label="O₃" value={weather.air_quality.o3.toFixed(1)} unit="μg/m³" />
            </div>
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
  <div className="flex flex-col items-center p-2 rounded bg-secondary/20 border border-cyber-border/50">
    <div className="text-primary mb-1">{icon}</div>
    <div className="text-[9px] text-cyber-muted uppercase font-mono mb-1">{label}</div>
    <div className="text-xs font-bold text-foreground">{value}</div>
    {sublabel && <div className="text-[8px] text-cyber-muted">{sublabel}</div>}
  </div>
);

const AQIStat: React.FC<{ label: string; value: string; unit: string }> = ({ label, value, unit }) => (
  <div className="flex flex-col items-center p-2 rounded bg-background/50">
    <div className="text-[8px] text-cyber-muted uppercase font-mono mb-1">{label}</div>
    <div className="text-xs font-bold text-primary">{value}</div>
    <div className="text-[7px] text-cyber-muted">{unit}</div>
  </div>
);

export default WeatherCard;
