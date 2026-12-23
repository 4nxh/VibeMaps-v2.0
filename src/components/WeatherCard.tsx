import React, { useEffect, useState } from 'react';
import { Wind, Droplets, Eye, Gauge, Sun, Cloud, Loader2, Leaf, MapPin, Moon } from 'lucide-react';
import { fetchWeatherData, WeatherData } from '../services/weatherApi';
import type { CityVibe } from '../types/vibe';
import { getWeatherIcon } from '../services/weatherIconMapper';

const WeatherCard: React.FC<{ city: CityVibe; country: string }> = ({ city, country }) => {
  const { name, coordinates } = city;
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true); setError(null);
    fetchWeatherData(name, coordinates, country, controller.signal).then(data => {
      if (controller.signal.aborted) return;
      if (data) setWeather(data); else setError('Weather unavailable');
      setIsLoading(false);
    });
    return () => controller.abort();
  }, [name, coordinates, country]);

  if (isLoading) return (
    <section className="px-4 pt-4" aria-label="Weather">
      <div className="h-[168px] rounded-[22px] glass flex items-center justify-center gap-3 text-white/60">
        <Loader2 size={18} className="animate-spin text-[#64d2ff]" /><span className="text-sm font-medium">Loading weather</span>
      </div>
    </section>
  );
  if (error || !weather) return (
    <section className="px-4 pt-4" aria-label="Weather">
      <div className="h-[168px] rounded-[22px] glass flex items-center justify-center px-5 text-center">
        <p className="text-sm text-white/60">{error || 'Weather unavailable'}</p>
      </div>
    </section>
  );

  const aqi = weather.air_quality?.us_aqi;
  const aqiInfo = aqi == null ? null
    : aqi <= 50 ? { label: 'Good', color: '#30d158' }
    : aqi <= 100 ? { label: 'Moderate', color: '#ffd60a' }
    : aqi <= 150 ? { label: 'Sensitive', color: '#ff9f0a' }
    : aqi <= 200 ? { label: 'Unhealthy', color: '#ff453a' }
    : aqi <= 300 ? { label: 'Very unhealthy', color: '#bf5af2' }
    : { label: 'Hazardous', color: '#ff375f' };
  const isDay = weather.current.is_day === 1;
  const iconPath = getWeatherIcon(weather.current.condition.code, isDay);
  const stats = [
    { icon: <Wind size={15} />, label: 'Wind', color: '#0a84ff', value: `${Math.round(weather.current.wind_kph)} km/h ${weather.current.wind_dir}` },
    { icon: <Droplets size={15} />, label: 'Humidity', color: '#64d2ff', value: `${weather.current.humidity}%` },
    { icon: <Eye size={15} />, label: 'Visibility', color: '#bf5af2', value: weather.current.vis_km == null ? '—' : `${weather.current.vis_km} km` },
    { icon: <Gauge size={15} />, label: 'Pressure', color: '#ff9f0a', value: `${weather.current.pressure_mb} mb` },
    { icon: <Sun size={15} />, label: 'UV index', color: '#ffd60a', value: weather.current.uv ?? '—' },
    { icon: <Cloud size={15} />, label: 'Cloud cover', color: '#5e8bff', value: `${weather.current.cloud}%` },
  ];

  return (
    <section className="px-4 pt-4" aria-label="Weather">
      {/* Weather + AQI side by side, equal height, shared padding */}
      <div className="grid grid-cols-[1.12fr_.88fr] gap-3 items-stretch">
        <div className="rounded-[22px] p-4 min-w-0 text-white shadow-[0_16px_36px_rgba(0,90,255,.35)]"
          style={{ background: isDay
            ? 'linear-gradient(140deg,#0a5cff 0%,#0090d8 55%,#00b8a9 100%)'
            : 'linear-gradient(140deg,#123a8f 0%,#0a5c8f 55%,#007a7a 100%)' }}>
          <div className="flex items-center gap-1.5 min-w-0">
            <MapPin size={14} className="shrink-0" />
            <h2 className="text-[15px] leading-5 font-semibold truncate">{weather.location.name}</h2>
            <span className="ml-auto shrink-0 inline-flex items-center gap-1 h-6 px-2 rounded-full bg-white/20 text-[11px] font-semibold">
              {isDay ? <Sun size={12} /> : <Moon size={12} />}{isDay ? 'Day' : 'Night'}
            </span>
          </div>
          <p className="mt-0.5 text-[12px] leading-4 text-white/75 truncate">{weather.location.country || 'Current weather'}</p>
          <div className="mt-3 flex items-center flex-wrap gap-2">
            <img src={iconPath} alt={weather.current.condition.text} className="w-11 h-11 shrink-0 drop-shadow-[0_6px_14px_rgba(0,0,0,.35)]" />
            <div className="flex-1 min-w-[74px]">
              <p className="text-[44px] leading-[46px] font-light tracking-tight">{Math.round(weather.current.temp_c)}°</p>
              <p className="text-[13px] leading-4 font-medium">{weather.current.condition.text}</p>
              <p className="text-[12px] leading-4 text-white/75">Feels like {Math.round(weather.current.feelslike_c)}°</p>
            </div>
          </div>
        </div>

        <div className="rounded-[22px] p-4 min-w-0 glass flex flex-col">
          <div className="flex items-center gap-2">
            <span className="solid-icon w-7 h-7" style={{ background: '#30d158' }}><Leaf size={15} /></span>
            <h3 className="text-[13px] leading-4 font-semibold text-white/85">Air quality</h3>
          </div>
          {aqi != null && aqiInfo ? (
            <>
              <div className="mt-3 flex flex-col items-start gap-1 min-w-0">
                <span className="text-[42px] leading-[42px] font-semibold tracking-tight tabular-nums">{Math.round(aqi)}</span>
                <span className="inline-flex items-center gap-1.5 text-[13px] leading-4 font-semibold" style={{ color: aqiInfo.color }}>
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ background: aqiInfo.color }} />{aqiInfo.label}
                </span>
              </div>
              <p className="text-[11px] leading-4 font-semibold text-white/45">AQI</p>
              <div className="relative mt-3 h-2 rounded-full" role="img" aria-label={`AQI ${Math.round(aqi)}, ${aqiInfo.label}`}
                style={{ background: 'linear-gradient(90deg,#30d158 0%,#ffd60a 25%,#ff9f0a 45%,#ff453a 65%,#bf5af2 85%,#ff375f 100%)' }}>
                <span className="absolute top-1/2 w-4 h-4 rounded-full bg-white border-2 border-[#0a1730] shadow"
                  style={{ left: `calc(${Math.min(100, Math.max(0, (aqi / 500) * 100))}% - 8px)`, transform: 'translateY(-50%)' }} />
              </div>
              {weather.air_quality?.pm2_5 != null && (
                <p className="mt-auto pt-3 text-[12px] leading-4 text-white/55">PM2.5 {Math.round(weather.air_quality.pm2_5)} µg/m³</p>
              )}
            </>
          ) : (
            <p className="mt-3 text-sm text-white/55">AQI unavailable here.</p>
          )}
        </div>
      </div>

      {/* Equal stat tiles */}
      <div className="mt-3 grid grid-cols-3 gap-2">
        {stats.map(s => (
          <div key={s.label} className="h-[76px] rounded-[18px] glass px-3 py-2.5 min-w-0 flex flex-col justify-between">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="solid-icon w-6 h-6 !rounded-[8px]" style={{ background: s.color }}>{s.icon}</span>
              <span className="text-[11px] leading-4 font-semibold text-white/60 truncate">{s.label}</span>
            </div>
            <p className="text-[15px] leading-5 font-semibold truncate tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>
    </section>
  );
};
export default WeatherCard;
