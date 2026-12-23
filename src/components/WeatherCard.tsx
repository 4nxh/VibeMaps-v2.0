import React, { useEffect, useState } from 'react';
import { Wind, Droplets, Eye, Gauge, Sun, Cloud, Loader2 } from 'lucide-react';
import { fetchWeatherData, WeatherData } from '../services/weatherApi';
import { getWeatherIcon } from '../services/weatherIconMapper';

const WeatherCard: React.FC<{ cityName: string }> = ({ cityName }) => {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    setIsLoading(true); setError(null);
    fetchWeatherData(cityName).then(data => {
      if (!live) return;
      if (data) setWeather(data); else setError('Weather unavailable');
      setIsLoading(false);
    });
    return () => { live = false; };
  }, [cityName]);

  if (isLoading) return (
    <section className="px-5 py-6 border-b hairline flex items-center gap-3 text-white/50">
      <Loader2 size={18} className="animate-spin text-[#0a84ff]" /><span className="text-sm">Loading weather</span>
    </section>
  );
  if (error || !weather) return (
    <section className="px-5 py-6 border-b hairline"><p className="text-sm text-white/50">{error || 'Weather unavailable'}</p></section>
  );

  const aqi = weather.air_quality?.us_aqi;
  const aqiColor = aqi == null ? '#aeaeb2' : aqi <= 50 ? '#30d158' : aqi <= 100 ? '#ffd60a' : aqi <= 150 ? '#ff9f0a' : aqi <= 200 ? '#ff453a' : aqi <= 300 ? '#bf5af2' : '#ff375f';
  const isDay = weather.current.is_day === 1;
  const iconPath = getWeatherIcon(weather.current.condition.code, isDay);
  const stats = [
    { icon: <Wind size={15} />, label: 'Wind', value: `${Math.round(weather.current.wind_kph)} km/h ${weather.current.wind_dir}` },
    { icon: <Droplets size={15} />, label: 'Humidity', value: `${weather.current.humidity}%` },
    { icon: <Eye size={15} />, label: 'Visibility', value: `${weather.current.vis_km} km` },
    { icon: <Gauge size={15} />, label: 'Pressure', value: `${weather.current.pressure_mb} mb` },
    { icon: <Sun size={15} />, label: 'UV index', value: `${weather.current.uv}` },
    { icon: <Cloud size={15} />, label: 'Cloud cover', value: `${weather.current.cloud}%` },
  ];

  return (
    <section className="px-5 pt-5 pb-4 border-b hairline" aria-label="Weather">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-[22px] leading-7 font-semibold tracking-tight truncate">{weather.location.name}</h2>
          <p className="text-[13px] text-white/50 truncate">{weather.location.country}</p>
          <div className="mt-2 flex items-end gap-3">
            <span className="text-[56px] leading-none font-extralight tracking-tight">{Math.round(weather.current.temp_c)}°</span>
            <span className="pb-1.5 text-sm text-white/70">{weather.current.condition.text}<br />Feels like {Math.round(weather.current.feelslike_c)}°</span>
          </div>
        </div>
        <img src={iconPath} alt={weather.current.condition.text} className="w-16 h-16 shrink-0" />
      </div>

      {aqi != null && (
        <div className="mt-4 flex items-center justify-between rounded-xl bg-white/[.05] px-4 py-3">
          <span className="text-sm font-medium text-white/70">Air quality</span>
          <span className="text-sm text-white/50">AQI <span className="ml-1 text-[22px] leading-none font-semibold" style={{ color: aqiColor }}>{Math.round(aqi)}</span></span>
        </div>
      )}

      <div className="mt-3 grid grid-cols-3 gap-2">
        {stats.map(s => (
          <div key={s.label} className="rounded-xl bg-white/[.05] px-3 py-2.5 min-w-0">
            <div className="flex items-center gap-1.5 text-white/45">{s.icon}<span className="text-[11px] font-medium uppercase tracking-wide truncate">{s.label}</span></div>
            <p className="mt-1 text-[15px] font-medium truncate">{s.value}</p>
          </div>
        ))}
      </div>
    </section>
  );
};
export default WeatherCard;
