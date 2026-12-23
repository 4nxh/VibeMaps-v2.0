import type { CityVibe, NewsCategory } from '../types/vibe';

export const colors: Record<NewsCategory, string> = {
  Calm: '#30D158', Tense: '#FF453A', Business: '#FFD60A', Tech: '#0A84FF',
  Sports: '#FF9F0A', Culture: '#FF375F', Civic: '#64D2FF', General: '#AAC7FF'
};
export const categories = Object.keys(colors) as NewsCategory[];
export type VibeFilter = 'All' | NewsCategory;
export type Landmark = {
  name: string;
  coordinates: [number, number];
  category: NewsCategory;
};

// Editorial points of interest. Temperatures and regional headlines come from the live services.
const districts: Record<string, Landmark[]> = {
  'San Francisco': [
    { name: 'Embarcadero', coordinates: [37.7955, -122.3937], category: 'Calm' },
    { name: 'FiDi', coordinates: [37.7946, -122.4037], category: 'Business' },
    { name: 'SoMa', coordinates: [37.7785, -122.398], category: 'Tech' },
    { name: 'Civic Center', coordinates: [37.7793, -122.4193], category: 'Civic' },
    { name: 'Mission', coordinates: [37.7599, -122.4148], category: 'Culture' },
    { name: 'Mission Bay', coordinates: [37.768, -122.3877], category: 'Sports' },
    { name: 'Union Sq', coordinates: [37.788, -122.4075], category: 'Tense' },
  ],
  Delhi: [
    { name: 'Lodhi Garden', coordinates: [28.5931, 77.2197], category: 'Calm' },
    { name: 'Connaught Place', coordinates: [28.6315, 77.2167], category: 'Business' },
    { name: 'Nehru Place', coordinates: [28.5491, 77.2517], category: 'Tech' },
    { name: 'Red Fort', coordinates: [28.6562, 77.241], category: 'Culture' },
    { name: 'Talkatora Stadium', coordinates: [28.6216, 77.192], category: 'Sports' },
    { name: 'Supreme Court', coordinates: [28.622, 77.2395], category: 'Civic' },
    { name: 'Buddha Jayanti Park', coordinates: [28.612, 77.175], category: 'Calm' },
  ],
  Mumbai: [
    { name: 'Juhu Beach', coordinates: [19.0988, 72.8264], category: 'Calm' },
    { name: 'Bandra Kurla', coordinates: [19.066, 72.869], category: 'Business' },
    { name: 'Sion Fort', coordinates: [19.047, 72.867], category: 'Culture' },
    { name: 'Mumbai University', coordinates: [19.073, 72.858], category: 'Civic' },
    { name: 'Powai', coordinates: [19.1197, 72.905], category: 'Tech' },
  ],
  Bangalore: [
    { name: 'Cubbon Park', coordinates: [12.9763, 77.5929], category: 'Calm' },
    { name: 'Lalbagh', coordinates: [12.9507, 77.5848], category: 'Calm' },
    { name: 'Indiranagar', coordinates: [12.9784, 77.6408], category: 'Culture' },
    { name: 'Koramangala', coordinates: [12.9352, 77.6245], category: 'Tech' },
    { name: 'Palace Grounds', coordinates: [13.004, 77.59], category: 'Culture' },
  ],
};

const empty: Landmark[] = [];
export function nearby(city: CityVibe) {
  const name = city.name === 'Bengaluru' ? 'Bangalore' : city.name === 'New Delhi' ? 'Delhi' : city.name;
  const points = districts[name];
  if (!Array.isArray(points)) return empty;
  const [lat, lng] = points[0].coordinates;
  return Math.abs(city.coordinates[0] - lat) < .2 && Math.abs(city.coordinates[1] - lng) < .2 ? points : empty;
}
