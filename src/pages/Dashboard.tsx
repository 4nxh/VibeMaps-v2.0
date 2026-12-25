import React, { useState, useEffect, useCallback, useRef, useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, Loader2, MapPin, Map as MapIcon, ArrowLeft, Bell, Settings } from 'lucide-react';
import CyberMap from '../components/CyberMap';
import FeedPanel from '../components/FeedPanel';
import { PlaceInfo } from '../components/PlaceInfo';
import { nearby, categories, colors, Landmark, VibeFilter } from '../lib/vibes';
import { fetchWeatherData } from '../services/weatherApi';
import './Dashboard.css';
import GlobalRanking from '../components/GlobalRanking';
import WeatherCard from '../components/WeatherCard';
import { getInitialCityVibes, simulateCityUpdate, generateVibeForLocation } from '../services/mockData';
import { fetchNewsForState } from '../services/newsApi';
import { resolveNewsPlace } from '../services/stateNews';
import { CityVibe } from '../types/vibe';


type NavItem = 'map' | 'rankings' | 'notifications' | 'settings';

const phoneLayout = window.matchMedia('(max-width: 649px), (max-width: 1023px) and (max-height: 500px) and (orientation: landscape)');
function subscribePhone(update: () => void) {
  phoneLayout.addEventListener('change', update);
  return () => phoneLayout.removeEventListener('change', update);
}

interface GeocodingResult {
  id: string;
  place_name: string;
  center: [number, number];
  place_type: string[];
  text: string;
  context?: { id: string; text: string }[];
}

const Dashboard: React.FC = () => {
  const phone = useSyncExternalStore(subscribePhone, () => phoneLayout.matches);
  const [mapExpanded, setMapExpanded] = useState(false);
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
  const [hasNotifications, setHasNotifications] = useState(true);
  const [geocodingResults, setGeocodingResults] = useState<GeocodingResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const [inspected, inspect] = useState<Landmark>();
  const [recenter, setRecenter] = useState(0);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const panel = useRef<HTMLElement>(null);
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

  const nav: Record<NavItem, string> = {map:'Map', rankings:'Places', notifications:'Notifications', settings:'Settings'};
  const goNav = (id: NavItem) => {
    setActiveNav(id);
    setIsSearchFocused(false);
    if (id === 'notifications') setHasNotifications(false);
    if (id === 'map') setRecenter(n => n + 1);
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
  const initials = selectedCity.name.split(/\s+/).map(word => word[0]).join('').toUpperCase().slice(0,2);
  const searchBox = (
    <div ref={searchRef} className="vm-search" role="search">
      <div className="vm-search-field">
        {isSearching ? <Loader2 size={19} className="animate-spin"/> : <Search size={19}/>}
        <input type="search" placeholder="Search neighborhood, street, or place…" aria-label="Search places"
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
          {locating ? <Loader2 className="animate-spin" size={16}/> : <img src="/vibes/map.svg" alt="" width="16"/>}
        </button>
      </div>
      {locationError && <p role="alert" className="vm-search-error">{locationError}</p>}
      <AnimatePresence>{isSearchFocused && (searchQuery || cities.length > 0) && (
        <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }} transition={{ duration: .15 }}
          className="absolute top-full left-0 right-0 mt-2 z-[100] overflow-hidden rounded-[20px] glass shadow-2xl">
          <div className="max-h-[min(60dvh,380px)] overflow-y-auto custom-scrollbar py-1.5">
            {filteredCities.length > 0 && <>
              <p className="px-4 pt-2 pb-1 text-[12px] font-semibold text-white/50">Saved places</p>
              {filteredCities.map(city => (
                <button key={city.id} onClick={() => handleSelectCity(city.id)} className="press w-full h-14 px-4 text-left flex items-center gap-3 hover:bg-white/[.06]">
                  <span className="solid-icon w-9 h-9 !rounded-[11px]" style={{ background: '#30d158' }}><MapPin size={17} /></span>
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
                  <span className="solid-icon w-9 h-9 !rounded-[11px]" style={{ background: '#0a84ff' }}><MapPin size={17} /></span>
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

  const newsPanel = (
    <FeedPanel key={place.query} items={visible} region={place.label} isLoading={isUpdating} hasError={isError}
        placeInfo={<PlaceInfo name={target.name} region={place.label} items={feed} pending={isUpdating} error={isError}/>}
      onRetry={() => refetch()} onClear={activeVibe === 'All' ? undefined : () => setActiveVibe('All')}/>
  );

  return (
    <div className="vm-workspace" data-view={activeNav} data-phone={phone} data-expanded={mapExpanded}>
      <nav className="vm-rail" aria-label="Primary navigation">
        <button className="vm-tile vm-home" aria-label="VibeMaps home" onClick={() => handleSelectCity(selectedCity.id)}>
          <img src="/logo.png" alt="" width="44" height="44"/>
        </button>
        {(Object.keys(nav) as NavItem[]).map(id =>
          <button key={id} aria-label={nav[id]} title={nav[id]} aria-current={activeNav === id ? 'page' : undefined}
            className="vm-tile vm-nav" onClick={() => goNav(id)}>
            <img alt="" width="24" height="24" src={`/vibes/${id}.svg`}/>
            {id === 'notifications' && hasNotifications && feed.length > 0 && <span className="vm-unread"/>}
          </button>
        )}
        <button aria-label={`Center on ${selectedCity.name}`} title={selectedCity.name} className="vm-initials vm-mono"
          onClick={() => handleSelectCity(selectedCity.id)}>{initials}</button>
      </nav>
      <main className="vm-map" aria-label="Vibe map">
        <div id="place-map" hidden={phone && !mapExpanded} className="vm-map-body">
        {(!phone || mapExpanded) && <CyberMap cities={cities} city={selectedCity} category={popular} selected={inspected} points={points}
          temperature={weather?.current.temp_c} onSelectCity={handleSelectCity} onInspect={point => {
            inspect(point); setActiveNav('map'); setActiveVibe('All');
          }} mapboxToken={mapboxToken} onMapClick={selectLocation} recenter={recenter}/>}
        </div>
        <header className="vm-overlay">
          <div className="vm-toolbar">
            {searchBox}
            {phone && <button className="vm-map-toggle" aria-expanded={mapExpanded} aria-controls="place-map"
              onClick={() => setMapExpanded(open => !open)}>
              <MapIcon size={17} aria-hidden="true"/>{mapExpanded ? 'Hide map' : 'Map'}
            </button>}
            <span className="vm-live vm-mono" role="status">
              <i style={{background:isError ? colors.Tense : isUpdating ? colors.Business : colors.Calm}}/>
              {isError ? 'NEWS OFFLINE' : isUpdating ? 'UPDATING' :
                `LIVE · ${liveVibes.size} VIBE${liveVibes.size === 1 ? '' : 'S'} ACTIVE`}
            </span>
          </div>
          <div className="vm-chips no-scrollbar" role="group" aria-label="Filter by vibe">
            {(['All', ...categories] as VibeFilter[]).filter(c => c !== 'General' || feed.some(item => item.category === c)).map(c =>
              <button type="button" key={c} aria-pressed={activeVibe === c}
                onClick={() => { setActiveVibe(c); setActiveNav('map'); }}>
                {c !== 'All' && <i style={{background:colors[c]}}/>}{c}
              </button>
            )}
          </div>
        </header>
      </main>
      <aside className="vm-sidebar no-scrollbar" ref={panel} aria-label="Area weather and news">
        {activeNav === 'map' ? <>
          {phone && newsPanel}
          <WeatherCard name={target.name} region={inspected ? selectedCity.name : place.label === selectedCity.name ? place.country : place.label}
            category={inspected?.category || popular} weather={weather} pending={isPending} onRetry={() => retryWeather()} />
          {!phone && newsPanel}
        </> : <>
          <button className="vm-back" onClick={() => goNav('map')}><ArrowLeft size={18}/> Back to map</button>
          {activeNav === 'rankings' ? <GlobalRanking cities={cities} onCitySelect={handleSelectCity}
            selectedCityId={selectedCity.id} onRemoveCity={handleRemoveCity}/> :
            <section className="vm-message">
              {activeNav === 'notifications' ? <Bell/> : <Settings/>}
              <h2>{nav[activeNav]}</h2>
              {activeNav === 'notifications' ? 'No new notifications. View current news and weather on the map.' :
                'Nothing to configure yet. Search for a place to change the map.'}
            </section>}
        </>}
      </aside>
    </div>
  );
};

export default Dashboard;
