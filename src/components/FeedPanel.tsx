import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FeedItem, NewsCategory } from '../types/vibe';
import { MessageSquare, Globe, Newspaper, ExternalLink, Loader2 } from 'lucide-react';

interface FeedPanelProps {
  items: FeedItem[];
  cityName?: string;
  stateName?: string;
  isLoading?: boolean;
}

const FeedPanel: React.FC<FeedPanelProps> = ({ items, cityName, stateName, isLoading = false }) => {
  // News is state level; the selected city only picks the state
  const newsPlace = stateName || cityName || 'India';
  const CATS: ('All' | NewsCategory)[] = ['All','Calm','Tense','Business','Tech','Sports','Culture','Civic','General'];
  const META: Record<string,{e:string;c:string}> = {All:{e:'✨',c:'linear-gradient(145deg,#bf5af2,#ff2d92)'},Calm:{e:'🌿',c:'#30d158'},Tense:{e:'🚨',c:'#ff453a'},Business:{e:'💼',c:'#0a84ff'},Tech:{e:'💻',c:'#5e5ce6'},Sports:{e:'🏆',c:'#ff9f0a'},Culture:{e:'🎭',c:'#ff375f'},Civic:{e:'🏛️',c:'#64d2ff'},General:{e:'📰',c:'#636366'}};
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
    const now = new Date();
    const sameDay = d.toDateString() === now.toDateString();
    const time = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
    return sameDay ? time : `${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}, ${time}`;
  };

  
  return (
    <div className="squircle overflow-hidden flex flex-col h-full bg-white/[.04] border border-white/10">
      <div className="px-4 pt-4 pb-2">
        <div className="flex justify-between items-center mb-3">
          <div className="flex items-center gap-2">
            <span className="solid-icon w-9 h-9 text-lg" style={{background:'linear-gradient(145deg,#ff375f,#ff9f0a)'}}>📰</span>
            <span className="text-[19px] font-bold tracking-tight">
              {newsPlace} News
            </span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            <span className="text-[10px] font-bold text-primary uppercase">
              {isLoading ? 'Loading…' : 'Live'}
            </span>
          </div>
        </div>
        
      </div>
      
      <div className="flex gap-2 px-4 py-3 overflow-x-auto no-scrollbar">
        {CATS.filter(c => c === 'All' || counts[c]).map(c => (
          <button key={c} onClick={() => setActive(c)}
            style={active===c?{background:META[c].c}:{}} className={`pill press shrink-0 min-h-11 px-3.5 py-2.5 text-[13px] font-semibold ${active===c?'text-white shadow-lg':'bg-white/10 text-white/75 hover:bg-white/15'}`}>
            {META[c].e} {c} · {counts[c] || 0}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-3 custom-scrollbar relative">
        {/* Loading Overlay */}
        <AnimatePresence>
          {isLoading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="absolute inset-0 flex flex-col items-center justify-center bg-background/90 backdrop-blur-md z-10"
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                className="relative"
              >
                <Loader2 size={48} className="text-primary" />
              </motion.div>
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="mt-4 text-sm font-semibold text-white/70"
              >
                Finding your vibe…
              </motion.p>
              <motion.div
                className="flex gap-1 mt-2"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
              >
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    className="w-2 h-2 rounded-full bg-primary"
                    animate={{
                      scale: [1, 1.2, 1],
                      opacity: [0.5, 1, 0.5],
                    }}
                    transition={{
                      duration: 1,
                      repeat: Infinity,
                      delay: i * 0.2,
                    }}
                  />
                ))}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div
          className="space-y-4"
          animate={{ 
            filter: isLoading ? 'blur(4px)' : 'blur(0px)',
            opacity: isLoading ? 0.5 : 1 
          }}
          transition={{ duration: 0.3 }}
        >
          <AnimatePresence mode="popLayout">
            {visible.map((item, i) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
                transition={{ 
                  type: "spring",
                  stiffness: 500,
                  damping: 50,
                  delay: i * 0.05
                }}
                className="p-4 squircle-sm bg-white/[.06] border border-white/10 hover:bg-white/[.09] transition group"
              >
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-2">
                  {item.source === 'News API' ? (
                    <Newspaper size={12} className="text-primary" />
                  ) : (
                    <MessageSquare size={12} className="text-neon-blue" />
                  )}
                  <span className="text-[13px] font-semibold text-white/85 truncate">{item.author}</span>
                </div>
                <span className="text-[12px] text-white/45">
                  {timeLabel(item.timestamp)}
                </span>
              </div>
              
              {item.imageUrl && <img src={item.imageUrl} alt="" loading="lazy" className="w-full h-36 object-cover rounded-2xl mb-3" onError={e=>{(e.target as HTMLImageElement).style.display='none'}} />}
              <p className="text-[15px] font-medium mb-2 leading-snug text-white/92">
                {item.content}
              </p>
              
              {/* Show external links */}
              <div className="flex gap-3 mb-2">
                
                {/* News article link */}
                {item.url && (
                  <a 
                    href={item.url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="pill press inline-flex items-center gap-1 px-3 py-1.5 text-[12px] font-semibold bg-[#0a84ff] text-white"
                  >
                    <ExternalLink size={10} />
                    <span>Read story</span>
                  </a>
                )}
              </div>

              <div className="flex justify-between items-center">
                <div style={{background:META[item.category||'General'].c}} className="pill px-2.5 py-1 text-[11px] font-bold text-white">
                  {META[item.category||'General'].e} {item.category || 'General'}
                </div>
                {item.provider && <div className="text-[11px] font-semibold text-white/45">{item.provider}</div>}
              </div>
            </motion.div>
          ))}
          </AnimatePresence>
          {visible.length === 0 && !isLoading && (
            <p className="text-xs text-cyber-muted text-center py-8">No {active} stories in {newsPlace} right now.</p>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default FeedPanel;
