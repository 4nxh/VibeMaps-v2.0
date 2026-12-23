import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { Compass, Layers, Loader2, Minus, Plus } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { colors, Landmark } from '../lib/vibes';
import type { CityVibe, NewsCategory } from '../types/vibe';

interface Props {
  city: CityVibe;
  cities: CityVibe[];
  points: Landmark[];
  selected?: Landmark;
  category: NewsCategory;
  temperature?: number;
  onSelectCity: (id: string) => void;
  onInspect: (point: Landmark) => void;
  mapboxToken: string;
  onMapClick: (coordinates: [number, number], name: string, fullName: string, featureId: string) => void;
  recenter: number;
}

const streets = 'mapbox://styles/mapbox/navigation-night-v1';
const satellite = 'mapbox://styles/mapbox/satellite-streets-v12';
const lngLat = ([lat, lng]: [number, number]): [number, number] => [lng, lat];

function tintStreets(map: mapboxgl.Map) {
  for (const layer of map.getStyle().layers) {
    if (layer.type === 'background') map.setPaintProperty(layer.id, 'background-color', '#091124');
    if (layer.type === 'fill') {
      if (/^water$/.test(layer.id)) map.setPaintProperty(layer.id, 'fill-color', '#10254b');
      else if (/park|grass|wood/.test(layer.id)) map.setPaintProperty(layer.id, 'fill-color', '#0f2634');
    }
    if (layer.type === 'line' && /^(road|bridge|tunnel)-/.test(layer.id)) {
      const major = /motorway|trunk|primary/.test(layer.id);
      map.setPaintProperty(layer.id, 'line-color', major ? '#223c73' : '#17294d');
    }
  }
}

export default function CyberMap(props: Props) {
  const { city, cities, points, selected, temperature, category, mapboxToken, recenter } = props;
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<mapboxgl.Map>();
  const [error, setError] = useState('');
  const [finding, setFinding] = useState(false);
  const [aerial, setAerial] = useState(false);
  const callbacks = useRef(props);
  const request = useRef<AbortController>();
  useEffect(() => { callbacks.current = props; });
  const coords = points.map(p => p.coordinates.join(',')).join(';');
  const {data: readings} = useQuery<(number | null)[]>({
    queryKey: ['pin-temperatures', coords],
    enabled: Boolean(coords && map),
    queryFn: async ({signal}) => {
      const result = await fetch('/api/temperatures?points=' + encodeURIComponent(coords), {signal});
      if (!result.ok) throw new Error('No pin temperatures');
      return result.json();
    },
    staleTime: 1_800_000,
    retry: false,
  });

  useEffect(() => {
    if (!container.current || !mapboxToken) return;
    let instance: mapboxgl.Map;
    try {
      instance = new mapboxgl.Map({
        accessToken: mapboxToken, container: container.current, style: streets,
        center: lngLat(callbacks.current.city.coordinates), zoom: 11, projection: 'mercator',
      });
    } catch {
      setError('Map unavailable. Try a WebGL-enabled browser.');
      return;
    }
    setMap(instance);
    instance.on('style.load', () => {
      if (!instance.getStyle().name?.toLowerCase().includes('satellite')) tintStreets(instance);
    });
    instance.on('click', async event => {
      if ((event.originalEvent.target as Element).closest('.vm-pin')) return;
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      const {lat, lng} = event.lngLat.wrap();
      setFinding(true);
      setError('');
      try {
        const result = await fetch(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?access_token=${mapboxToken}&types=place,locality,region,country&limit=1`,
          {signal:controller.signal}
        );
        const feature = (await result.json()).features?.[0];
        if (!feature) throw new Error();
        if (!controller.signal.aborted) callbacks.current.onMapClick([lat,lng], feature.text, feature.place_name, feature.id);
      } catch {
        if (!controller.signal.aborted) setError('No place found here. Try another location.');
      } finally {
        if (!controller.signal.aborted) setFinding(false);
      }
    });

    return () => {
      request.current?.abort();
      instance.remove();
    };
  }, [mapboxToken]);

  useEffect(() => {
    if (!map) return;
    request.current?.abort();
    setFinding(false);
    setError('');
    const element = map.getContainer();
    const fit = (duration: number) => {
      if (!element.clientHeight || !element.clientWidth) return;
      map.resize();
      const small = element.clientHeight < 530;
      const padding = {top:small ? 122 : 162, bottom:small ? 60 : 90, left:54, right:76};
      if (points.length && element.clientHeight > 230) {
        const bounds = new mapboxgl.LngLatBounds();
        points.forEach(p => bounds.extend(lngLat(p.coordinates)));
        bounds.extend(lngLat(city.coordinates));
        map.fitBounds(bounds, {padding, maxZoom:14, duration, retainPadding:false});
      } else {
        map.flyTo({center:lngLat(city.coordinates), zoom:11, duration});
      }
    };
    fit(650);
    let width = element.clientWidth;
    let height = element.clientHeight;
    const resize = new ResizeObserver(() => {
      if (width === element.clientWidth && height === element.clientHeight) return;
      width = element.clientWidth;
      height = element.clientHeight;
      fit(0);
    });
    resize.observe(element);
    return () => resize.disconnect();
  }, [map, city.coordinates, points, recenter]);

  useEffect(() => {
    if (!map) return;
    const markers: mapboxgl.Marker[] = [];
    const add = (point: Landmark, active: boolean, temp: number | null | undefined, click: () => void) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('role', 'button');
      button.className = 'vm-pin';
      button.setAttribute('aria-pressed', String(active));
      button.setAttribute('aria-label', point.name + ' · ' + point.category);
      button.title = point.name + ' · ' + point.category;
      const icon = document.createElement('span');
      icon.className = 'vm-tile';
      icon.style.background = colors[point.category];
      const image = document.createElement('img');
      image.src = point.category === 'General' ? '/vibes/map.svg' : `/vibes/${point.category}.svg`;
      image.alt = '';
      icon.append(image);
      const label = document.createElement('span');
      label.className = 'vm-pin-label';
      label.textContent = point.name + (temp == null ? '' : ` · ${Math.round(temp)}°`);
      button.append(icon, label);
      button.onclick = e => {
        e.stopPropagation();
        request.current?.abort();
        setFinding(false);
        setError('');
        click();
      };
      markers.push(new mapboxgl.Marker({element:button}).setLngLat(lngLat(point.coordinates)).addTo(map));
    };
    const main = {name:city.name, coordinates:city.coordinates, category};
    const selectCity = () => callbacks.current.onSelectCity(city.id);
    if (selected) add(selected, true, temperature, () => callbacks.current.onInspect(selected));
    else add(main, true, temperature, selectCity);
    points.forEach((point, i) => {
      if (point !== selected) add(point, false, readings?.[i], () => callbacks.current.onInspect(point));
    });
    if (selected) add(main, false, null, selectCity);
    cities.filter(c => c.id !== city.id).forEach(c => {
      add({ ...c, category:'General' }, false, null, () => callbacks.current.onSelectCity(c.id));
    });

    // Keep the selected place first when pins collide at low zoom.
    const arrange = () => {
      const placed: {x:number; y:number; width:number}[] = [];
      for (const marker of markers) {
        const {x, y} = map.project(marker.getLngLat());
        const node = marker.getElement();
        const width = node.lastElementChild?.clientWidth || 44;
        const collision = placed.some(p => Math.abs(p.y-y) < 49 && Math.abs(p.x-x) < 48)
          || (placed.length > 0 && y > placed[0].y && y - placed[0].y < 74 && Math.abs(x - placed[0].x) < placed[0].width/2 + 21);
        node.hidden = collision;
        if (collision) continue;
        node.classList.toggle('icon-only', placed.some(p => Math.abs(p.y-y) < 76 && Math.abs(p.x-x) < (width+p.width)/2+5));
        placed.push({x,y,width});
      }
    };
    arrange();
    map.on('moveend', arrange);
    return () => {
      map.off('moveend', arrange);
      markers.forEach(marker => marker.remove());
    };
  }, [map, cities, city, selected, category, temperature, points, readings]);

  return <>
    <div ref={container} className="vm-canvas" />
    {map && <div className="vm-controls">
      <button className="vm-tile" aria-label={aerial ? 'Show map' : 'Show satellite'} aria-pressed={aerial}
        onClick={() => { map.setStyle(aerial ? streets : satellite); setAerial(!aerial); }}><Layers size={18}/></button>
      <button className="vm-tile" aria-label="Reset bearing" onClick={() => map.resetNorthPitch()}><Compass size={18}/></button>
      <button className="vm-tile mapboxgl-ctrl-zoom-in" aria-label="Zoom in" onClick={() => map.zoomIn()}><Plus size={20}/></button>
      <button className="vm-tile" aria-label="Zoom out" onClick={() => map.zoomOut()}><Minus size={20}/></button>
    </div>}
    {(finding || error || !mapboxToken) && <div role="status" className="vm-map-status">
      {finding ? <Loader2 className="animate-spin" size={16}/> : error || 'Map access is not configured.'}
      {error && map && <button onClick={() => setError('')}>Dismiss</button>}
    </div>}
  </>;
}
