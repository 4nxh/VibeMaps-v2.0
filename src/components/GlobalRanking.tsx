import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { CityVibe } from '../types/vibe';

interface Props { cities: CityVibe[]; onCitySelect: (id: string) => void; selectedCityId: string; onRemoveCity?: (id: string) => void; }

const GlobalRanking: React.FC<Props> = ({ cities, onCitySelect, selectedCityId, onRemoveCity }) => {
  const [editMode, setEditMode] = useState(false);
  const ranked = useMemo(() => [...cities].sort((a, b) => b.vibeScore - a.vibeScore), [cities]);
  return (
    <section className="h-full flex flex-col panel" aria-label="Places">
      <div className="px-4 pt-5 pb-3 flex items-center justify-between gap-3 border-b hairline">
        <div>
          <h2 className="text-[22px] leading-7 font-semibold tracking-tight">Places</h2>
          <p className="text-[13px] text-white/50">{ranked.length} saved · experimental scores</p>
        </div>
        <button onClick={() => setEditMode(!editMode)} className="press h-9 px-3 rounded-full glass text-sm font-semibold text-[#64d2ff] flex items-center">{editMode ? 'Done' : 'Edit'}</button>
      </div>
      <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-white/[.07]">
        {ranked.map((city, i) => (
          <div key={city.id} className={`flex items-center gap-3 px-4 py-3 ${selectedCityId === city.id ? 'bg-[#0a84ff]/15' : ''}`}>
            <span className="solid-icon w-9 h-9 !rounded-[11px] text-[14px] font-bold tabular-nums"
              style={{ background: ['#ff2d78','#ff9f0a','#0a84ff','#30d158','#bf5af2'][i % 5] }}>{i + 1}</span>
            <button onClick={() => !editMode && onCitySelect(city.id)} className="press flex-1 min-w-0 text-left">
              <span className="block text-[15px] font-semibold truncate">{city.name}</span>
              <span className="block text-[12px] text-white/45 truncate">{city.state || ''}</span>
            </button>
            <span className="h-8 px-2.5 rounded-full glass flex items-center text-[14px] font-bold tabular-nums">{Math.round(city.vibeScore)}</span>
            {editMode && cities.length > 1 && onRemoveCity && (
              <button aria-label={`Remove ${city.name}`} onClick={() => onRemoveCity(city.id)} className="press w-8 h-8 rounded-full bg-white/[.07] flex items-center justify-center text-white/70"><X size={15} /></button>
            )}
          </div>
        ))}
      </div>
      {editMode && <p className="px-4 py-3 text-[12px] text-white/50 border-t hairline">Use map search to add a place.</p>}
    </section>
  );
};
export default GlobalRanking;
