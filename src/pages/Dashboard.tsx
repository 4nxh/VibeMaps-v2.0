import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Drawer } from 'vaul';
import { snappySpring } from '../lib/springs';
import { MagnifyingGlass as Search, X, CircleNotch as Loader2, MapPin, NavigationArrow, MapTrifold, ListBullets } from '@phosphor-icons/react';
import CyberMap from '../components/CyberMap';
import FeedPanel from '../components/FeedPanel';
import { nearby, categories, colors, Landmark, VibeFilter } from '../lib/vibes';
import { fetchWeatherData } from '../services/weatherApi';
import './Dashboard.css';
import GlobalRanking from '../components/GlobalRanking';
import WeatherCard from '../components/WeatherCard';
import SentimentAnalyzerCard from '../components/SentimentAnalyzerCard';
import { getInitialCityVibes, simulateCityUpdate, generateVibeForLocation } from '../services/mockData';
import { fetchNewsForState } from '../services/newsApi';
import { resolveNewsPlace } from '../services/stateNews';
import { CityVibe } from '../types/vibe';


type NavItem = 'map' | 'rankings';

const usePhone = () => {
  const [phone, set] = useState(() => matchMedia('(max-width: 767px)').matches);
  useEffect(() => {
    const q = matchMedia('(max-width: 767px)');
    const on = () => set(q.matches);
    q.addEventListener('change', on);
    return () => q.removeEventListener('change', on);
  }, []);
  return phone;
};

interface GeocodingResult {
  id: string;
  place_name: string;
  center: [number, number];
  place_type: string[];
  text: string;
  context?: { id: string; text: string }[];
}

const Dashboard: React.FC = () => {
  // Load cities from localStorage or use initial cities
  const [cities, setCities] = useState<CityVibe[]>(() => {
    const saved = localStorage.getItem('vibemaps-cities');
    const version = localStorage.getItem('vibemaps-version');
    const currentVersion = '2.0'; // Increment this when default cities change
    
    // If version changed, reset to new defaults
    if (version !== currentVersion) {
      localStorage.setItem('vibemaps-version', currentVersion);
      return getInitialCityVibes();
    }
    
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return getInitialCityVibes();
      }
    }
    return getInitialCityVibes();
  });
  
  const [selectedCityId, setSelectedCityId] = useState<string>(() => {
    const saved = localStorage.getItem('vibemaps-selected-city');
    return saved || cities[0]?.id;
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  // Embedded Mapbox token - no user input needed
  const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN || '';
  const [activeNav, setActiveNav] = useState<NavItem>('map');
  const [geocodingResults, setGeocodingResults] = useState<GeocodingResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const [inspected, inspect] = useState<Landmark>();
  const [recenter, setRecenter] = useState(0);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const panel = useRef<HTMLDivElement>(null);
  const phone = usePhone();
  const [snap, setSnap] = useState<number | string | null>(.28);
  useEffect(() => { document.documentElement.style.setProperty('--sheet', String(snap)); }, [snap]);
  const [activeVibe, setActiveVibe] = useState<VibeFilter>('All');

  const selectedCity = cities.find(c => c.id === selectedCityId) || cities[0];
  const place = resolveNewsPlace(selectedCity.name, selectedCity.state);
  const points = nearby(selectedCity);
  const target = inspected || selectedCity;
  const {data:weather, isPending, refetch:retryWeather} = useQuery({
    queryKey:['weather', target.name, target.coordinates, place.country],
    queryFn:({signal}) => fetchWeatherData(target.name, target.coordinates, place.country, signal),
    staleTime: 1_800_000,
    refetchInterval: 1_800_000,
    refetchOnWindowFocus:false,
  });
  const { data: feed = [], isFetching: isUpdating, isError, refetch } = useQuery({
    queryKey: ['news', place.query, place.country],
    queryFn: ({ signal }) => fetchNewsForState(place.query, place.country, signal),
    refetchInterval: 300_000,
    refetchOnWindowFocus: false,
    retry: false,
  });

  // The experimental rankings change independently of network activity.
  useEffect(() => {
    const timer = window.setInterval(() => {
      setCities(prev => prev.map(c => c.id === selectedCityId ? simulateCityUpdate(c) : c));
    }, 300_000);
    return () => window.clearInterval(timer);
  }, [selectedCityId]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!searchRef.current?.contains(event.target as Node)) {
        setIsSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectCity = useCallback((id: string) => {
    setSelectedCityId(id);
    inspect(undefined);
    setLocationError('');
    setRecenter(n => n + 1);
    setActiveVibe('All');
    setSearchQuery('');
    setIsSearchFocused(false);
    setActiveNav('map');
  }, []);

  useEffect(() => {
    setGeocodingResults([]);
    const query = searchQuery.trim();
    if (!query || !mapboxToken || !isSearchFocused) {
      setIsSearching(false);
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    setIsSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${mapboxToken}&types=place,locality,neighborhood,address&limit=10`,
          { signal }
        );
        if (!response.ok) throw new Error('Place search failed');
        const data = await response.json();
        if (!signal.aborted) setGeocodingResults(data.features || []);
      } catch (error) {
        if (!signal.aborted) console.error('Geocoding error:', error);
      } finally {
        if (!signal.aborted) setIsSearching(false);
      }
    }, 300);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, mapboxToken, isSearchFocused]);

  const filteredCities = cities.filter(city => 
    city.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectLocation = (coordinates: [number, number], name: string, fullName: string, featureId: string) => {
    const location = resolveNewsPlace(name, fullName);
    const state = location.country === 'India' ? location.label : fullName;
    // Legacy saved places have no Mapbox ID. Match those by name and region.
    const id = `mapbox-${featureId}`;
    const existing = cities.find(c => c.id === id || (
      !c.id.startsWith('mapbox-') && c.name.toLowerCase() === name.toLowerCase() && c.state === state
    ));
    if (!existing) {
      const city = generateVibeForLocation(name, coordinates, state);
      setCities(prev => [...prev, { ...city, id }]);
    }
    handleSelectCity(existing?.id ?? id);
  };

  const handleLocationSelect = (location: GeocodingResult) => {
    const [lng, lat] = location.center;
    selectLocation([lat, lng], location.text || location.place_name, location.place_name, location.id);
  };

  const handleRemoveCity = (cityId: string) => {
    // Don't allow removing the last city
    if (cities.length <= 1) return;
    
    // If removing selected city, select another one
    if (selectedCityId === cityId) {
      const remainingCity = cities.find(c => c.id !== cityId);
      if (remainingCity) {
        inspect(undefined);
        setSelectedCityId(remainingCity.id);
        setActiveVibe('All');
      }
    }
    
    // Remove city from list
    setCities(prev => prev.filter(c => c.id !== cityId));
  };

  // Save cities to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('vibemaps-cities', JSON.stringify(cities));
  }, [cities]);

  // Save selected city to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('vibemaps-selected-city', selectedCityId);
  }, [selectedCityId]);

  // The sheet is non-modal, so keep the map and controls visible to screen readers.
  const workspace = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = workspace.current!;
    const clear = () => { if (el.hasAttribute('aria-hidden')) el.removeAttribute('aria-hidden'); };
    const observer = new MutationObserver(clear);
    observer.observe(el, {attributeFilter:['aria-hidden']});
    const timer = window.setTimeout(clear, 100);
    return () => { observer.disconnect(); window.clearTimeout(timer); };
  }, [phone]);

  const goNav = (id: NavItem) => {
    setActiveNav(id);
    setIsSearchFocused(false);
    if (id === 'map') setRecenter(n => n + 1);
    else if (snap === .28) setSnap(.55);
  };
  const locate = () => {
    setIsSearchFocused(false);
    setLocationError('');
    const fail = () => {
      setLocating(false);
      setLocationError('Location unavailable. Search for a place instead.');
    };
    if (!navigator.geolocation || !mapboxToken) return fail();
    setLocating(true);
    navigator.geolocation.getCurrentPosition(async ({coords}) => {
      try {
        // Only resolve the approximate city. Save its center, not the device position.
        const query = coords.longitude.toFixed(2) + ',' + coords.latitude.toFixed(2);
        const response = await fetch(`https://api.mapbox.com/geocoding/v5/mapbox.places/${query}.json?access_token=${mapboxToken}&types=place&limit=1`);
        const feature = (await response.json()).features?.[0];
        if (!feature) return fail();
        setLocating(false);
        handleLocationSelect(feature);
      } catch { fail(); }
    }, fail, {timeout:10000, maximumAge:60000});
  };

  useEffect(() => { panel.current?.scrollTo(0,0); }, [target.coordinates, activeNav, activeVibe]);

  const liveVibes = new Set(feed.map(item => item.category).filter(cat => cat && cat !== 'General'));
  const visible = activeVibe === 'All' ? feed : feed.filter(item => item.category === activeVibe);
  // The city badge reflects the most common topic in this regional feed.
  const popular = categories.filter(cat => liveVibes.has(cat)).sort((a,b) =>
    feed.filter(item => item.category === b).length - feed.filter(item => item.category === a).length
  )[0] || 'General';
  const searchBox = (
    <div ref={searchRef} className="vm-search" role="search">
      <div className="vm-search-field">
        {isSearching ? <Loader2 size={19} className="animate-spin"/> : <Search size={19} weight="bold"/>}
        <input type="search" placeholder="Search places" aria-label="Search places"
          value={searchQuery} onChange={e => { setSearchQuery(e.target.value); setIsSearchFocused(true); }}
          onFocus={() => { setIsSearchFocused(true); setLocationError(''); }}
          onClick={() => setIsSearchFocused(true)}
          onKeyDown={e => {
            if (e.key === 'Escape') { setSearchQuery(''); setIsSearchFocused(false); }
            if (e.key === 'Enter' && searchQuery.trim()) {
              if (filteredCities[0]) handleSelectCity(filteredCities[0].id);
              else if (geocodingResults[0]) handleLocationSelect(geocodingResults[0]);
            }
          }} />
        {searchQuery && <button aria-label="Clear search" onClick={() => setSearchQuery('')}><X size={16}/></button>}
        <button className="vm-tile" aria-label="Locate me" title="Locate me" disabled={locating} onClick={locate}>
          {locating ? <Loader2 className="animate-spin" size={18}/> : <NavigationArrow size={18} weight="fill"/>}
        </button>
      </div>
      {locationError && <p role="alert" className="vm-search-error">{locationError}</p>}
      <AnimatePresence>{isSearchFocused && (searchQuery || cities.length > 0) && (
        <motion.div initial={{ opacity: 0, scale: .97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .97 }} transition={snappySpring}
          className="absolute top-full left-0 right-0 mt-2 z-[100] overflow-hidden rounded-[20px] glass-surface vm-results shadow-2xl">
          <div className="max-h-[min(60dvh,380px)] overflow-y-auto custom-scrollbar py-1.5">
            {filteredCities.length > 0 && <>
              <p className="px-4 pt-2 pb-1 text-[12px] font-semibold text-white/50">Saved places</p>
              {filteredCities.map(city => (
                <button key={city.id} onClick={() => handleSelectCity(city.id)} className="press w-full h-14 px-4 text-left flex items-center gap-3 hover:bg-white/[.06]">
                  <span className="flex-1 min-w-0">
                    <span className="block text-[15px] leading-5 font-semibold truncate">{city.name}</span>
                    <span className="block text-[12px] leading-4 text-white/50 truncate">{city.state || ''}</span>
                  </span>
                </button>))}
            </>}
            {geocodingResults.length > 0 && <>
              <p className="px-4 pt-3 pb-1 text-[12px] font-semibold text-white/50">Results</p>
              {geocodingResults.map(location => (
                <button key={location.id} onClick={() => handleLocationSelect(location)} className="press w-full h-14 px-4 text-left flex items-center gap-3 hover:bg-white/[.06]">
                  <span className="solid-icon w-9 h-9 !rounded-[11px]" style={{ background: '#0a84ff' }}><MapPin size={17} weight="fill" /></span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-[15px] leading-5 font-semibold truncate">{location.text}</span>
                    <span className="block text-[12px] leading-4 text-white/50 truncate">{location.place_name}</span>
                  </span>
                </button>))}
            </>}
            {searchQuery && !isSearching && filteredCities.length === 0 && geocodingResults.length === 0 && (
              <p className="px-4 py-6 text-center text-sm text-white/55">No locations found</p>)}
          </div>
        </motion.div>)}
      </AnimatePresence>
    </div>
  );

  const tabs = (
    <nav className="vm-tabs" aria-label="Primary navigation">
      {([['map', 'Map', MapTrifold], ['rankings', 'Places', ListBullets]] as const).map(([id, label, I]) =>
        <button key={id} aria-current={activeNav === id ? 'page' : undefined} onClick={() => goNav(id)}>
          {activeNav === id && <motion.span layoutId="tab" className="vm-pill" transition={snappySpring}/>}
          <I size={22} weight="fill"/><span>{label}</span>
        </button>)}
    </nav>
  );
  const chips = (
    <div className="vm-chips no-scrollbar" role="group" aria-label="Filter by vibe">
      {(['All', ...categories] as VibeFilter[]).filter(c => c !== 'General' || feed.some(item => item.category === c)).map(c =>
        <button type="button" key={c} aria-pressed={activeVibe === c} onClick={() => { setActiveVibe(c); setActiveNav('map'); }}>
          {activeVibe === c && <motion.span layoutId="chip" className="vm-pill" transition={snappySpring}/>}
          {c !== 'All' && <i style={{background:colors[c]}}/>}<span>{c}</span>
        </button>)}
    </div>
  );
  const content = activeNav === 'map' ? <>
    <WeatherCard name={target.name} region={inspected ? selectedCity.name : place.label === selectedCity.name ? place.country : place.label}
      category={inspected?.category || popular} weather={weather} pending={isPending} onRetry={() => retryWeather()} />
    <SentimentAnalyzerCard items={feed} location={selectedCity.name} region={place.label} isLoading={isUpdating} />
    <FeedPanel items={visible} region={place.label} isLoading={isUpdating} hasError={isError}
      onRetry={() => refetch()} onClear={activeVibe === 'All' ? undefined : () => setActiveVibe('All')}/>
  </> : <GlobalRanking cities={cities} onCitySelect={handleSelectCity} selectedCityId={selectedCity.id} onRemoveCity={handleRemoveCity}/>;

  return (
    <div className="vm-workspace" ref={workspace}>
      <main className="vm-map" aria-label="Vibe map">
        <CyberMap cities={cities} city={selectedCity} category={popular} selected={inspected} points={points}
          temperature={weather?.current.temp_c} onSelectCity={handleSelectCity} onInspect={point => {
            inspect(point); setActiveNav('map'); setActiveVibe('All');
          }} mapboxToken={mapboxToken} onMapClick={selectLocation} recenter={recenter}/>
      </main>
      <header className="vm-overlay">{phone && searchBox}{chips}</header>
      {phone ? <>
        <Drawer.Root open modal={false} dismissible={false} snapPoints={[.28, .55, .92]} activeSnapPoint={snap} setActiveSnapPoint={setSnap}>
          <Drawer.Portal>
            <Drawer.Content className="vm-sheet glass-surface" aria-describedby={undefined} onOpenAutoFocus={e => e.preventDefault()}>
              <Drawer.Title className="sr-only">Area weather and news</Drawer.Title>
              <Drawer.Handle />
              <div className="vm-scroll no-scrollbar" ref={panel} style={{height:`calc(${snap} * 100dvh - 108px)`}}>{content}</div>
            </Drawer.Content>
          </Drawer.Portal>
        </Drawer.Root>
        <div className="vm-tabbar glass-surface">{tabs}</div>
      </> : <aside className="vm-sidebar glass-surface" aria-label="Search, places, weather and news">
        {searchBox}{tabs}
        <div className="vm-scroll no-scrollbar" ref={panel}>{content}</div>
      </aside>}
    </div>
  );
};

export default Dashboard;
