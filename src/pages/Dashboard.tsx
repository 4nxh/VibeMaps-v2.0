import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, Loader2, Map as MapIcon, MapPin, Bell, Settings } from 'lucide-react';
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

  const NAV: { id: NavItem; label: string; Icon: typeof MapIcon }[] = [
    { id: 'map', label: 'Map', Icon: MapIcon },
    { id: 'rankings', label: 'Places', Icon: MapPin },
    { id: 'notifications', label: 'Notifications', Icon: Bell },
    { id: 'settings', label: 'Settings', Icon: Settings },
  ];
  const goNav = (nav: NavItem) => { setActiveNav(nav); if (nav === 'notifications') setHasNotifications(false); };

  const searchBox = (
    <div ref={searchRef} className="relative flex-1 min-w-0 lg:max-w-[420px] lg:ml-auto">
      <div className={`flex items-center gap-2 rounded-full bg-white/[.07] pl-3.5 pr-1.5 h-10 ${isSearchFocused ? 'ring-2 ring-[#0a84ff]' : ''}`}>
        {isSearching ? <Loader2 size={16} className="shrink-0 animate-spin text-[#0a84ff]" /> : <Search size={16} className="shrink-0 text-white/45" />}
        <input type="text" placeholder="Search places" aria-label="Search places"
          className="bg-transparent flex-1 min-w-0 text-[15px] focus:outline-none placeholder:text-white/40"
          value={searchQuery} onChange={e => setSearchQuery(e.target.value)} onFocus={() => setIsSearchFocused(true)}
          onKeyDown={e => { if (e.key === 'Escape') { setSearchQuery(''); setIsSearchFocused(false); } }} />
        {searchQuery && <button aria-label="Clear search" onClick={() => setSearchQuery('')} className="press shrink-0 w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"><X size={14} /></button>}
      </div>
      <AnimatePresence>{isSearchFocused && (searchQuery || cities.length > 0) && (
        <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }} transition={{ duration: .15 }}
          className="absolute top-full left-0 right-0 mt-2 z-[100] overflow-hidden rounded-2xl panel border hairline shadow-2xl">
          <div className="max-h-[60dvh] overflow-y-auto custom-scrollbar py-1.5">
            {filteredCities.length > 0 && <>
              <p className="px-4 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-white/40">Saved places</p>
              {filteredCities.map(city => (
                <button key={city.id} onClick={() => handleSelectCity(city.id)} className="press w-full px-4 py-2.5 text-left flex items-center gap-3 hover:bg-white/[.05]">
                  <MapPin size={16} className="text-white/40 shrink-0" />
                  <span className="flex-1 min-w-0"><span className="block text-[15px] font-medium truncate">{city.name}</span>
                  <span className="block text-[12px] text-white/45 truncate">{city.state || ''}</span></span>
                </button>))}
            </>}
            {geocodingResults.length > 0 && <>
              <p className="px-4 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-wide text-white/40">Results</p>
              {geocodingResults.map(location => (
                <button key={location.id} onClick={() => handleLocationSelect(location)} className="press w-full px-4 py-2.5 text-left flex items-center gap-3 hover:bg-white/[.05]">
                  <MapPin size={16} className="text-white/40 shrink-0" />
                  <span className="flex-1 min-w-0"><span className="block text-[15px] font-medium truncate">{location.text}</span>
                  <span className="block text-[12px] text-white/45 truncate">{location.place_name}</span></span>
                </button>))}
            </>}
            {searchQuery && !isSearching && filteredCities.length === 0 && geocodingResults.length === 0 && (
              <p className="px-4 py-6 text-center text-sm text-white/50">No locations found</p>)}
          </div>
        </motion.div>)}
      </AnimatePresence>
    </div>
  );

  const mapView = (
    <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_400px]">
      <section className="relative shrink-0 h-[42dvh] lg:h-auto lg:min-h-0 [&>div]:!h-full [&>div]:!rounded-none [&>div]:!border-0">
        <CyberMap cities={cities} selectedCityId={selectedCityId} onSelectCity={handleSelectCity}
          isUpdating={isUpdating} mapboxToken={mapboxToken} onMapClick={handleMapClick} />
      </section>
      <aside className="panel relative z-10 flex-1 min-h-0 overflow-y-auto custom-scrollbar rounded-t-[20px] -mt-4 lg:mt-0 lg:rounded-none lg:border-l hairline pb-[calc(76px+env(safe-area-inset-bottom))] lg:pb-0">
        <div className="lg:hidden pt-2 pb-1"><div className="w-9 h-1 rounded-full bg-white/25 mx-auto" /></div>
        <WeatherCard cityName={selectedCity.name} />
        <FeedPanel items={feed} cityName={selectedCity.name} stateName={newsState} isLoading={isUpdating} />
      </aside>
    </div>
  );

  return (
    <div className="h-[100dvh] flex flex-col overflow-hidden bg-[#0f0f11] text-foreground">
      <header className="shrink-0 border-b hairline material z-[60]">
        <div className="flex items-center gap-3 px-4 lg:px-5 h-14">
          <button onClick={() => goNav('map')} className="press flex items-center gap-2.5 shrink-0 min-w-0">
            <img src="/logo.svg" alt="" className="w-8 h-8 rounded-[9px]" />
            <span className="hidden min-[430px]:block text-left leading-tight">
              <span className="block text-[17px] font-semibold tracking-tight">VibeMaps</span>
              <span className="hidden lg:block text-[12px] text-white/45 truncate max-w-[220px]">{selectedCity.name} · {newsState}</span>
            </span>
          </button>
          {searchBox}
          <nav className="hidden lg:flex items-center gap-0.5 shrink-0 rounded-full bg-white/[.06] p-1" aria-label="Main">
            {NAV.map(({ id, label, Icon }) => (
              <button key={id} onClick={() => goNav(id)} aria-current={activeNav === id ? 'page' : undefined}
                className={`press relative flex items-center gap-1.5 h-9 px-3 rounded-full text-[13px] font-medium ${activeNav === id ? 'bg-white/[.14] text-white shadow-sm' : 'text-white/55 hover:text-white'}`}>
                <Icon size={16} className={activeNav === id ? 'text-[#0a84ff]' : ''} />{label}
                {id === 'notifications' && hasNotifications && <span className="absolute top-1.5 right-2 w-2 h-2 rounded-full bg-[#ff453a]" />}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="flex-1 min-h-0 flex flex-col">
        {activeNav === 'map' ? mapView
        : activeNav === 'rankings' ? (
          <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-[400px_minmax(0,1fr)]">
            <div className="flex-1 min-h-0 lg:border-r hairline pb-[calc(64px+env(safe-area-inset-bottom))] lg:pb-0">
              <GlobalRanking cities={cities} onCitySelect={(id) => { handleSelectCity(id); setActiveNav('map'); }} selectedCityId={selectedCityId} onRemoveCity={handleRemoveCity} />
            </div>
            <section className="relative hidden lg:block min-h-0 [&>div]:!h-full [&>div]:!rounded-none [&>div]:!border-0">
              <CyberMap cities={cities} selectedCityId={selectedCityId} onSelectCity={handleSelectCity} isUpdating={isUpdating} mapboxToken={mapboxToken} onMapClick={handleMapClick} />
            </section>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto panel">
            <div className="max-w-xl mx-auto px-5 py-10">
              <h2 className="text-[28px] font-semibold tracking-tight">{activeNav === 'notifications' ? 'Notifications' : 'Settings'}</h2>
              <p className="mt-2 text-[15px] text-white/50">{activeNav === 'notifications' ? 'No new notifications.' : 'Nothing to configure yet. Search a place to change what VibeMaps shows.'}</p>
            </div>
          </div>
        )}
      </main>

      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-[90] material border-t hairline pb-[env(safe-area-inset-bottom)]" aria-label="Main">
        <div className="grid grid-cols-4">
          {NAV.map(({ id, label, Icon }) => (
            <button key={id} onClick={() => goNav(id)} aria-current={activeNav === id ? 'page' : undefined}
              className={`press relative flex flex-col items-center justify-center gap-0.5 h-16 text-[10px] font-medium ${activeNav === id ? 'text-[#0a84ff]' : 'text-white/50'}`}>
              <Icon size={22} strokeWidth={activeNav === id ? 2.2 : 1.8} />
              {label}
              {id === 'notifications' && hasNotifications && <span className="absolute top-2.5 right-[calc(50%-16px)] w-2 h-2 rounded-full bg-[#ff453a]" />}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
};

export default Dashboard;
