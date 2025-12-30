import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useSpring } from 'framer-motion';
import { 
  Radar, 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  ResponsiveContainer 
} from 'recharts';
import { CityVibe } from '../types/vibe';
import { TrendingUp, Zap, Shield, Heart, RefreshCcw } from 'lucide-react';

interface VibeScorecardProps {
  city: CityVibe;
  isUpdating?: boolean;
}

const AnimatedNumber = ({ value }: { value: number }) => {
  const spring = useSpring(value, { stiffness: 40, damping: 15 });
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    spring.set(value);
  }, [value, spring]);

  useEffect(() => {
    const unsubscribe = spring.on("change", (latest) => {
      setDisplayValue(Math.round(latest));
    });
    return () => unsubscribe();
  }, [spring]);

  return <>{displayValue}</>;
};

const MetricRow = ({ 
  icon, 
  label, 
  value, 
  color, 
  isUpdating 
}: { 
  icon: React.ReactNode;
  label: string;
  value: number;
  color: string;
  isUpdating?: boolean;
}) => {
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-[10px] font-bold uppercase">
        <div className="flex items-center gap-2">
          {icon}
          <span className="tracking-wider text-cyber-text">{label}</span>
        </div>
        <motion.div 
          animate={isUpdating ? { scale: [1, 1.1, 1] } : {}}
          className="font-mono text-foreground"
        >
          <AnimatedNumber value={Math.round(value)} />%
        </motion.div>
      </div>
      <div className="h-1 w-full rounded-full overflow-hidden relative border bg-secondary/50 border-cyber-border/30">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ type: "spring", stiffness: 60, damping: 20 }}
          className="h-full relative z-10 rounded-full" 
          style={{ backgroundColor: color, boxShadow: `0 0 10px ${color}44` }}
        >
          {isUpdating && (
            <motion.div 
              animate={{ x: ['-100%', '200%'] }}
              transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
              className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent"
            />
          )}
        </motion.div>
      </div>
    </div>
  );
};

const VibeScorecard: React.FC<VibeScorecardProps> = ({ city, isUpdating = false }) => {
  const radarData = [
    { subject: 'Sentiment', A: city.sentimentComponent, fullMark: 100 },
    { subject: 'Activity', A: city.activityComponent, fullMark: 100 },
    { subject: 'Safety', A: city.safetyComponent, fullMark: 100 },
  ];

  const getVibeStatus = (score: number) => {
    if (score > 75) return { label: 'PEAK VIBE', colorClass: 'text-primary', glow: true };
    if (score > 50) return { label: 'STEADY', colorClass: 'text-cyber-text', glow: false };
    return { label: 'TURBULENT', colorClass: 'text-destructive', glow: true };
  };

  const getVibeRanking = (score: number) => {
    if (score >= 85) return { label: 'EXCELLENT', colorClass: 'text-primary', bgClass: 'bg-primary/10' };
    if (score >= 65) return { label: 'BETTER', colorClass: 'text-primary/80', bgClass: 'bg-primary/5' };
    if (score >= 45) return { label: 'GOOD', colorClass: 'text-neon-blue', bgClass: 'bg-neon-blue/10' };
    if (score >= 25) return { label: 'AVERAGE', colorClass: 'text-neon-orange', bgClass: 'bg-neon-orange/10' };
    return { label: 'BAD', colorClass: 'text-destructive', bgClass: 'bg-destructive/10' };
  };

  const status = getVibeStatus(city.vibeScore);
  const ranking = getVibeRanking(city.vibeScore);

  return (
    <div className={`p-6 rounded-xl relative overflow-hidden h-full flex flex-col border transition-all duration-700 bg-card ${
      isUpdating ? 'border-primary/40 glow-green' : 'border-cyber-border'
    }`}>
      {/* Real-time Indicator Line */}
      <div className="absolute top-0 left-0 w-full h-0.5 overflow-hidden">
        <AnimatePresence>
          {isUpdating && (
            <motion.div 
              initial={{ x: '-100%' }}
              animate={{ x: '100%' }}
              exit={{ opacity: 0 }}
              transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
              className="w-1/2 h-full bg-gradient-to-r from-transparent via-primary to-transparent shadow-[0_0_10px_hsl(var(--primary))]"
            />
          )}
        </AnimatePresence>
      </div>

      <div className="flex justify-between items-start mb-6">
        <div>
          <h2 className="text-2xl font-black uppercase tracking-tighter flex items-center gap-3 text-foreground">
            {city.name}
            <AnimatePresence>
              {isUpdating && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.5 }}
                >
                  <RefreshCcw size={16} className="text-primary animate-spin" />
                </motion.div>
              )}
            </AnimatePresence>
          </h2>
          <div className="flex items-center gap-2 mt-1">
            <div className={`text-[10px] font-mono font-bold flex items-center gap-1.5 ${status.colorClass}`}>
              <motion.div 
                animate={{ 
                  opacity: status.glow ? [0.4, 1, 0.4] : 1,
                  scale: status.glow ? [0.8, 1.2, 0.8] : 1
                }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="w-1.5 h-1.5 rounded-full bg-current" 
              />
              {status.label}
            </div>
            <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold ${ranking.colorClass} ${ranking.bgClass}`}>
              {ranking.label}
            </span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-4xl font-black font-mono leading-none tracking-tighter text-foreground">
            <AnimatedNumber value={Math.round(city.vibeScore)} />
          </div>
          <div className="text-[10px] uppercase font-bold tracking-widest mt-1 text-cyber-muted">
            Current Index
          </div>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
        <div className="h-[200px] w-full relative">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
              <PolarGrid stroke="hsl(var(--cyber-border))" strokeOpacity={0.5} />
              <PolarAngleAxis 
                dataKey="subject" 
                tick={(props) => {
                  const { x, y, payload } = props;
                  const data = radarData.find(d => d.subject === payload.value);
                  const value = data?.A || 0;
                  const colors: Record<string, string> = {
                    'Sentiment': '#FF3131',
                    'Activity': '#00FF99',
                    'Safety': '#3b82f6'
                  };
                  return (
                    <g transform={`translate(${x},${y})`}>
                      <text
                        x={0}
                        y={0}
                        dy={-8}
                        textAnchor="middle"
                        fill={colors[payload.value] || 'hsl(var(--cyber-muted))'}
                        fontSize={11}
                        fontWeight="bold"
                        style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}
                      >
                        {payload.value}
                      </text>
                      <text
                        x={0}
                        y={0}
                        dy={6}
                        textAnchor="middle"
                        fill="hsl(var(--foreground))"
                        fontSize={12}
                        fontWeight="bold"
                        fontFamily="monospace"
                      >
                        {Math.round(value)}%
                      </text>
                    </g>
                  );
                }}
              />
              <Radar
                name="Score"
                dataKey="A"
                stroke={city.vibeScore > 50 ? "hsl(var(--primary))" : "hsl(var(--destructive))"}
                fill={city.vibeScore > 50 ? "hsl(var(--primary))" : "hsl(var(--destructive))"}
                fillOpacity={0.3}
                animationBegin={0}
                animationDuration={800}
                isAnimationActive={true}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        <div className="space-y-5">
          <MetricRow 
            icon={<Heart size={14} className="text-destructive" />} 
            label="Sentiment" 
            value={city.sentimentComponent} 
            color="#FF3131"
            isUpdating={isUpdating}
          />
          <MetricRow 
            icon={<Zap size={14} className="text-primary" />} 
            label="Activity" 
            value={city.activityComponent} 
            color="#00FF99"
            isUpdating={isUpdating}
          />
          <MetricRow 
            icon={<Shield size={14} className="text-neon-blue" />} 
            label="Safety" 
            value={city.safetyComponent} 
            color="#3b82f6"
            isUpdating={isUpdating}
          />
        </div>
      </div>

      <motion.div 
        animate={{ 
          backgroundColor: isUpdating 
            ? 'rgba(0, 255, 153, 0.05)' 
            : 'rgba(0, 0, 0, 0.4)',
          borderColor: isUpdating 
            ? 'rgba(0, 255, 153, 0.2)' 
            : 'rgba(39, 39, 42, 0.5)'
        }}
        className="mt-6 p-3 rounded border transition-all duration-500"
      >
        <div className="flex items-center gap-2 mb-2">
          <TrendingUp size={14} className={isUpdating ? 'text-primary' : 'text-cyber-muted'} />
          <span className="text-[10px] font-bold uppercase text-cyber-text">Tactical Synthesis</span>
        </div>
        <p className="text-[11px] leading-relaxed italic h-12 overflow-hidden text-cyber-text">
          {isUpdating ? (
            <motion.span animate={{ opacity: [0.5, 1, 0.5] }} transition={{ repeat: Infinity, duration: 1.5 }}>
              Receiving telemetry... Analyzing local news streams and social engagement clusters for {city.name}.
            </motion.span>
          ) : (
            `"${city.name} metrics showing ${city.vibeScore > 70 ? 'strong resilience' : city.vibeScore < 40 ? 'significant disruption' : 'nominal urban activity'}. ${city.sentimentComponent > 65 ? 'Social sentiment leans heavily optimistic' : 'Community sentiment is currently in flux'}."`
          )}
        </p>
      </motion.div>
    </div>
  );
};

export default VibeScorecard;
