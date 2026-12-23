import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, Loader2, Map as MapIcon, MapPin, Bell, Settings, ChevronDown } from 'lucide-react';
import CyberMap from '../components/CyberMap';
import FeedPanel, { VibeChips, vibeCounts, VibeFilter } from '../components/FeedPanel';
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
  const searchRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [activeVibe, setActiveVibe] = useState<VibeFilter>('All');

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
      if (!searchRefs.current.some(el => el && el.contains(event.target as Node))) {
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

  const NAV: { id: NavItem; label: string; Icon: typeof MapIcon; color: string }[] = [
    { id: 'map', label: 'Map', Icon: MapIcon, color: '#0a84ff' },
    { id: 'rankings', label: 'Places', Icon: MapPin, color: '#30d158' },
    { id: 'notifications', label: 'Notifications', Icon: Bell, color: '#ff9f0a' },
    { id: 'settings', label: 'Settings', Icon: Settings, color: '#5e8bff' },
  ];
  const goNav = (nav: NavItem) => { setActiveNav(nav); if (nav === 'notifications') setHasNotifications(false); };
  const counts = vibeCounts(feed);

  const searchBox = (slot: number) => (
    <div ref={el => { searchRefs.current[slot] = el; }} className="relative flex-1 min-w-0">
      <div className={`flex items-center gap-2.5 h-11 rounded-full glass pl-4 pr-1.5 ${isSearchFocused ? 'ring-2 ring-[#0a84ff]' : ''}`}>
        {isSearching
          ? <Loader2 size={17} className="shrink-0 animate-spin text-[#64d2ff]" />
          : <Search size={17} className="shrink-0 text-white/60" />}
        <input type="text" placeholder="Search vibes, places..." aria-label="Search places"
          className="bg-transparent flex-1 min-w-0 h-full text-[15px] leading-none focus:outline-none placeholder:text-white/45"
          value={searchQuery} onChange={e => setSearchQuery(e.target.value)} onFocus={() => setIsSearchFocused(true)}
          onKeyDown={e => { if (e.key === 'Escape') { setSearchQuery(''); setIsSearchFocused(false); } }} />
        {searchQuery && (
          <button aria-label="Clear search" onClick={() => setSearchQuery('')}
            className="press shrink-0 w-8 h-8 rounded-full bg-white/15 flex items-center justify-center"><X size={14} /></button>
        )}
      </div>
      <AnimatePresence>{isSearchFocused && (searchQuery || cities.length > 0) && (
        <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }} transition={{ duration: .15 }}
          className="absolute top-full left-0 right-0 mt-2 z-[100] overflow-hidden rounded-[20px] glass shadow-2xl">
          <div className="max-h-[60dvh] overflow-y-auto custom-scrollbar py-1.5">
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

  const brand = (compact = false) => (
    <button onClick={() => goNav('map')} className="press flex items-center gap-2.5 shrink-0 min-w-0 text-left" aria-label="VibeMaps home">
      <img src="/logo.svg" alt="" className={`${compact ? 'w-9 h-9 rounded-[11px]' : 'w-11 h-11 rounded-[13px]'} shrink-0 shadow-[0_8px_20px_rgba(255,45,120,.35)]`} />
      <span className="min-w-0 leading-tight">
        <span className={`block font-bold tracking-tight ${compact ? 'text-[18px] leading-6' : 'text-[20px] leading-6'}`}>VibeMaps</span>
        <span className="flex items-center gap-1 text-[12px] leading-4 text-white/55 truncate">
          <MapPin size={12} className="shrink-0 text-[#64d2ff]" />
          <span className="truncate">{selectedCity.name} · {newsState}</span>
          <ChevronDown size={12} className="shrink-0" />
        </span>
      </span>
    </button>
  );

  const iconButton = (nav: NavItem, label: string, Icon: typeof Bell, color: string) => (
    <button key={nav} onClick={() => goNav(nav)} aria-label={label} aria-current={activeNav === nav ? 'page' : undefined}
      className="press relative shrink-0 w-10 h-10 rounded-full glass flex items-center justify-center">
      <Icon size={18} style={{ color: activeNav === nav ? color : undefined }} className={activeNav === nav ? '' : 'text-white/80'} />
      {nav === 'notifications' && hasNotifications && <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-[#ff453a] border-2 border-[#0a1730]" />}
    </button>
  );

  /* Desktop left icon rail */
  const rail = (
    <nav className="hidden lg:flex flex-col items-center gap-1.5 py-4 px-2 border-r hairline material z-20" aria-label="Main">
      {NAV.map(({ id, label, Icon, color }) => (
        <button key={id} onClick={() => goNav(id)} aria-current={activeNav === id ? 'page' : undefined}
          className="press relative w-14 h-16 rounded-[18px] flex flex-col items-center justify-center gap-1.5">
          <span className="solid-icon w-10 h-10 !rounded-[13px]"
            style={{ background: activeNav === id ? color : 'rgba(148,184,255,.14)', boxShadow: activeNav === id ? `0 8px 20px ${color}55` : undefined }}>
            <Icon size={20} strokeWidth={2.1} />
          </span>
          <span className={`text-[10px] leading-3 font-semibold ${activeNav === id ? 'text-white' : 'text-white/50'}`}>{label}</span>
          {id === 'notifications' && hasNotifications && <span className="absolute top-1.5 right-2 w-2.5 h-2.5 rounded-full bg-[#ff453a] border-2 border-[#071126]" />}
        </button>
      ))}
    </nav>
  );

  const mapSection = (extra = '') => (
    <section className={`relative min-w-0 [&>div]:!h-full ${extra}`}>
      <CyberMap cities={cities} selectedCityId={selectedCityId} onSelectCity={handleSelectCity}
        isUpdating={isUpdating} mapboxToken={mapboxToken} onMapClick={handleMapClick} />
      {/* Phone: search floats over the map, like the mock */}
      <div className="md:hidden absolute top-3 inset-x-3 z-50 flex">{searchBox(1)}</div>
      {/* Desktop: vibe chips over the map top */}
      <div className="hidden lg:block absolute top-4 left-4 right-4 z-40">
        <VibeChips counts={counts} active={activeVibe} onChange={setActiveVibe} className="pb-1" />
      </div>
    </section>
  );

  const mapView = (
    <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-[72px_minmax(0,1fr)_400px]">
      {rail}
      {mapSection('shrink-0 h-[46dvh] md:h-[44dvh] lg:h-auto lg:min-h-0')}
      <aside className="panel relative z-20 flex-1 min-h-0 overflow-y-auto custom-scrollbar rounded-t-[28px] -mt-5 lg:mt-0 lg:rounded-none lg:border-l hairline shadow-[0_-16px_40px_rgba(0,0,0,.45)] lg:shadow-none pb-[calc(84px+env(safe-area-inset-bottom))] md:pb-6 lg:pb-4">
        <div className="lg:hidden pt-2.5 pb-1"><div className="w-10 h-[5px] rounded-full bg-white/30 mx-auto" /></div>
        {/* Sheet brand row on phone and tablet */}
        <div className="lg:hidden flex items-center gap-3 px-4 pt-2">
          {brand()}
          <span className="ml-auto flex items-center gap-2">
            {iconButton('notifications', 'Notifications', Bell, '#ff9f0a')}
            {iconButton('settings', 'Settings', Settings, '#5e8bff')}
          </span>
        </div>
        <div className="md:grid md:grid-cols-[minmax(340px,420px)_minmax(0,1fr)] md:items-start lg:block">
          <WeatherCard cityName={selectedCity.name} />
          <FeedPanel items={feed} cityName={selectedCity.name} stateName={newsState} isLoading={isUpdating}
            active={activeVibe} onActiveChange={setActiveVibe} />
        </div>
      </aside>
    </div>
  );

  return (
    <div className="h-[100dvh] flex flex-col overflow-hidden bg-[#050b1d] text-foreground">
      {/* Top bar: tablet and desktop. Phone uses search over map + sheet brand. */}
      <header className="hidden md:block shrink-0 border-b hairline material z-[60]">
        <div className="flex items-center gap-4 px-4 lg:px-5 h-16">
          {brand(true)}
          <div className="flex flex-1 justify-center min-w-0 px-2">
            <div className="flex w-full max-w-[520px]">{searchBox(0)}</div>
          </div>
          <span className="hidden xl:flex shrink-0 h-11 items-center gap-2 rounded-full glass pl-3 pr-4 text-[14px] font-semibold max-w-[260px]">
            <MapPin size={16} className="shrink-0 text-[#64d2ff]" />
            <span className="truncate">{selectedCity.name} · {newsState}</span>
          </span>
          <span className="flex items-center gap-2 shrink-0">
            {iconButton('notifications', 'Notifications', Bell, '#ff9f0a')}
            {iconButton('settings', 'Settings', Settings, '#5e8bff')}
          </span>
        </div>
      </header>

      <main className="flex-1 min-h-0 flex flex-col">
        {activeNav === 'map' ? mapView
        : activeNav === 'rankings' ? (
          <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-[72px_400px_minmax(0,1fr)]">
            {rail}
            <div className="flex-1 min-h-0 lg:border-r hairline pb-[calc(84px+env(safe-area-inset-bottom))] md:pb-0">
              <GlobalRanking cities={cities} onCitySelect={(id) => { handleSelectCity(id); setActiveNav('map'); }} selectedCityId={selectedCityId} onRemoveCity={handleRemoveCity} />
            </div>
            {mapSection('relative hidden lg:block min-h-0')}
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex lg:grid lg:grid-cols-[72px_minmax(0,1fr)]">
            {rail}
            <div className="flex-1 overflow-y-auto panel">
              <div className="max-w-xl mx-auto px-4 py-8 pb-[calc(96px+env(safe-area-inset-bottom))] md:pb-8">
                <div className="flex items-center gap-3">
                  <span className="solid-icon w-12 h-12 !rounded-[15px]"
                    style={{ background: activeNav === 'notifications' ? '#ff9f0a' : '#5e8bff' }}>
                    {activeNav === 'notifications' ? <Bell size={22} /> : <Settings size={22} />}
                  </span>
                  <h2 className="text-[28px] leading-8 font-bold tracking-tight">{activeNav === 'notifications' ? 'Notifications' : 'Settings'}</h2>
                </div>
                <div className="mt-5 rounded-[22px] glass p-5">
                  <p className="text-[15px] leading-6 text-white/65">
                    {activeNav === 'notifications'
                      ? 'No new notifications. News and weather for your place stay on the map tab.'
                      : 'Nothing to configure yet. Search a place to change what VibeMaps shows.'}
                  </p>
                  <button onClick={() => goNav('map')}
                    className="press mt-4 h-11 px-5 rounded-full bg-[#0a84ff] text-white text-[15px] font-semibold inline-flex items-center gap-2 shadow-[0_10px_24px_rgba(10,132,255,.4)]">
                    <MapIcon size={17} />Back to map
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Phone tab bar: 4 equal columns, labels always visible */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-[90] material border-t hairline pb-[env(safe-area-inset-bottom)]" aria-label="Main">
        <div className="grid grid-cols-4 px-2 pt-1.5 pb-1">
          {NAV.map(({ id, label, Icon, color }) => (
            <button key={id} onClick={() => goNav(id)} aria-current={activeNav === id ? 'page' : undefined}
              className="press relative h-16 flex flex-col items-center justify-center gap-1">
              <span className="solid-icon w-11 h-8 !rounded-[11px]"
                style={{ background: activeNav === id ? color : 'transparent', boxShadow: activeNav === id ? `0 8px 18px ${color}55` : undefined }}>
                <Icon size={20} strokeWidth={2.1} className={activeNav === id ? 'text-white' : 'text-white/55'} />
              </span>
              <span className={`text-[11px] leading-3 font-semibold ${activeNav === id ? 'text-white' : 'text-white/55'}`}>{label}</span>
              {id === 'notifications' && hasNotifications && <span className="absolute top-1 right-[calc(50%-20px)] w-2.5 h-2.5 rounded-full bg-[#ff453a] border-2 border-[#071126]" />}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
};

export default Dashboard;
