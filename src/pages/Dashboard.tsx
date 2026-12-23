import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Activity, 
  Map as MapIcon, 
  Settings, 
  Bell, 
  Search, 
  X, 
  Loader2, 
  Globe,
  Menu
} from 'lucide-react';
import CyberMap from '../components/CyberMap';
import VibeScorecard from '../components/VibeScorecard';
import TrendChart from '../components/TrendChart';
import FeedPanel from '../components/FeedPanel';
import GlobalRanking from '../components/GlobalRanking';
import WeatherCard from '../components/WeatherCard';
import { getInitialCityVibes, generateMockFeed, simulateCityUpdate, generateVibeForLocation } from '../services/mockData';
import { fetchNewsForState } from '../services/newsApi';
import { resolveNewsState } from '../services/stateNews';
import { CityVibe, FeedItem } from '../types/vibe';
import { Input } from '../components/ui/input';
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
  const [feed, setFeed] = useState<FeedItem[]>(() => generateMockFeed(cities[0].name));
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
    resolveNewsState(selectedCity.name, selectedCity.state));

  const refreshCityData = useCallback(async (cityName: string, replaceAll: boolean = false, stateHint?: string) => {
    setIsUpdating(true);
    
    try {
      // Fetch state level news for the selected city
      const state = resolveNewsState(cityName, stateHint);
      setNewsState(state);
      const newsArticles = await fetchNewsForState(state);
      
      // Generate mock Twitter/X and Local News items - only city-specific content
      const mockItems = generateMockFeed(cityName);
      
      // Combine real news with mock data
      // Add 3-5 news articles, rest from mock data
      const newsCount = Math.min(newsArticles.length, 5);
      const mockCount = Math.max(10 - newsCount, 5);
      
      const newFeedItems = [
        ...newsArticles.slice(0, newsCount),
        ...mockItems.slice(0, mockCount)
      ];
      
      // Sort by timestamp (newest first)
      newFeedItems.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
      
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
      // Fallback to mock data if news API fails
      const newFeedItems = generateMockFeed(cityName);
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
    const state = resolveNewsState(locationName, region || location.place_name);

    if (!existingCity) {
      // Generate vibe data for the new location
      const newCity = generateVibeForLocation(locationName, coordinates, state);

      // Add to cities list
      setCities(prev => [...prev, newCity]);

      // Select this city
      setSelectedCityId(newCity.id);

      // Fetch and replace feed with state level news
      refreshCityData(locationName, true, state);
    } else {
      // If city exists, just select it
      setSelectedCityId(existingCity.id);
      refreshCityData(existingCity.name, true, existingCity.state); // Replace feed when selecting existing city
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
    
    const state = resolveNewsState(locationName, placeName);

    if (!existingCity) {
      // Generate vibe data for the new location
      const newCity = generateVibeForLocation(locationName, coordinates, state);
      
      // Add to cities list
      setCities(prev => [...prev, newCity]);
      
      // Select this city
      setSelectedCityId(newCity.id);
      
      // Fetch and replace feed with state level news
      refreshCityData(locationName, true, state);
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

  return (
    <div className="min-h-screen flex flex-col md:flex-row overflow-hidden bg-background text-foreground">
      {/* Sidebar - Always visible */}
      <nav 
        className="w-full md:w-20 lg:w-24 border-b md:border-b-0 md:border-r border-cyber-border/30 flex flex-col items-center py-6 gap-8 z-50 backdrop-blur-2xl bg-background/30 shadow-2xl"
        style={{
          background: 'rgba(0, 0, 0, 0.4)',
          backdropFilter: 'blur(20px) saturate(180%)',
          WebkitBackdropFilter: 'blur(20px) saturate(180%)',
          borderRight: '1px solid rgba(0, 255, 153, 0.1)',
        }}
      >
        {/* Hamburger Toggle - Always visible */}
        <button 
          onClick={() => setIsSidebarExpanded(!isSidebarExpanded)}
          className="w-12 h-12 rounded-xl flex items-center justify-center border border-primary/30 backdrop-blur-xl bg-primary/5 glow-green hover:bg-primary/15 transition-all duration-300 shadow-lg"
          style={{
            background: 'rgba(0, 255, 153, 0.08)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
          }}
          title={isSidebarExpanded ? "Collapse Menu" : "Expand Menu"}
        >
          <Menu size={24} className="text-primary" />
        </button>

        {/* Navigation Icons - Collapsible */}
        <AnimatePresence>
          {isSidebarExpanded && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="flex md:flex-col gap-4 overflow-x-auto md:overflow-visible px-4 md:px-0"
            >
              <SidebarIcon 
                icon={<MapIcon size={20} />} 
                active={activeNav === 'map'} 
                onClick={() => setActiveNav('map')}
                tooltip="Map View"
              />
              <SidebarIcon 
                icon={<Globe size={20} />} 
                active={activeNav === 'rankings'} 
                onClick={() => setActiveNav('rankings')}
                tooltip="Global Rankings"
              />
              <SidebarIcon 
                icon={<Bell size={20} />} 
                active={activeNav === 'notifications'} 
                onClick={() => {
                  setActiveNav('notifications');
                  setHasNotifications(false);
                }}
                tooltip="Notifications"
                badge={hasNotifications}
              />
              <SidebarIcon 
                icon={<Settings size={20} />} 
                active={activeNav === 'settings'} 
                onClick={() => setActiveNav('settings')}
                tooltip="Settings"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Main Content */}
      <main className="flex-1 p-6 lg:p-10 overflow-y-auto custom-scrollbar space-y-8">
        {/* Header */}
        <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          {/* Left Section - Search */}
          <div className="flex items-center gap-4 lg:flex-1">
            {/* City Search - Top left */}
            <div ref={searchRef} className="relative">
              <div className={`flex items-center gap-2 px-5 py-3.5 rounded-xl border bg-secondary transition-all duration-300 ${
                isSearchFocused 
                  ? 'border-primary glow-green' 
                  : 'border-cyber-border hover:border-cyber-text'
              }`}>
                {isSearching ? (
                  <Loader2 size={18} className="text-primary animate-spin" />
                ) : (
                  <Search size={18} className={isSearchFocused ? 'text-primary' : 'text-cyber-muted'} />
                )}
                <input
                  type="text"
                  placeholder="Search anywhere in the world..."
                  className="bg-transparent text-sm font-mono w-48 lg:w-64 xl:w-72 focus:outline-none placeholder:text-cyber-muted text-foreground"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setIsSearchFocused(true)}
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="text-cyber-muted hover:text-foreground transition-colors">
                    <X size={18} />
                  </button>
                )}
              </div>

              {/* Search Results Dropdown */}
              <AnimatePresence>
                {isSearchFocused && (searchQuery || cities.length > 0) && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute top-full left-0 right-0 mt-2 border border-cyber-border rounded-xl shadow-2xl z-[100] overflow-hidden backdrop-blur-xl bg-card/95"
                  >
                    <div className="max-h-64 overflow-y-auto custom-scrollbar">
                      {/* Show tracked cities first */}
                      {filteredCities.length > 0 && (
                        <>
                          <div className="px-4 py-2 bg-secondary/50 border-b border-cyber-border">
                            <span className="text-[9px] font-mono font-black uppercase tracking-widest text-primary">
                              Tracked Cities
                            </span>
                          </div>
                          {filteredCities.map((city) => (
                            <button
                              key={city.id}
                              className="w-full px-4 py-4 text-left flex justify-between items-center group transition-colors border-b border-cyber-border hover:bg-secondary"
                              onClick={() => handleSelectCity(city.id)}
                            >
                              <div className="flex flex-col">
                                <span className="text-xs font-mono font-black uppercase tracking-widest text-cyber-text group-hover:text-primary">
                                  {city.name}
                                </span>
                                <span className="text-[9px] font-mono mt-0.5 text-cyber-muted">
                                  LAT: {city.coordinates[0].toFixed(2)} LON: {city.coordinates[1].toFixed(2)}
                                </span>
                              </div>
                              <div className="text-right">
                                <span className="text-xs font-mono font-black text-foreground group-hover:text-primary">
                                  {Math.round(city.vibeScore)}
                                </span>
                                <div className="text-[8px] uppercase font-bold text-cyber-muted">Vibe</div>
                              </div>
                            </button>
                          ))}
                        </>
                      )}
                      
                      {/* Show worldwide geocoding results */}
                      {geocodingResults.length > 0 && (
                        <>
                          <div className="px-4 py-2 bg-secondary/50 border-b border-cyber-border">
                            <span className="text-[9px] font-mono font-black uppercase tracking-widest text-primary">
                              <Globe size={10} className="inline mr-1" />
                              Worldwide Results
                            </span>
                          </div>
                          {geocodingResults.map((location) => (
                            <button
                              key={location.id}
                              className="w-full px-4 py-4 text-left flex justify-between items-center group transition-colors border-b border-cyber-border last:border-0 hover:bg-secondary"
                              onClick={() => handleLocationSelect(location)}
                            >
                              <div className="flex flex-col">
                                <span className="text-xs font-mono font-black uppercase tracking-widest text-cyber-text group-hover:text-primary">
                                  {location.text}
                                </span>
                                <span className="text-[9px] font-mono mt-0.5 text-cyber-muted">
                                  {location.place_name}
                                </span>
                                <span className="text-[9px] font-mono mt-0.5 text-cyber-muted">
                                  LAT: {location.center[1].toFixed(2)} LON: {location.center[0].toFixed(2)}
                                </span>
                              </div>
                              <div className="text-right">
                                <Globe size={16} className="text-primary" />
                              </div>
                            </button>
                          ))}
                        </>
                      )}

                      {/* No results */}
                      {searchQuery && !isSearching && filteredCities.length === 0 && geocodingResults.length === 0 && (
                        <div className="px-5 py-5 text-center">
                          <Globe size={16} className="text-cyber-muted mx-auto mb-2" />
                          <span className="text-[10px] font-mono text-cyber-muted uppercase">No locations found</span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Center Section - Logo/Home Button */}
          <button 
            onClick={() => setActiveNav('map')}
            className="flex flex-col items-center justify-center group cursor-pointer transition-all duration-300 hover:scale-105"
            title="Go to Home"
          >
            <h1 className="text-3xl lg:text-4xl font-black uppercase tracking-tighter text-foreground group-hover:text-primary transition-colors">
              Vibe <span className="text-primary text-glow-green">MAPS</span>
            </h1>
          </button>

          {/* Right Section - Empty (Token embedded in code) */}
          <div className="flex items-center gap-4 flex-wrap lg:flex-1 lg:justify-end">
            {/* Token is now embedded - no input needed */}
          </div>
        </header>

        {/* Dashboard Grid */}
        {activeNav === 'map' ? (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
            <div className="xl:col-span-8 space-y-8">
              <CyberMap 
                cities={cities} 
                selectedCityId={selectedCityId} 
                onSelectCity={handleSelectCity} 
                isUpdating={isUpdating}
                mapboxToken={mapboxToken}
                onMapClick={handleMapClick}
              />
              
              {/* Weather Section */}
              <WeatherCard cityName={selectedCity.name} />
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <VibeScorecard city={selectedCity} isUpdating={isUpdating} />
                <TrendChart city={selectedCity} />
              </div>
            </div>

            <div className="xl:col-span-4 h-[600px] xl:h-[880px]">
              <FeedPanel items={feed} cityName={selectedCity.name} stateName={newsState} isLoading={isUpdating} />
            </div>
          </div>
        ) : activeNav === 'rankings' ? (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
            <div className="xl:col-span-5 h-[600px] xl:h-[880px]">
              <GlobalRanking 
                cities={cities}
                onCitySelect={handleSelectCity}
                selectedCityId={selectedCityId}
                onRemoveCity={handleRemoveCity}
              />
            </div>
            
            <div className="xl:col-span-7 space-y-8">
              <CyberMap 
                cities={cities} 
                selectedCityId={selectedCityId} 
                onSelectCity={handleSelectCity} 
                isUpdating={isUpdating}
                mapboxToken={mapboxToken}
                onMapClick={handleMapClick}
              />
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <VibeScorecard city={selectedCity} isUpdating={isUpdating} />
                <TrendChart city={selectedCity} />
              </div>
            </div>
          </div>
        ) : (
          <div className="border border-cyber-border rounded-2xl p-12 text-center">
            <p className="text-cyber-muted font-mono uppercase text-sm">
              {activeNav === 'notifications' && 'Notifications Panel - Coming Soon'}
              {activeNav === 'settings' && 'Settings Panel - Coming Soon'}
            </p>
          </div>
        )}

        {/* Footer Stats */}
        <footer className="grid grid-cols-2 md:grid-cols-4 gap-6 pb-12">
          <FooterStat label="Network Coverage" value="Global" sub="Across 195 Regions" />
          <FooterStat label="Active Nodes" value={cities.length.toString()} sub="Monitored Clusters" />
          <FooterStat label="Core Engine" value="Vibe AI" sub="Analysis Framework" />
          <FooterStat label="Uplink Rate" value="1.2 GB/s" sub="Ingested Metadata" />
        </footer>
      </main>
    </div>
  );
};

const SidebarIcon = ({ 
  icon, 
  active = false, 
  onClick, 
  tooltip,
  badge = false
}: { 
  icon: React.ReactNode; 
  active?: boolean; 
  onClick?: () => void;
  tooltip?: string;
  badge?: boolean;
}) => (
  <button 
    onClick={onClick}
    title={tooltip}
    className={`relative p-4 rounded-xl transition-all duration-300 group cursor-pointer backdrop-blur-xl shadow-lg ${
      active 
        ? 'text-primary glow-green border border-primary/30' 
        : 'text-cyber-muted hover:text-foreground border border-transparent hover:border-primary/20'
    }`}
    style={{
      background: active 
        ? 'rgba(0, 255, 153, 0.08)' 
        : 'rgba(255, 255, 255, 0.03)',
      backdropFilter: 'blur(10px)',
      WebkitBackdropFilter: 'blur(10px)',
    }}
  >
    {icon}
    {badge && (
      <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-destructive animate-pulse shadow-lg" />
    )}
  </button>
);

const FooterStat = ({ label, value, sub }: { label: string; value: string; sub: string }) => (
  <div className="border border-cyber-border p-5 rounded-2xl backdrop-blur-sm bg-secondary/20">
    <div className="text-[10px] font-black uppercase mb-2 tracking-widest text-cyber-muted">
      {label}
    </div>
    <div className="text-2xl font-black uppercase tracking-tighter text-foreground">
      {value}
    </div>
    <div className="text-[10px] text-primary uppercase tracking-[0.2em] mt-1">{sub}</div>
  </div>
);

export default Dashboard;
