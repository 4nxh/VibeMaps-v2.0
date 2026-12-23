import { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import './LoadingScreen.css';

export default function LoadingScreen({ onLoadingComplete }: { onLoadingComplete: () => void }) {
  const reduce = useReducedMotion();
  useEffect(() => {
    // Show one full float cycle while the map and data load underneath.
    const timer = window.setTimeout(onLoadingComplete, reduce ? 300 : 3200);
    return () => window.clearTimeout(timer);
  }, [onLoadingComplete, reduce]);

  return (
    <motion.div className="vm-loading fixed inset-0 z-[200] flex items-center justify-center overflow-hidden"
      role="status" exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : .25 }}>
      <section aria-label="VibeMaps loading" className="flex flex-col items-center justify-center gap-6 text-center">
        <div className="relative w-72 h-72 flex items-center justify-center">
          <span className="animate-sonar-1 absolute w-56 h-56 rounded-full border-2 border-[#0A84FF]/40 pointer-events-none" aria-hidden="true"></span>
          <span className="animate-sonar-2 absolute w-56 h-56 rounded-full border-2 border-[#30D158]/[.35] pointer-events-none" aria-hidden="true"></span>
          <svg className="animate-sparkle-a absolute top-5 left-6 w-6 h-6 pointer-events-none" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" fill="#FFD60A"></path>
          </svg>
          <svg className="animate-sparkle-b absolute top-10 right-4 w-5 h-5 pointer-events-none" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z" fill="#64D2FF"></path>
          </svg>
          <svg className="animate-sparkle-c absolute bottom-10 left-8 w-4 h-4 pointer-events-none" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z" fill="#30D158"></path>
          </svg>
          <div className="animate-pin-stage relative z-10 w-60 h-60 flex items-center justify-center">
            <img src="/logo.png" alt="VibeMaps mascot logo" className="w-full h-full object-cover select-none" />
          </div>
          <div className="animate-pin-shadow absolute bottom-3 w-24 h-3 rounded-full bg-[#060B18]/90" aria-hidden="true"></div>
        </div>
        <div className="animate-text-rise flex flex-col items-center gap-2">
          <h1 className="text-[48px] leading-[52px] font-bold tracking-tight">
            VibeMaps
          </h1>
          <p className="animate-status-breath text-[14px] leading-5 text-[#A6B5D4]">
            Tuning live city vibes…
          </p>
        </div>
      </section>
    </motion.div>
  );
}
