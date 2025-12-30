import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FeedItem } from '../types/vibe';
import { Twitter, MessageSquare, Globe, Newspaper, ExternalLink, Loader2 } from 'lucide-react';

interface FeedPanelProps {
  items: FeedItem[];
  cityName?: string;
  isLoading?: boolean;
}

const FeedPanel: React.FC<FeedPanelProps> = ({ items, cityName, isLoading = false }) => {
  // Extract city name from feed items if not provided
  const extractedCity = cityName || items[0]?.content.split(':')[0] || 'City';
  
  // Create Twitter search URL for the city
  const twitterSearchUrl = `https://twitter.com/search?q=${encodeURIComponent(extractedCity)}&src=typed_query&f=live`;
  
  return (
    <div className="rounded-xl overflow-hidden flex flex-col h-full border border-cyber-border bg-card shadow-2xl">
      <div className="p-4 border-b border-cyber-border bg-secondary/50">
        <div className="flex justify-between items-center mb-3">
          <div className="flex items-center gap-2">
            <Globe size={16} className="text-primary" />
            <span className="text-xs font-black uppercase tracking-widest text-foreground">
              Live Ingestion Feed
            </span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            <span className="text-[10px] font-bold text-primary uppercase">
              {isLoading ? 'Loading' : 'Streaming'}
            </span>
          </div>
        </div>
        
        {/* Twitter Search Button */}
        <a
          href={twitterSearchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-primary/10 hover:bg-primary/20 border border-primary/30 transition-all duration-300 group"
        >
          <Twitter size={14} className="text-primary group-hover:scale-110 transition-transform" />
          <span className="text-[10px] font-black uppercase tracking-widest text-primary">
            View Live Tweets for {extractedCity}
          </span>
          <ExternalLink size={10} className="text-primary" />
        </a>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar relative">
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
                className="mt-4 text-sm font-mono text-primary uppercase tracking-widest"
              >
                Ingesting Data...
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
            {items.map((item, i) => (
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
                className="p-3 border border-cyber-border rounded bg-secondary/20 hover:border-cyber-text/30 transition-all duration-300 group"
              >
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-2">
                  {item.source === 'Twitter/X' ? (
                    <Twitter size={12} className="text-cyber-muted" />
                  ) : item.source === 'News API' ? (
                    <Newspaper size={12} className="text-primary" />
                  ) : (
                    <MessageSquare size={12} className="text-neon-blue" />
                  )}
                  <span className="text-[10px] font-bold text-cyber-text">{item.author}</span>
                </div>
                <span className="text-[9px] font-mono text-cyber-muted">
                  {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              
              <p className="text-xs mb-2 leading-relaxed text-secondary-foreground">
                {item.content}
              </p>
              
              {/* Show external links */}
              <div className="flex gap-3 mb-2">
                {/* Twitter/X search link */}
                {item.source === 'Twitter/X' && (
                  <a 
                    href={`https://twitter.com/search?q=${encodeURIComponent(item.content)}&src=typed_query&f=live`}
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-[9px] text-cyan-400 hover:text-cyan-300 transition-colors"
                  >
                    <Twitter size={10} />
                    <span>Search on X</span>
                  </a>
                )}
                
                {/* News article link */}
                {item.url && (
                  <a 
                    href={item.url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-[9px] text-primary hover:text-primary/80 transition-colors"
                  >
                    <ExternalLink size={10} />
                    <span>Read full article</span>
                  </a>
                )}
              </div>

              <div className="flex justify-between items-center">
                <div className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-tighter ${
                  item.sentiment === 'Positive' 
                    ? 'bg-primary/10 text-primary' 
                    : item.sentiment === 'Negative'
                    ? 'bg-destructive/10 text-destructive'
                    : 'bg-cyber-border text-cyber-text'
                }`}>
                  {item.sentiment}
                </div>
                <div className="text-[9px] font-bold uppercase text-cyber-muted group-hover:text-primary transition-colors">
                  Score: {item.sentimentScore.toFixed(2)}
                </div>
              </div>
            </motion.div>
          ))}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
};

export default FeedPanel;
