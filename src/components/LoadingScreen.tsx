import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface LoadingScreenProps {
  onLoadingComplete: () => void;
}

const LoadingScreen = ({ onLoadingComplete }: LoadingScreenProps) => {
  const [phase, setPhase] = useState<'logo' | 'text' | 'wipe' | 'done'>('logo');

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase('text'), 300),
      setTimeout(() => setPhase('wipe'), 2500),
      setTimeout(() => {
        setPhase('done');
        onLoadingComplete();
      }, 3500),
    ];

    return () => timers.forEach(clearTimeout);
  }, [onLoadingComplete]);

  const titleText = "VIBE MAPS";
  const subtitleText = "URBAN SENTIMENT ANALYSIS";

  return (
    <AnimatePresence>
      {phase !== 'done' && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-background overflow-hidden"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* Animated wave rings */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            {[...Array(4)].map((_, i) => (
              <motion.div
                key={i}
                className="absolute rounded-full border-2 border-primary/30"
                initial={{ width: 100, height: 100, opacity: 0 }}
                animate={{
                  width: [100, 400 + i * 150],
                  height: [100, 400 + i * 150],
                  opacity: [0.8, 0],
                }}
                transition={{
                  duration: 2.5,
                  delay: i * 0.4,
                  repeat: Infinity,
                  ease: "easeOut",
                }}
              />
            ))}
          </div>

          {/* Text content */}
          <motion.div
            className="relative z-10 flex flex-col items-center"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          >
            {/* Animated title text */}
            <div className="flex items-center gap-1 overflow-hidden">
              {titleText.split('').map((char, i) => (
                <motion.span
                  key={i}
                  className={`text-4xl md:text-5xl font-bold tracking-wider ${
                    char === ' ' ? 'w-4' : i < 4 ? 'text-foreground' : 'text-primary'
                  }`}
                  initial={{ y: 50, opacity: 0 }}
                  animate={phase !== 'logo' ? { y: 0, opacity: 1 } : {}}
                  transition={{
                    duration: 0.4,
                    delay: i * 0.08,
                    ease: "easeOut",
                  }}
                >
                  {char === ' ' ? '\u00A0' : char}
                </motion.span>
              ))}
            </div>

            {/* Subtitle */}
            <div className="flex gap-[2px] mt-4 overflow-hidden">
              {subtitleText.split('').map((char, i) => (
                <motion.span
                  key={i}
                  className="text-sm md:text-base tracking-[0.3em] text-muted-foreground font-mono"
                  initial={{ y: 30, opacity: 0 }}
                  animate={phase !== 'logo' ? { y: 0, opacity: 1 } : {}}
                  transition={{
                    duration: 0.3,
                    delay: 0.8 + i * 0.03,
                    ease: "easeOut",
                  }}
                >
                  {char === ' ' ? '\u00A0' : char}
                </motion.span>
              ))}
            </div>

            {/* Loading bar */}
            <motion.div
              className="mt-8 h-1 bg-muted rounded-full overflow-hidden w-48"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
            >
              <motion.div
                className="h-full bg-primary rounded-full"
                initial={{ width: 0 }}
                animate={{ width: '100%' }}
                transition={{ duration: 1.5, delay: 1, ease: "easeInOut" }}
              />
            </motion.div>
          </motion.div>

          {/* Green wave wipe effect */}
          <motion.div
            className="absolute inset-0 z-20 bg-primary origin-left"
            initial={{ scaleX: 0 }}
            animate={phase === 'wipe' ? { scaleX: [0, 1, 1] } : {}}
            transition={{ duration: 0.8, ease: "easeInOut" }}
          />

          {/* Second wave to reveal content */}
          <motion.div
            className="absolute inset-0 z-30 bg-background origin-left"
            initial={{ scaleX: 0 }}
            animate={phase === 'wipe' ? { scaleX: [0, 0, 1] } : {}}
            transition={{ duration: 0.8, delay: 0.3, ease: "easeInOut" }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default LoadingScreen;
