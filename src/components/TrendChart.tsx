import React from 'react';
import { 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area 
} from 'recharts';
import { CityVibe } from '../types/vibe';
import { Info } from 'lucide-react';

interface TrendChartProps {
  city: CityVibe;
}

const TrendChart: React.FC<TrendChartProps> = ({ city }) => {
  const data = city.trend.map((val, i) => ({
    time: `${i}:00`,
    vibe: val
  }));

  return (
    <div className="border border-cyber-border p-6 rounded-xl h-[380px] flex flex-col bg-card">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xs font-bold uppercase tracking-widest text-cyber-muted">
          24H Vibe Projections
        </h3>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-primary" />
            <span className="text-[10px] text-cyber-text uppercase tracking-tighter">Live Path</span>
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorVibe" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid 
              strokeDasharray="3 3" 
              vertical={false} 
              stroke="hsl(var(--cyber-border))" 
            />
            <XAxis 
              dataKey="time" 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: 'hsl(var(--cyber-muted))', fontSize: 10 }} 
              interval={4}
            />
            <YAxis 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: 'hsl(var(--cyber-muted))', fontSize: 10 }}
              domain={[0, 100]}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'hsl(var(--cyber-darker))', 
                border: '1px solid hsl(var(--cyber-border))', 
                borderRadius: '4px', 
                fontSize: '10px',
                color: 'hsl(var(--foreground))'
              }}
              itemStyle={{ color: 'hsl(var(--primary))' }}
            />
            <Area 
              type="monotone" 
              dataKey="vibe" 
              stroke="hsl(var(--primary))" 
              fillOpacity={1} 
              fill="url(#colorVibe)" 
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Vibe Legend */}
      <div className="mt-4 pt-4 border-t border-cyber-border">
        <div className="flex items-center gap-2 mb-2">
          <Info size={12} className="text-primary" />
          <span className="text-[10px] font-black uppercase tracking-widest text-cyber-text">
            Energy Legend
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="flex flex-col gap-0.5">
            <span className="text-[9px] font-black text-destructive uppercase">0-30: Critical</span>
            <span className="text-[8px] text-cyber-muted leading-tight">High disruption, alert state.</span>
          </div>
          <div className="flex flex-col gap-0.5 px-2 border-x border-cyber-border">
            <span className="text-[9px] font-black text-neon-orange uppercase">31-70: Nominal</span>
            <span className="text-[8px] text-cyber-muted leading-tight">Steady activity, balanced news.</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[9px] font-black text-primary uppercase">71-100: Prime</span>
            <span className="text-[8px] text-cyber-muted leading-tight">Peak engagement, thriving flow.</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TrendChart;
