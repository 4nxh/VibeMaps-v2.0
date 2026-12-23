import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { CityVibe } from '../types/vibe';
import { Wifi, Target, AlertTriangle } from 'lucide-react';

interface CyberMapProps {
  cities: CityVibe[];
  selectedCityId: string;
  onSelectCity: (id: string) => void;
  isUpdating?: boolean;
  mapboxToken: string;
  onMapClick?: (coordinates: [number, number], locationName: string, placeName?: string) => void;
}

const CyberMap: React.FC<CyberMapProps> = ({ 
  cities, 
  selectedCityId, 
  onSelectCity, 
  isUpdating = false,
  mapboxToken,
  onMapClick
}) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markers = useRef<mapboxgl.Marker[]>([]);
  const [mapError, setMapError] = useState<string | null>(null);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);

  useEffect(() => {
    if (!mapContainer.current || map.current) return;
    
    if (!mapboxToken) {
      setMapError("Mapbox token required");
      return;
    }

    try {
      mapboxgl.accessToken = mapboxToken;
      
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/dark-v11',
        center: [0, 20],
        zoom: 1.5,
        pitch: 30,
        projection: 'globe',
      });

      map.current.addControl(
        new mapboxgl.NavigationControl({ visualizePitch: true }),
        'top-right'
      );

      map.current.scrollZoom.disable();

      map.current.on('style.load', () => {
        map.current?.setFog({
          color: 'rgb(10, 10, 14)',
          'high-color': 'rgb(20, 20, 30)',
          'horizon-blend': 0.2,
        });
      });

      // Slow rotation
      let userInteracting = false;
      const spinGlobe = () => {
        if (!map.current || userInteracting) return;
        const zoom = map.current.getZoom();
        if (zoom < 5) {
          const center = map.current.getCenter();
          center.lng -= 0.5;
          map.current.easeTo({ center, duration: 1000, easing: (n) => n });
        }
      };

      map.current.on('mousedown', () => { userInteracting = true; });
      map.current.on('mouseup', () => { userInteracting = false; spinGlobe(); });
      map.current.on('touchend', () => { userInteracting = false; spinGlobe(); });
      map.current.on('moveend', spinGlobe);
      
      // Add click handler for map
      map.current.on('click', async (e) => {
        if (!onMapClick) return;
        
        const { lng, lat } = e.lngLat;
        setIsReverseGeocoding(true);
        
        try {
          // Reverse geocode to get location name
          const response = await fetch(
            `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?access_token=${mapboxToken}&types=place,locality,region,country&limit=1`
          );
          const data = await response.json();
          
          if (data.features && data.features.length > 0) {
            const locationName = data.features[0].text || data.features[0].place_name;
            
            // Add a temporary pulse marker at clicked location
            const pulseEl = document.createElement('div');
            pulseEl.className = 'search-pulse-marker';
            pulseEl.innerHTML = `
              <div class="pulse-ring"></div>
              <div class="pulse-core"></div>
            `;
            
            const tempMarker = new mapboxgl.Marker({ element: pulseEl })
              .setLngLat([lng, lat])
              .addTo(map.current!);
            
            // Remove the pulse marker after animation completes
            setTimeout(() => {
              tempMarker.remove();
            }, 3000);
            
            // Call the callback with coordinates and location name
            onMapClick([lat, lng], locationName, data.features[0].place_name);
          }
        } catch (error) {
          console.error('Reverse geocoding error:', error);
        } finally {
          setIsReverseGeocoding(false);
        }
      });
      
      // Change cursor on hover
      map.current.on('mouseenter', () => {
        if (map.current) map.current.getCanvas().style.cursor = 'crosshair';
      });
      
      spinGlobe();
    } catch (error) {
      setMapError("Failed to initialize map");
      console.error(error);
    }

    return () => {
      markers.current.forEach(marker => marker.remove());
      map.current?.remove();
      map.current = null;
    };
  }, [mapboxToken]);

  // Update markers when cities change
  useEffect(() => {
    if (!map.current) return;

    // Clear existing markers
    markers.current.forEach(marker => marker.remove());
    markers.current = [];

    // Add new markers
    cities.forEach((city) => {
      const isSelected = city.id === selectedCityId;
      const vibeColor = city.vibeScore > 70 ? '#00FF99' : city.vibeScore > 40 ? '#FF9933' : '#FF3131';
      
      const el = document.createElement('div');
      el.className = 'cyber-marker';
      el.innerHTML = `
        <div class="marker-ring ${isSelected ? 'selected' : ''}" style="--vibe-color: ${vibeColor}">
          <div class="marker-core"></div>
          <div class="marker-pulse"></div>
        </div>
      `;
      
      el.onclick = () => onSelectCity(city.id);

      const marker = new mapboxgl.Marker({ element: el })
        .setLngLat([city.coordinates[1], city.coordinates[0]])
        .addTo(map.current!);
      
      markers.current.push(marker);
    });

    // Add marker styles
    const styleId = 'cyber-marker-styles';
    if (!document.getElementById(styleId)) {
      const style = document.createElement('style');
      style.id = styleId;
      style.textContent = `
        .cyber-marker {
          cursor: pointer;
        }
        .marker-ring {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          border: 2px solid var(--vibe-color);
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(0, 0, 0, 0.6);
          transition: all 0.3s ease;
          position: relative;
        }
        .marker-ring.selected {
          width: 32px;
          height: 32px;
          box-shadow: 0 0 20px var(--vibe-color);
        }
        .marker-core {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: var(--vibe-color);
        }
        .marker-ring.selected .marker-core {
          width: 12px;
          height: 12px;
        }
        .marker-pulse {
          position: absolute;
          inset: -4px;
          border-radius: 50%;
          border: 1px solid var(--vibe-color);
          opacity: 0;
        }
        .marker-ring.selected .marker-pulse {
          animation: marker-pulse 2s ease-out infinite;
        }
        @keyframes marker-pulse {
          0% { transform: scale(1); opacity: 0.6; }
          100% { transform: scale(1.8); opacity: 0; }
        }
        
        /* Search pulse marker styles */
        .search-pulse-marker {
          pointer-events: none;
        }
        .pulse-ring {
          width: 60px;
          height: 60px;
          border-radius: 50%;
          border: 3px solid #00FF99;
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          animation: search-pulse 3s ease-out;
        }
        .pulse-core {
          width: 16px;
          height: 16px;
          border-radius: 50%;
          background: #00FF99;
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          box-shadow: 0 0 20px #00FF99;
        }
        @keyframes search-pulse {
          0% { 
            transform: translate(-50%, -50%) scale(0.3); 
            opacity: 1; 
          }
          50% {
            transform: translate(-50%, -50%) scale(1);
            opacity: 0.8;
          }
          100% { 
            transform: translate(-50%, -50%) scale(2); 
            opacity: 0; 
          }
        }
      `;
      document.head.appendChild(style);
    }
  }, [cities, selectedCityId, onSelectCity]);

  // Pan to selected city
  useEffect(() => {
    const city = cities.find(c => c.id === selectedCityId);
    if (city && map.current) {
      map.current.flyTo({
        center: [city.coordinates[1], city.coordinates[0]],
        zoom: 8,
        duration: 2000,
      });
    }
  }, [selectedCityId, cities]);

  // Listen for worldwide location search events
  useEffect(() => {
    const handleFlyToLocation = (event: CustomEvent) => {
      const { coordinates, name } = event.detail;
      if (map.current && coordinates) {
        // Add a temporary pulse marker at the searched location
        const pulseEl = document.createElement('div');
        pulseEl.className = 'search-pulse-marker';
        pulseEl.innerHTML = `
          <div class="pulse-ring"></div>
          <div class="pulse-core"></div>
        `;
        
        const tempMarker = new mapboxgl.Marker({ element: pulseEl })
          .setLngLat(coordinates)
          .addTo(map.current);
        
        // Remove the pulse marker after animation completes
        setTimeout(() => {
          tempMarker.remove();
        }, 3000);
        
        map.current.flyTo({
          center: coordinates,
          zoom: 12,
          duration: 2000,
          essential: true
        });
      }
    };

    window.addEventListener('flyToLocation', handleFlyToLocation as EventListener);
    return () => {
      window.removeEventListener('flyToLocation', handleFlyToLocation as EventListener);
    };
  }, []);

  const selectedCity = cities.find(c => c.id === selectedCityId);

  if (mapError || !mapboxToken) {
    return (
      <div className="relative w-full h-[500px] rounded-xl overflow-hidden border border-cyber-border bg-cyber-dark flex items-center justify-center">
        <div className="text-center p-8">
          <AlertTriangle className="w-12 h-12 text-neon-orange mx-auto mb-4" />
          <h3 className="text-lg font-bold text-foreground mb-2">Mapbox Token Required</h3>
          <p className="text-cyber-text text-sm max-w-md">
            Enter your Mapbox public token in the input field above to enable the interactive map.
            Get one at <span className="text-primary">mapbox.com</span>
          </p>
        </div>
        {/* Fallback grid visualization */}
        <div className="absolute inset-0 cyber-grid opacity-20" />
      </div>
    );
  }

  return (
    <div className={`relative w-full h-[500px] rounded-xl overflow-hidden border transition-all duration-700 shadow-2xl ${
      isUpdating 
        ? 'border-primary/40 glow-green' 
        : 'border-cyber-border'
    } bg-cyber-dark`}>
      {/* Map Container */}
      <div ref={mapContainer} className="w-full h-full" />
      
      {/* Overlay Effects */}
      <div className="absolute inset-0 pointer-events-none border border-cyber-border/20 rounded-xl" />
      <div className="scanline absolute inset-0 pointer-events-none" />

      {/* Synchronizing State */}
      <AnimatePresence>
        {isUpdating && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-10 flex items-center justify-center backdrop-blur-[2px] bg-primary/5"
          >
            <div className="flex flex-col items-center gap-3">
              <motion.div 
                animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.7, 0.3] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="w-24 h-24 rounded-full border border-primary/30 flex items-center justify-center"
              >
                <Target size={32} className="text-primary" />
              </motion.div>
              <div className="text-[10px] font-mono text-primary font-bold uppercase tracking-[0.4em]">
                Node Uplink Synchronizing...
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Left Status */}
      <div className="absolute top-4 left-4 flex flex-col gap-1 z-20">
        <div className="text-[10px] font-mono uppercase tracking-tight flex items-center gap-2 px-2 py-1 rounded backdrop-blur-md bg-background/60 border border-cyber-border text-cyber-text">
          <Wifi size={10} className={isUpdating ? 'text-primary' : 'text-cyber-muted'} />
          Live Telemetry: {isUpdating ? 'Ingesting Data' : 'Steady State'}
        </div>
        {isReverseGeocoding && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-[9px] font-mono uppercase tracking-tight flex items-center gap-2 px-2 py-1 rounded backdrop-blur-md bg-primary/20 border border-primary/40 text-primary"
          >
            <Target size={10} className="animate-spin" />
            Analyzing Location...
          </motion.div>
        )}
      </div>

      {/* Bottom Right Info */}
      <div className="absolute bottom-4 right-4 text-right z-20 px-3 py-2 rounded backdrop-blur-md bg-background/60 border border-cyber-border">
        <div className="text-[10px] font-mono font-bold uppercase text-cyber-text">Urban Intelligence Core v3.1</div>
        <div className="text-[9px] font-mono text-primary/60 uppercase tracking-widest mt-1">Satellite Relay: Enabled</div>
      </div>

      {/* Selected City HUD */}
      {selectedCity && (
        <motion.div 
          key={selectedCity.id}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 p-4 border border-primary/30 rounded-lg flex flex-col items-center gap-2 backdrop-blur-xl bg-background/40 z-20 pointer-events-none"
        >
          <div className="text-[10px] font-mono text-primary font-bold uppercase">{selectedCity.name} Core</div>
          <div className="text-2xl font-black text-foreground">{Math.round(selectedCity.vibeScore)}</div>
        </motion.div>
      )}
    </div>
  );
};

export default CyberMap;
