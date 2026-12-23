import React, { useMemo, useState } from 'react';
import { FeedItem, NewsCategory } from '../types/vibe';
import { ChevronRight, Loader2 } from 'lucide-react';

interface FeedPanelProps { items: FeedItem[]; cityName?: string; stateName?: string; isLoading?: boolean; }

const FeedPanel: React.FC<FeedPanelProps> = ({ items, cityName, stateName, isLoading = false }) => {
  const newsPlace = stateName || cityName || 'India';
  const CATS: ('All' | NewsCategory)[] = ['All','Calm','Tense','Business','Tech','Sports','Culture','Civic','General'];
  const [active, setActive] = useState<'All' | NewsCategory>('All');
  const counts = useMemo(() => {
    const c: Record<string, number> = { All: items.length };
    items.forEach(i => { const k = i.category || 'General'; c[k] = (c[k] || 0) + 1; });
    return c;
  }, [items]);
  const visible = active === 'All' ? items : items.filter(i => (i.category || 'General') === active);
  const timeLabel = (t: Date) => {
    const d = new Date(t);
    if (isNaN(d.getTime())) return '';
    const mins = Math.max(0, Math.round((Date.now() - d.getTime()) / 60000));
    if (mins < 60) return mins <= 1 ? 'Just now' : `${mins}m ago`;
    if (mins < 1440) return `${Math.round(mins / 60)}h ago`;
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };

  return (
    <section aria-label="News">
      <div className="px-5 pt-5 pb-3 flex items-baseline justify-between gap-3">
        <div>
          <h2 className="text-[22px] leading-7 font-semibold tracking-tight">{newsPlace}</h2>
          <p className="text-[13px] text-white/50">Top stories</p>
        </div>
        {isLoading && <Loader2 size={16} className="animate-spin text-[#0a84ff] shrink-0" />}
      </div>

      <div className="flex gap-2 px-5 pb-3 overflow-x-auto no-scrollbar" role="tablist" aria-label="News categories">
        {CATS.filter(c => c === 'All' || counts[c]).map(c => (
          <button key={c} role="tab" aria-selected={active === c} onClick={() => setActive(c)}
            className={`press shrink-0 min-h-9 px-3.5 rounded-full text-[13px] font-medium ${active === c ? 'bg-[#0a84ff] text-white' : 'bg-white/[.07] text-white/70 hover:bg-white/[.11]'}`}>
            {c} <span className={active === c ? 'text-white/75' : 'text-white/40'}>{counts[c] || 0}</span>
          </button>
        ))}
      </div>

      <div className="divide-y divide-white/[.07] border-t hairline">
        {visible.map(item => {
          const row = (
            <>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0a84ff]">{item.provider || item.author}</p>
                <h3 className="mt-1 text-[15px] leading-5 font-semibold text-white/95 line-clamp-3">{item.content}</h3>
                <p className="mt-1.5 text-[12px] text-white/45">{item.category || 'General'} · {timeLabel(item.timestamp)}</p>
              </div>
              {item.imageUrl
                ? <img src={item.imageUrl} alt="" loading="lazy" className="w-[72px] h-[72px] rounded-xl object-cover shrink-0 bg-white/[.06]" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                : <ChevronRight size={16} className="text-white/30 shrink-0 mt-1" />}
            </>
          );
          return item.url ? (
            <a key={item.id} href={item.url} target="_blank" rel="noopener noreferrer" className="press flex gap-3 px-5 py-4 hover:bg-white/[.03]">{row}</a>
          ) : (
            <article key={item.id} className="flex gap-3 px-5 py-4">{row}</article>
          );
        })}
        {visible.length === 0 && !isLoading && (
          <p className="px-5 py-10 text-center text-sm text-white/45">No {active} stories in {newsPlace} right now.</p>
        )}
        {visible.length === 0 && isLoading && (
          <p className="px-5 py-10 text-center text-sm text-white/45">Loading stories</p>
        )}
      </div>
      <p className="px-5 py-4 text-[11px] leading-4 text-white/35">Sources: Currents, Google News, BBC and The Guardian. Weather by Open-Meteo.</p>
    </section>
  );
};
export default FeedPanel;
