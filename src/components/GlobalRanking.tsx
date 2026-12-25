import React, { useMemo, useState } from 'react';
import { X } from '@phosphor-icons/react';
import { CityVibe } from '../types/vibe';

interface Props { cities: CityVibe[]; onCitySelect: (id: string) => void; selectedCityId: string; onRemoveCity?: (id: string) => void; }

const GlobalRanking: React.FC<Props> = ({ cities, onCitySelect, selectedCityId, onRemoveCity }) => {
  const [editMode, setEditMode] = useState(false);
  const ranked = useMemo(() => [...cities].sort((a, b) => b.vibeScore - a.vibeScore), [cities]);
  return (
    <section className="vm-places" aria-label="Places">
      <div className="px-4 pt-5 pb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-[22px] leading-7 font-semibold tracking-tight">Places</h2>
          <p className="text-[13px] text-white/50">{ranked.length} saved · experimental scores</p>
        </div>
        <button onClick={() => setEditMode(!editMode)} className="press h-11 px-4 rounded-full bg-[#2c2c2e] text-sm font-semibold text-[#0a84ff] flex items-center">{editMode ? 'Done' : 'Edit'}</button>
      </div>
      <div className="">
        {ranked.map((city, i) => (
          <div key={city.id} className={`flex items-center gap-3 px-4 py-3 ${selectedCityId === city.id ? 'bg-[#0a84ff]/15' : ''}`}>
            <span className="w-6 text-center text-[15px] font-semibold tabular-nums text-white/50">{i + 1}</span>
            <button onClick={() => !editMode && onCitySelect(city.id)} className="press flex-1 min-w-0 text-left">
              <span className="block text-[15px] font-semibold truncate">{city.name}</span>
              <span className="block text-[12px] text-white/45 truncate">{city.state || ''}</span>
            </button>
            <span className="h-8 px-2.5 flex items-center text-[14px] font-bold tabular-nums">{Math.round(city.vibeScore)}</span>
            {editMode && cities.length > 1 && onRemoveCity && (
              <button aria-label={`Remove ${city.name}`} onClick={() => onRemoveCity(city.id)} className="press w-11 h-11 rounded-full bg-white/[.07] flex items-center justify-center text-white/70"><X size={15} /></button>
            )}
          </div>
        ))}
      </div>
      {editMode && <p className="px-4 py-3 text-[12px] text-white/50">Use map search to add a place.</p>}
    </section>
  );
};
export default GlobalRanking;
