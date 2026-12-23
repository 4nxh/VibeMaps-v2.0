import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { CityVibe } from '../types/vibe';

interface Props { cities: CityVibe[]; onCitySelect: (id: string) => void; selectedCityId: string; onRemoveCity?: (id: string) => void; }

const GlobalRanking: React.FC<Props> = ({ cities, onCitySelect, selectedCityId, onRemoveCity }) => {
  const [editMode, setEditMode] = useState(false);
  const ranked = useMemo(() => [...cities].sort((a, b) => b.vibeScore - a.vibeScore), [cities]);
  return (
    <section className="h-full flex flex-col panel" aria-label="Places">
      <div className="px-5 pt-5 pb-3 flex items-start justify-between gap-3 border-b hairline">
        <div>
          <h2 className="text-[22px] leading-7 font-semibold tracking-tight">Places</h2>
          <p className="text-[13px] text-white/50">{ranked.length} saved · ranked by vibe score</p>
        </div>
        <button onClick={() => setEditMode(!editMode)} className="press text-sm font-medium text-[#0a84ff] px-2 py-1">{editMode ? 'Done' : 'Edit'}</button>
      </div>
      <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-white/[.07]">
        {ranked.map((city, i) => (
          <div key={city.id} className={`flex items-center gap-3 px-5 py-3.5 ${selectedCityId === city.id ? 'bg-[#0a84ff]/10' : ''}`}>
            <span className="w-6 text-sm text-white/40 tabular-nums">{i + 1}</span>
            <button onClick={() => !editMode && onCitySelect(city.id)} className="press flex-1 min-w-0 text-left">
              <span className="block text-[15px] font-semibold truncate">{city.name}</span>
              <span className="block text-[12px] text-white/45 truncate">{city.state || ''}</span>
            </button>
            <span className="text-[15px] font-semibold tabular-nums">{Math.round(city.vibeScore)}</span>
            {editMode && onRemoveCity && (
              <button aria-label={`Remove ${city.name}`} onClick={() => onRemoveCity(city.id)} className="press w-8 h-8 rounded-full bg-white/[.07] flex items-center justify-center text-white/70"><X size={15} /></button>
            )}
          </div>
        ))}
      </div>
      {editMode && <p className="px-5 py-3 text-[12px] text-white/45 border-t hairline">Search above to add a place.</p>}
    </section>
  );
};
export default GlobalRanking;
