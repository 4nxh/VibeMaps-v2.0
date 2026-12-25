import { useState } from 'react';
import { CaretDown as ChevronDown, CircleNotch as Loader2 } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { snappySpring } from '../lib/springs';
import { WeatherIcon } from '../lib/icons';
import { colors } from '../lib/vibes';
import type { NewsCategory } from '../types/vibe';
import type { WeatherData } from '../services/weatherApi';

interface Props {
  name: string;
  region: string;
  category: NewsCategory;
  weather?: WeatherData | null;
  pending: boolean;
  onRetry: () => void;
}

export default function WeatherCard({ name, region, category, weather, pending, onRetry }: Props) {
  const [open, setOpen] = useState(false);
  const aqi = weather?.air_quality?.us_aqi;
  const quality = aqi == null ? null
    : aqi <= 50 ? ['Good', '#30d158']
    : aqi <= 100 ? ['Moderate', '#ffd60a']
    : aqi <= 150 ? ['Sensitive', '#ff9f0a']
    : aqi <= 200 ? ['Unhealthy', '#ff7269']
    : aqi <= 300 ? ['Very unhealthy', '#d899ff']
    : ['Hazardous', '#ff7190'];
  const current = weather?.current;
  return (
    <section className="vm-weather" aria-label="Weather">
      <header>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="vibe-label" style={{ background:colors[category] }}>{category}</span>
            <span className="vm-label truncate" title={region}>{region}</span>
          </div>
          <h1>{name}</h1>
          {current && <p>{current.condition.text}
            {current.high_c != null && current.low_c != null
              ? ` · H:${Math.round(current.high_c)}° L:${Math.round(current.low_c)}°`
              : ` · Feels like ${Math.round(current.feelslike_c)}°`}</p>}
        </div>
        {current && <div className="vm-temp">
          <WeatherIcon code={current.condition.code} day={current.is_day === 1} />
          <span title="Degrees Celsius" aria-label={`${Math.round(current.temp_c)} degrees Celsius`}>{Math.round(current.temp_c)}°</span>
        </div>}
      </header>
      {current ? <>
        <button type="button" className="vm-readings" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span>Air Quality (AQI)
            <strong style={{color:quality?.[1]}}>{quality ? `${Math.round(aqi)} · ${quality[0]}` : 'AQI unavailable here.'}</strong>
          </span>
          <span>Wind &amp; Humidity
            <strong>{Math.round(current.wind_kph)} km/h {current.wind_dir} · {current.humidity}%</strong>
          </span>
          <ChevronDown size={14} className={open ? 'rotate-180' : ''}/>
        </button>
        <AnimatePresence initial={false}>{open && <motion.div className="overflow-hidden" initial={{height:0,opacity:0}} animate={{height:'auto',opacity:1}} exit={{height:0,opacity:0}} transition={snappySpring}><dl className="vm-details">
          {Object.entries({
            'Feels like': Math.round(current.feelslike_c) + '°C',
            'PM2.5': weather.air_quality?.pm2_5 == null ? '—' : Math.round(weather.air_quality.pm2_5) + ' µg/m³',
            Visibility: current.vis_km == null ? '—' : current.vis_km + ' km',
            Pressure: current.pressure_mb + ' mb',
            'UV index': current.uv ?? '—',
            'Cloud cover': current.cloud + '%'
          }).map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl></motion.div>}</AnimatePresence>
      </> : pending ? <Loader2 className="animate-spin" aria-label="Loading weather" /> :
        <div className="vm-message">Weather unavailable<button onClick={onRetry}>Retry</button></div>}
    </section>
  );
}
