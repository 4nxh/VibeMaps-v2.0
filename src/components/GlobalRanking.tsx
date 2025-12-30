import React, { useMemo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus, Trophy, Medal, Award, Globe, Plus, X as XIcon, Edit2 } from 'lucide-react';
import { CityVibe } from '../types/vibe';

interface GlobalRankingProps {
  cities: CityVibe[];
  onCitySelect: (cityId: string) => void;
  selectedCityId: string;
  onRemoveCity?: (cityId: string) => void;
}

interface RankedCity extends CityVibe {
  rank: number;
  previousRank: number;
  rankChange: number;
}

const GlobalRanking: React.FC<GlobalRankingProps> = ({ cities, onCitySelect, selectedCityId, onRemoveCity }) => {
  const [rankedCities, setRankedCities] = useState<RankedCity[]>([]);
  const [previousRanks, setPreviousRanks] = useState<Map<string, number>>(new Map());
  const [editMode, setEditMode] = useState(false);

  // Calculate rankings
  const calculateRankings = useMemo(() => {
    const sorted = [...cities].sort((a, b) => b.vibeScore - a.vibeScore);
    return sorted.map((city, index) => ({
      ...city,
      rank: index + 1,
      previousRank: previousRanks.get(city.id) || index + 1,
      rankChange: (previousRanks.get(city.id) || index + 1) - (index + 1)
    }));
  }, [cities, previousRanks]);

  // Update rankings
  useEffect(() => {
    setRankedCities(calculateRankings);
    
    // Store current ranks for next comparison
    const newRanks = new Map<string, number>();
    calculateRankings.forEach(city => {
      newRanks.set(city.id, city.rank);
    });
    
    // Update previous ranks after a delay to show changes
    const timeout = setTimeout(() => {
      setPreviousRanks(newRanks);
    }, 1000);
    
    return () => clearTimeout(timeout);
  }, [calculateRankings]);

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Trophy className="text-yellow-400" size={20} />;
    if (rank === 2) return <Medal className="text-gray-300" size={20} />;
    if (rank === 3) return <Award className="text-amber-600" size={20} />;
    return <span className="text-cyber-muted font-mono text-sm">#{rank}</span>;
  };

  const getRankChangeIndicator = (change: number) => {
    if (change > 0) {
      return (
        <div className="flex items-center gap-1 text-green-500">
          <TrendingUp size={14} />
          <span className="text-xs font-mono">+{change}</span>
        </div>
      );
    }
    if (change < 0) {
      return (
        <div className="flex items-center gap-1 text-red-500">
          <TrendingDown size={14} />
          <span className="text-xs font-mono">{change}</span>
        </div>
      );
    }
    return (
      <div className="flex items-center gap-1 text-cyber-muted">
        <Minus size={14} />
        <span className="text-xs font-mono">0</span>
      </div>
    );
  };

  const getVibeColor = (score: number) => {
    if (score >= 80) return 'text-green-400';
    if (score >= 60) return 'text-yellow-400';
    if (score >= 40) return 'text-orange-400';
    return 'text-red-400';
  };

  const getVibeGradient = (score: number) => {
    if (score >= 80) return 'from-green-500/20 to-transparent';
    if (score >= 60) return 'from-yellow-500/20 to-transparent';
    if (score >= 40) return 'from-orange-500/20 to-transparent';
    return 'from-red-500/20 to-transparent';
  };

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Header */}
      <div className="p-6 border-b border-cyber-border bg-secondary/50">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3">
            <Globe className="text-primary" size={24} />
            <h2 className="text-xl font-mono font-black uppercase tracking-wider text-foreground">
              Global Vibe Rankings
            </h2>
          </div>
          <button
            onClick={() => setEditMode(!editMode)}
            className={`px-3 py-2 rounded-lg border transition-all duration-300 flex items-center gap-2 ${
              editMode 
                ? 'bg-primary/20 border-primary text-primary' 
                : 'bg-secondary border-cyber-border text-cyber-muted hover:text-foreground hover:border-primary/50'
            }`}
          >
            <Edit2 size={14} />
            <span className="text-xs font-mono uppercase">{editMode ? 'Done' : 'Edit'}</span>
          </button>
        </div>
        <p className="text-xs font-mono text-cyber-muted">
          {editMode ? 'Remove cities or search to add new ones' : `Live rankings • ${rankedCities.length} cities tracked`}
        </p>
      </div>

      {/* Rankings List */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-4">
        {editMode && (
          <div className="mb-4 p-4 rounded-lg border border-primary/30 bg-primary/5">
            <p className="text-xs font-mono text-cyber-muted">
              💡 <span className="text-primary">Tip:</span> Use the search bar at the top to add new cities from anywhere in the world!
            </p>
          </div>
        )}
        
        <AnimatePresence mode="popLayout">
          {rankedCities.map((city, index) => (
            <motion.div
              key={city.id}
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ 
                layout: { duration: 0.5, ease: "easeInOut" },
                opacity: { duration: 0.3 }
              }}
              className={`mb-3 rounded-xl border transition-all duration-300 relative group ${
                selectedCityId === city.id
                  ? 'border-primary bg-primary/10 shadow-lg shadow-primary/20'
                  : 'border-cyber-border bg-card hover:border-primary/50 hover:bg-secondary/50'
              } ${editMode ? 'pr-12' : ''}`}
            >
              {/* Remove Button (Edit Mode) */}
              {editMode && onRemoveCity && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveCity(city.id);
                  }}
                  className="absolute top-3 right-3 p-2 rounded-lg bg-destructive/20 border border-destructive/30 text-destructive hover:bg-destructive/30 transition-all duration-200 z-10"
                  title="Remove city"
                >
                  <XIcon size={14} />
                </button>
              )}

              <div 
                className={`p-4 ${editMode ? '' : 'cursor-pointer'}`}
                onClick={() => !editMode && onCitySelect(city.id)}
              >
                <div className="flex items-center justify-between mb-3">
                  {/* Rank & City Name */}
                  <div className="flex items-center gap-3">
                    <div className="w-12 flex items-center justify-center">
                      {getRankIcon(city.rank)}
                    </div>
                    <div>
                      <h3 className="font-mono font-black uppercase text-sm text-foreground">
                        {city.name}
                      </h3>
                      <p className="text-[10px] font-mono text-cyber-muted">
                        LAT: {city.coordinates[0].toFixed(2)} LON: {city.coordinates[1].toFixed(2)}
                      </p>
                    </div>
                  </div>

                  {/* Rank Change */}
                  {!editMode && (
                    <div className="flex flex-col items-end gap-1">
                      {getRankChangeIndicator(city.rankChange)}
                    </div>
                  )}
                </div>

                {/* Vibe Score Bar */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase text-cyber-muted">Vibe Score</span>
                    <span className={`text-lg font-mono font-black ${getVibeColor(city.vibeScore)}`}>
                      {Math.round(city.vibeScore)}
                    </span>
                  </div>
                  
                  {/* Progress Bar */}
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${city.vibeScore}%` }}
                      transition={{ duration: 0.8, ease: "easeOut" }}
                      className={`h-full bg-gradient-to-r ${getVibeGradient(city.vibeScore)}`}
                      style={{
                        background: city.vibeScore >= 80 ? 'linear-gradient(90deg, #10b981 0%, #34d399 100%)' :
                                   city.vibeScore >= 60 ? 'linear-gradient(90deg, #f59e0b 0%, #fbbf24 100%)' :
                                   city.vibeScore >= 40 ? 'linear-gradient(90deg, #f97316 0%, #fb923c 100%)' :
                                   'linear-gradient(90deg, #ef4444 0%, #f87171 100%)'
                      }}
                    />
                  </div>

                  {/* Component Scores */}
                  <div className="grid grid-cols-3 gap-2 mt-3">
                    <div className="text-center">
                      <div className="text-[9px] font-mono uppercase text-cyber-muted mb-1">Sentiment</div>
                      <div className="text-xs font-mono font-bold text-foreground">
                        {Math.round(city.sentimentComponent)}
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-[9px] font-mono uppercase text-cyber-muted mb-1">Activity</div>
                      <div className="text-xs font-mono font-bold text-foreground">
                        {Math.round(city.activityComponent)}
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-[9px] font-mono uppercase text-cyber-muted mb-1">Safety</div>
                      <div className="text-xs font-mono font-bold text-foreground">
                        {Math.round(city.safetyComponent)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Stats Footer */}
      <div className="p-4 border-t border-cyber-border bg-secondary/50">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-[10px] font-mono uppercase text-cyber-muted mb-1">Highest</div>
            <div className="text-sm font-mono font-black text-green-400">
              {rankedCities.length > 0 ? Math.round(rankedCities[0].vibeScore) : '-'}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-mono uppercase text-cyber-muted mb-1">Average</div>
            <div className="text-sm font-mono font-black text-foreground">
              {rankedCities.length > 0 
                ? Math.round(rankedCities.reduce((sum, c) => sum + c.vibeScore, 0) / rankedCities.length)
                : '-'
              }
            </div>
          </div>
          <div>
            <div className="text-[10px] font-mono uppercase text-cyber-muted mb-1">Lowest</div>
            <div className="text-sm font-mono font-black text-red-400">
              {rankedCities.length > 0 ? Math.round(rankedCities[rankedCities.length - 1].vibeScore) : '-'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GlobalRanking;
