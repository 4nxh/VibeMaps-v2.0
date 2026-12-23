import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, Loader2 } from 'lucide-react';
import CyberMap from '../components/CyberMap';
import FeedPanel from '../components/FeedPanel';
import GlobalRanking from '../components/GlobalRanking';
import WeatherCard from '../components/WeatherCard';
import { getInitialCityVibes, simulateCityUpdate, generateVibeForLocation } from '../services/mockData';
import { fetchNewsForState } from '../services/newsApi';
import { resolveNewsPlace } from '../services/stateNews';
import { CityVibe, FeedItem } from '../types/vibe';
// parseToken import removed - no longer needed with embedded token

type NavItem = 'map' | 'rankings' | 'notifications' | 'settings';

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
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  // Embedded Mapbox token - no user input needed
  const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN || '';
  // News API key from environment
  const [activeNav, setActiveNav] = useState<NavItem>('map');
  const [hasNotifications, setHasNotifications] = useState(true);
  const [geocodingResults, setGeocodingResults] = useState<GeocodingResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(true);
  const searchRef = useRef<HTMLDivElement>(null);

  const selectedCity = cities.find(c => c.id === selectedCityId) || cities[0];
  const [newsState, setNewsState] = useState<string>(() =>
    resolveNewsPlace(selectedCity.name, selectedCity.state).label);

  const refreshCityData = useCallback(async (cityName: string, replaceAll: boolean = false, stateHint?: string) => {
    setIsUpdating(true);
    
    try {
      // Fetch state level news for the selected city
      const place = resolveNewsPlace(cityName, stateHint);
      setNewsState(place.label);
      const newsArticles = await fetchNewsForState(place.query, place.country);
      
      const newFeedItems = newsArticles.slice(0, 20);
      
      // Sort by timestamp (newest first)
      newFeedItems.sort((a, b) => (isNaN(b.timestamp.getTime())?0:b.timestamp.getTime()) - (isNaN(a.timestamp.getTime())?0:a.timestamp.getTime()));
      
      // If replaceAll is true (city changed), replace entire feed
      // Otherwise, prepend new items (periodic refresh)
      if (replaceAll) {
        setFeed(newFeedItems);
      } else {
        setFeed(prev => [...newFeedItems, ...prev].slice(0, 30));
      }
      
      setCities(prev => prev.map(c => 
        c.name.toLowerCase() === cityName.toLowerCase() 
          ? simulateCityUpdate(c) 
          : c
      ));
    } catch (error) {
      console.error('Error refreshing city data:', error);
      const newFeedItems: FeedItem[] = [];
      if (replaceAll) {
        setFeed(newFeedItems);
      } else {
        setFeed(prev => [...newFeedItems.slice(0, 5), ...prev].slice(0, 30));
      }
    }
    
    setIsUpdating(false);
  }, []);

  useEffect(() => {
    // When city changes, replace entire feed
    refreshCityData(selectedCity.name, true, selectedCity.state);
    // Increased interval to 5 minutes (300000ms) for more stable scores
    const interval = setInterval(() => {
      // Periodic refresh - append new items
      if (!isUpdating) refreshCityData(selectedCity.name, false, selectedCity.state);
    }, 300000);
    return () => clearInterval(interval);
  }, [selectedCity.name, selectedCity.state, refreshCityData, isUpdating]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectCity = (id: string) => {
    setSelectedCityId(id);
    const city = cities.find(c => c.id === id);
    if (city) refreshCityData(city.name, true, city.state); // Replace feed when manually selecting city
    setSearchQuery('');
    setIsSearchFocused(false);
  };

  // Geocoding search for worldwide locations
  useEffect(() => {
    const searchWorldwide = async () => {
      if (!searchQuery.trim() || !mapboxToken) {
        setGeocodingResults([]);
        return;
      }

      setIsSearching(true);
      try {
        const response = await fetch(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(searchQuery)}.json?access_token=${mapboxToken}&types=place,locality,neighborhood,address&limit=10`
        );
        const data = await response.json();
        setGeocodingResults(data.features || []);
      } catch (error) {
        console.error('Geocoding error:', error);
        setGeocodingResults([]);
      } finally {
        setIsSearching(false);
      }
    };

    // Debounce search
    const timeoutId = setTimeout(searchWorldwide, 300);
    return () => clearTimeout(timeoutId);
  }, [searchQuery, mapboxToken]);

  const filteredCities = cities.filter(city => 
    city.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleLocationSelect = (location: GeocodingResult) => {
    const locationName = location.text || location.place_name;
    const coordinates: [number, number] = [location.center[1], location.center[0]]; // [lat, lng]
    
    // Check if this location already exists in cities
    const existingCity = cities.find(
      c => c.name.toLowerCase() === locationName.toLowerCase()
    );
    
    const region = location.context?.find(c => c.id.startsWith('region'))?.text;
    const country = location.context?.find(c => c.id.startsWith('country'))?.text;
    const place = resolveNewsPlace(locationName, location.place_name);
    const state = place.country === 'India' ? place.label : location.place_name;

    if (!existingCity) {
      // Generate vibe data for the new location
      const newCity = generateVibeForLocation(locationName, coordinates, state);

      // Add to cities list
      setCities(prev => [...prev, newCity]);

      // Select this city
      setSelectedCityId(newCity.id);

      // Fetch and replace feed with state level news
      refreshCityData(locationName, true, location.place_name);
    } else {
      setSelectedCityId(existingCity.id);
      refreshCityData(existingCity.name, true, existingCity.state);
    }
    // Notify map component to fly to this location
    const event = new CustomEvent('flyToLocation', {
      detail: {
        coordinates: location.center,
        name: locationName
      }
    });
    window.dispatchEvent(event);
    
    setSearchQuery('');
    setIsSearchFocused(false);
  };

  // Handle map click to add new location
  const handleMapClick = useCallback((coordinates: [number, number], locationName: string, placeName?: string) => {
    // Check if this location already exists in cities
    const existingCity = cities.find(
      c => c.name.toLowerCase() === locationName.toLowerCase()
    );
    
    const place = resolveNewsPlace(locationName, placeName);
    const state = place.country === 'India' ? place.label : (placeName || locationName);

    if (!existingCity) {
      // Generate vibe data for the new location
      const newCity = generateVibeForLocation(locationName, coordinates, state);
      
      // Add to cities list
      setCities(prev => [...prev, newCity]);
      
      // Select this city
      setSelectedCityId(newCity.id);
      
      // Fetch and replace feed with state level news
      refreshCityData(locationName, true, placeName || state);
    } else {
      // If city exists, just select it
      setSelectedCityId(existingCity.id);
      refreshCityData(existingCity.name, true, existingCity.state); // Replace feed when selecting existing city
    }
  }, [cities, refreshCityData]);

  const handleRemoveCity = (cityId: string) => {
    // Don't allow removing the last city
    if (cities.length <= 1) return;
    
    // If removing selected city, select another one
    if (selectedCityId === cityId) {
      const remainingCity = cities.find(c => c.id !== cityId);
      if (remainingCity) {
        setSelectedCityId(remainingCity.id);
        refreshCityData(remainingCity.name, true, remainingCity.state); // Replace feed when switching to remaining city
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

  const navBtn=(nav:NavItem,emoji:string,label:string,color:string,badge=false)=>(
    <button key={nav} title={label} aria-label={label} onClick={()=>{setActiveNav(nav); if(nav==='notifications')setHasNotifications(false);}}
      className={`solid-icon press relative w-14 h-14 flex-col gap-0.5 ${activeNav===nav?'ring-2 ring-white/70 scale-105':'opacity-80 hover:opacity-100'}`}
      style={{background:activeNav===nav?color:'rgba(255,255,255,.10)'}}><span className="text-[20px] leading-none">{emoji}</span><span className="text-[9px] font-semibold leading-none">{label}</span>
      {badge&&hasNotifications&&<span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#ff2d55] ring-2 ring-[#0a1120]"/>}
    </button>);

  return (
    <div className="min-h-[100dvh] flex text-foreground">
      {/* Desktop icon rail */}
      <nav className="hidden lg:flex w-[84px] shrink-0 flex-col items-center py-5 gap-4 sticky top-0 h-[100dvh]">
        <img src="/logo.svg" alt="VibeMaps" className="w-14 h-14 rounded-[18px] shadow-2xl floaty"/>
        <div className="glass squircle flex flex-col gap-3 p-2.5 mt-2">
          {navBtn('map','🗺️','Map','linear-gradient(145deg,#0a84ff,#5e5ce6)')}
          {navBtn('rankings','🌍','Places','linear-gradient(145deg,#bf5af2,#ff2d92)')}
          {navBtn('notifications','🔔','Notifications','linear-gradient(145deg,#ff9f0a,#ff453a)',true)}
          {navBtn('settings','⚙️','Settings','linear-gradient(145deg,#636366,#2c2c2e)')}
        </div>
      </nav>

      <main className="flex-1 min-w-0 px-3 sm:px-5 xl:px-6 pt-3 sm:pt-5 pb-32 lg:pb-5 max-w-[1800px] mx-auto w-full">
        {/* Header: logo left, search right. No window icons, no date/time. */}
        <header className="flex items-center gap-2 sm:gap-3 mb-4 w-full min-w-0">
          <button onClick={()=>setActiveNav('map')} className="flex items-center gap-2.5 press shrink-0">
            <img src="/logo.svg" alt="" className="w-11 h-11 rounded-[14px] lg:hidden"/>
            <span className="text-left leading-none">
              <span className="hidden min-[430px]:block text-[22px] sm:text-2xl font-bold tracking-tight">VibeMaps</span>
              <span className="hidden sm:block text-[13px] text-white/55 mt-1">📍 {selectedCity.name} · {newsState}</span>
            </span>
          </button>
          <div ref={searchRef} className="relative flex-1 min-w-0 max-w-xl ml-auto">
            <div className={`glass pill flex items-center gap-2 pl-4 pr-2 py-2 ${isSearchFocused?'ring-2 ring-[#0a84ff]/70':''}`}>
              {isSearching?<Loader2 size={18} className="shrink-0 animate-spin text-[#0a84ff]"/>:<Search size={18} className="shrink-0 text-white/60"/>}
              <input type="text" placeholder="Search vibes, places…" aria-label="Search places"
                className="bg-transparent flex-1 min-w-0 text-[15px] focus:outline-none placeholder:text-white/45"
                value={searchQuery} onChange={e=>setSearchQuery(e.target.value)} onFocus={()=>setIsSearchFocused(true)} onKeyDown={e=>{if(e.key==='Escape'){setSearchQuery('');setIsSearchFocused(false);}}}/>
              {searchQuery&&<button aria-label="Clear search" onClick={()=>setSearchQuery('')} className="solid-icon shrink-0 w-9 h-9 !rounded-full bg-white/15"><X size={15}/></button>}
            </div>
            <AnimatePresence>{isSearchFocused&&(searchQuery||cities.length>0)&&(
              <motion.div initial={{opacity:0,y:8,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:8,scale:.98}}
                className="glass squircle absolute top-full left-0 right-0 w-full max-w-[calc(100vw-24px)] mt-2 z-[100] overflow-hidden !bg-[#101a2e]/95">
                <div className="max-h-80 overflow-y-auto custom-scrollbar p-2">
                  {filteredCities.length>0&&<><p className="px-3 pt-2 pb-1 text-[12px] font-semibold text-white/45">Saved places</p>
                    {filteredCities.map(city=>(
                      <button key={city.id} onClick={()=>handleSelectCity(city.id)} className="w-full px-3 py-2.5 rounded-2xl text-left flex justify-between items-center hover:bg-white/10 press">
                        <span><span className="block text-[15px] font-semibold truncate">📍 {city.name}</span><span className="block text-[12px] text-white/45 truncate">{city.state||''}</span></span>
                        <span className="text-[13px] font-bold text-[#30d158]">{Math.round(city.vibeScore)}</span>
                      </button>))}</>}
                  {geocodingResults.length>0&&<><p className="px-3 pt-3 pb-1 text-[12px] font-semibold text-white/45">Worldwide</p>
                    {geocodingResults.map(location=>(
                      <button key={location.id} onClick={()=>handleLocationSelect(location)} className="w-full px-3 py-2.5 rounded-2xl text-left hover:bg-white/10 press">
                        <span className="block text-[15px] font-semibold truncate">🌍 {location.text}</span>
                        <span className="block text-[12px] text-white/45 truncate">{location.place_name}</span>
                      </button>))}</>}
                  {searchQuery&&!isSearching&&filteredCities.length===0&&geocodingResults.length===0&&(
                    <p className="px-4 py-6 text-center text-sm text-white/50">No locations found</p>)}
                </div>
              </motion.div>)}
            </AnimatePresence>
          </div>
        </header>

        {activeNav==='map'?(
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_430px] gap-4 items-start">
            <section className="glass squircle overflow-hidden relative [&>div]:!h-[46dvh] xl:[&>div]:!h-[calc(100dvh-118px)] [&>div]:!rounded-[28px]">
              <CyberMap cities={cities} selectedCityId={selectedCityId} onSelectCity={handleSelectCity}
                isUpdating={isUpdating} mapboxToken={mapboxToken} onMapClick={handleMapClick}/>
              <div className="absolute left-3 top-3 z-10 max-w-[calc(100%-96px)] truncate glass pill px-3.5 py-2 text-[13px] font-semibold pointer-events-none !bg-[#0a1120]/80">✨ {selectedCity.name} · {newsState} news</div>
            </section>
            {/* Mobile bottom sheet / desktop right column */}
            <section className="relative z-10 -mt-6 xl:mt-0 rounded-t-[32px] xl:rounded-[28px] glass !bg-[#0a1120]/92 p-3 sm:p-4 pb-6 space-y-4 touch-pan-y xl:sticky xl:top-5 xl:max-h-[calc(100dvh-40px)] xl:overflow-y-auto custom-scrollbar">
              <div className="xl:hidden w-10 h-1.5 rounded-full bg-white/30 mx-auto -mt-1"/>
              <WeatherCard cityName={selectedCity.name}/>
              <div className="h-[68dvh] min-h-[430px] xl:h-[520px]"><FeedPanel items={feed} cityName={selectedCity.name} stateName={newsState} isLoading={isUpdating}/></div>
            </section>
          </div>
        ):activeNav==='rankings'?(
          <div className="grid grid-cols-1 xl:grid-cols-[430px_minmax(0,1fr)] gap-4 items-start">
            <div className="h-[70dvh]"><GlobalRanking cities={cities} onCitySelect={handleSelectCity} selectedCityId={selectedCityId} onRemoveCity={handleRemoveCity}/></div>
            <section className="glass squircle overflow-hidden [&>div]:!h-[70dvh] [&>div]:!rounded-[28px]">
              <CyberMap cities={cities} selectedCityId={selectedCityId} onSelectCity={handleSelectCity} isUpdating={isUpdating} mapboxToken={mapboxToken} onMapClick={handleMapClick}/>
            </section>
          </div>
        ):(
          <div className="glass squircle p-12 text-center text-white/60">
            <div className="text-5xl mb-3">{activeNav==='notifications'?'🔔':'⚙️'}</div>
            {activeNav==='notifications'?'No new notifications':'Settings coming soon'}
          </div>
        )}

        <footer className="py-5 text-center text-[12px] text-white/40">📰 Currents · Google News · BBC · Guardian &nbsp;·&nbsp; 🌤️ Open-Meteo &nbsp;·&nbsp; 🗺️ Mapbox</footer>
      </main>

      {/* Mobile bottom nav */}
      <nav className="lg:hidden fixed bottom-[max(12px,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-[90] glass pill !bg-[#0a1120]/88 flex gap-1.5 p-2">
        {navBtn('map','🗺️','Map','linear-gradient(145deg,#0a84ff,#5e5ce6)')}
        {navBtn('rankings','🌍','Places','linear-gradient(145deg,#bf5af2,#ff2d92)')}
        {navBtn('notifications','🔔','Notifications','linear-gradient(145deg,#ff9f0a,#ff453a)',true)}
        {navBtn('settings','⚙️','Settings','linear-gradient(145deg,#636366,#2c2c2e)')}
      </nav>
    </div>
  );
};

export default Dashboard;
