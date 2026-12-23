import React from 'react';
import { FeedItem, NewsCategory } from '../types/vibe';
import {
  Sparkles, Leaf, Flame, Briefcase, Cpu, Trophy, Music, Landmark, Newspaper,
  Loader2, ArrowUpRight, type LucideIcon,
} from 'lucide-react';

export type VibeFilter = 'All' | NewsCategory;

export const VIBE_META: Record<VibeFilter, { color: string; Icon: LucideIcon }> = {
  All: { color: '#ff2d78', Icon: Sparkles },
  Calm: { color: '#00b8a9', Icon: Leaf },
  Tense: { color: '#ff453a', Icon: Flame },
  Business: { color: '#ff9f0a', Icon: Briefcase },
  Tech: { color: '#0a84ff', Icon: Cpu },
  Sports: { color: '#30d158', Icon: Trophy },
  Culture: { color: '#bf5af2', Icon: Music },
  Civic: { color: '#ff7a1a', Icon: Landmark },
  General: { color: '#5e8bff', Icon: Newspaper },
};
export const VIBE_FILTERS = Object.keys(VIBE_META) as VibeFilter[];

export const vibeCounts = (items: FeedItem[]): Record<string, number> => {
  const c: Record<string, number> = { All: items.length };
  items.forEach(i => { const k = i.category || 'General'; c[k] = (c[k] || 0) + 1; });
  return c;
};

/** Solid-colour squircle vibe chips. Same height, icon and label centred on one baseline. */
export const VibeChips: React.FC<{
  counts: Record<string, number>;
  active: VibeFilter;
  onChange: (v: VibeFilter) => void;
  className?: string;
}> = ({ counts, active, onChange, className = '' }) => (
  <div className={`flex gap-2 overflow-x-auto no-scrollbar ${className}`} role="tablist" aria-label="News categories">
    {VIBE_FILTERS.filter(c => c === 'All' || counts[c]).map(c => {
      const { color, Icon } = VIBE_META[c];
      const selected = active === c;
      return (
        <button key={c} role="tab" aria-selected={selected} onClick={() => onChange(c)}
          className="press shrink-0 h-10 pl-1.5 pr-3 rounded-full flex items-center gap-2 text-[13px] leading-none font-semibold glass"
          style={selected ? { background: color, borderColor: 'transparent', color: '#fff', boxShadow: `0 8px 20px ${color}55` } : undefined}>
          <span className="solid-icon w-7 h-7 !rounded-[9px]" style={{ background: selected ? 'rgba(255,255,255,.25)' : color }}>
            <Icon size={15} strokeWidth={2.2} />
          </span>
          <span className={selected ? '' : 'text-white/85'}>{c}</span>
          <span className={`text-[11px] font-bold tabular-nums ${selected ? 'text-white/80' : 'text-white/40'}`}>{counts[c] || 0}</span>
        </button>
      );
    })}
  </div>
);

interface FeedPanelProps {
  items: FeedItem[];
  cityName?: string;
  stateName?: string;
  isLoading?: boolean;
  hasError: boolean;
  onRetry: () => void;
  active: VibeFilter;
  onActiveChange: (v: VibeFilter) => void;
}

const FeedPanel: React.FC<FeedPanelProps> = ({ items, cityName, stateName, isLoading = false, hasError, onRetry, active, onActiveChange }) => {
  const newsPlace = stateName || cityName || 'India';
  const counts = vibeCounts(items);
  const visible = active === 'All' ? items : items.filter(i => (i.category || 'General') === active);
  const [featured, ...rest] = visible;

  const timeLabel = (t: Date) => {
    const d = new Date(t);
    if (isNaN(d.getTime())) return '';
    const mins = Math.max(0, Math.round((Date.now() - d.getTime()) / 60000));
    if (mins < 60) return mins <= 1 ? 'Just now' : `${mins}m ago`;
    if (mins < 1440) return `${Math.round(mins / 60)}h ago`;
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };

  const categoryPill = (item: FeedItem) => {
    const cat = (item.category || 'General') as NewsCategory;
    const { color, Icon } = VIBE_META[cat];
    return (
      <span className="inline-flex items-center gap-1 h-6 pl-1 pr-2 rounded-full text-[11px] leading-none font-bold text-white shrink-0" style={{ background: color }}>
        <Icon size={12} strokeWidth={2.4} />{cat}
      </span>
    );
  };

  const wrap = (item: FeedItem, className: string, children: React.ReactNode) =>
    item.url
      ? <a key={item.id} href={item.url} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>
      : <article key={item.id} className={className}>{children}</article>;

  return (
    <section aria-label="News" className="px-4 pt-6 pb-4">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[22px] leading-7 font-bold tracking-tight">What&apos;s happening</h2>
          <p className="text-[13px] leading-5 text-white/55 truncate">{newsPlace} news</p>
        </div>
        {isLoading
          ? <Loader2 size={18} className="animate-spin text-[#64d2ff] shrink-0 mb-1" />
          : active !== 'All' && (
            <button onClick={() => onActiveChange('All')} className="press shrink-0 h-8 px-2 flex items-center text-[13px] font-semibold text-[#64d2ff]">See all</button>
          )}
      </div>

      {/* Chips live in the sheet below desktop; on desktop they sit over the map. */}
      <VibeChips counts={counts} active={active} onChange={onActiveChange} className="lg:hidden mt-3 -mx-4 px-4 pb-1" />

      <div className="mt-4 flex flex-col gap-3">
        {hasError && (
          <div role="alert" className="rounded-[20px] glass p-4 text-sm">
            <p>{items.length ? 'Could not refresh news. Showing earlier stories.' : 'News is temporarily unavailable.'}</p>
            <button onClick={onRetry} disabled={isLoading} className="press h-11 text-[#64d2ff] font-semibold">Retry</button>
          </div>
        )}
        {featured?.broaderCoverage && <h3 className="font-semibold">Broader coverage</h3>}
        {featured && wrap(featured, 'press block relative overflow-hidden rounded-[22px] glass min-h-[196px]',
          <>
            {featured.imageUrl
              ? <img src={featured.imageUrl} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover"
                  onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
              : <span className="absolute inset-0" style={{ background: `linear-gradient(140deg, ${VIBE_META[(featured.category || 'General') as NewsCategory].color} 0%, #0a1730 90%)` }} />}
            <span className="absolute inset-0 bg-gradient-to-t from-[#04091a]/95 via-[#04091a]/35 to-transparent" />
            <span className="relative flex flex-col justify-end min-h-[196px] p-4">
              <span className="flex items-center gap-2">
                {categoryPill(featured)}
                <span className="text-[12px] font-semibold text-white/80 truncate">{featured.provider || featured.author} · {timeLabel(featured.timestamp)}</span>
              </span>
              <span className="mt-2 text-[19px] leading-6 font-bold text-white line-clamp-3">{featured.content}</span>
            </span>
          </>)}

        {rest.map((item, index) => {
          const cat = (item.category || 'General') as NewsCategory;
          const { color, Icon } = VIBE_META[cat];
          return <React.Fragment key={item.id}>
            {item.broaderCoverage && !visible[index].broaderCoverage && <h3 className="mt-2 font-semibold">Broader coverage</h3>}
            {wrap(item, 'press flex items-stretch gap-3 rounded-[20px] glass p-3',
            <>
              {item.imageUrl
                ? <img src={item.imageUrl} alt="" loading="lazy" className="w-[92px] h-[92px] rounded-[16px] object-cover shrink-0 bg-white/[.06] self-center"
                    onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                : <span className="w-[92px] h-[92px] rounded-[16px] shrink-0 self-center flex items-center justify-center text-white" style={{ background: color }}>
                    <Icon size={34} strokeWidth={1.8} />
                  </span>}
              <span className="flex-1 min-w-0 flex flex-col py-0.5">
                <span className="flex items-center gap-2 min-w-0">
                  {categoryPill(item)}
                  <span className="text-[12px] leading-4 font-medium text-white/50 truncate">{timeLabel(item.timestamp)}</span>
                  <ArrowUpRight size={15} className="ml-auto shrink-0 text-white/35" />
                </span>
                <span className="mt-1.5 text-[15px] leading-5 font-semibold text-white/95 line-clamp-3">{item.content}</span>
                <span className="mt-auto pt-1.5 text-[12px] leading-4 font-medium text-white/50 truncate">{item.provider || item.author}</span>
              </span>
            </>)}
          </React.Fragment>;
        })}

        {!hasError && visible.length === 0 && (
          <div className="rounded-[20px] glass px-5 py-10 text-center">
            <p className="text-sm text-white/55">{isLoading ? 'Loading stories' : `No ${active === 'All' ? '' : active + ' '}stories in ${newsPlace} right now.`}</p>
          </div>
        )}
      </div>
      <p className="pt-4 text-[11px] leading-4 text-white/35">Sources: Currents, Google News, BBC and The Guardian. Weather by Open-Meteo.</p>
    </section>
  );
};
export default FeedPanel;
