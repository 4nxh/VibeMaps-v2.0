import { useState, type ReactNode } from 'react';
import { Loader2, Newspaper } from 'lucide-react';
import { colors } from '../lib/vibes';
import type { FeedItem } from '../types/vibe';

function age(date: Date) {
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000);
  if (date.getTime() <= 0) return '';
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  return date.toLocaleDateString('en', { day: 'numeric', month: 'short' });
}

function Story({ item }: { item: FeedItem }) {
  const [failedUrl, setFailedUrl] = useState<string>();
  const hasPhoto = Boolean(item.imageUrl && item.imageUrl !== failedUrl);
  const category = item.category || 'General';
  const color = colors[category];
  return (
    <a className="story" data-photo={hasPhoto} href={item.url} target="_blank" rel="noopener noreferrer">
      <div className="story-image" style={{ backgroundColor: color }}>
        {hasPhoto
          ? <img className="cover" loading="lazy" referrerPolicy="no-referrer" src={item.imageUrl} alt="" onError={() => setFailedUrl(item.imageUrl)} />
          : <div className="story-art" aria-hidden="true">
              {category === 'General' ? <Newspaper size={58} /> : <img width="76" src={`/vibes/${category}.svg`} alt="" />}
            </div>}
        <span className="vibe-label" style={{background:color}}>{category}</span>
      </div>
      <div className="story-caption">
        <p className="vm-label">{[item.author || item.provider, age(item.timestamp)].filter(Boolean).join(' · ')}</p>
        <h3>{item.content}</h3>
      </div>
    </a>
  );
}

interface Props {
  placeInfo: ReactNode;
  items: FeedItem[];
  region: string;
  isLoading: boolean;
  hasError: boolean;
  onRetry: () => void;
  onClear?: () => void;
}

export default function FeedPanel({ items, placeInfo, region, isLoading, hasError, onRetry, onClear }: Props) {
  const local = items.filter(item => !item.broaderCoverage);
  // Lead with a recent local photo when available. Keep older and broader stories in order.
  const lead = local.findIndex(item => item.imageUrl && Date.now() - item.timestamp.getTime() < 86400000);
  if (lead > 0) local.unshift(...local.splice(lead, 1));
  const other = items.filter(item => item.broaderCoverage);
  return (
    <section className="vm-feed" aria-label="News">
      <header>
        <h2>{region} news</h2>
        <span className="vm-mono" aria-live="polite">{isLoading ? <Loader2 size={16} className="animate-spin" /> :
          `${items.length} ${items.length === 1 ? 'story' : 'stories'}`}</span>
      </header>
      {placeInfo}
      {hasError && <div role="alert" className="vm-message">
        {items.length ? 'Could not refresh news. Showing earlier stories.' : 'News is temporarily unavailable.'}
        <button onClick={onRetry} disabled={isLoading}>Retry</button>
      </div>}
      {!items.length && !hasError && <div className="vm-message">{isLoading ? 'Loading stories…' :
        <>No matching stories in {region} right now.{onClear && <button onClick={onClear}>Show all</button>}</>}</div>}
      {local.map(item => <Story item={item} key={item.id} />)}
      {!local.length && other.length > 0 && <p className="vm-local-empty">No matching stories in {region} right now.</p>}
      {other.length > 0 && <h3 className="vm-label">Broader coverage</h3>}
      {other.map(item => <Story item={item} key={item.id} />)}
      <p className="vm-source">News for {region} from the publishers listed above. Weather by <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>.</p>
    </section>
  );
}
