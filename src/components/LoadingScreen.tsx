import { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const LoadingScreen = ({ onLoadingComplete }: { onLoadingComplete: () => void }) => {
  const reduce = useReducedMotion();
  useEffect(() => {
    const t = setTimeout(onLoadingComplete, reduce ? 300 : 1100);
    return () => clearTimeout(t);
  }, [onLoadingComplete, reduce]);
  return (
    <motion.div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#050b1d]"
      exit={{ opacity: 0 }} transition={{ duration: .25 }}>
      <div className="flex flex-col items-center" style={{ perspective: 800 }}>
        <motion.img src="/logo.svg" alt="VibeMaps" className="w-24 h-24 rounded-[24px]"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, rotateX: 24, scale: .9 }}
          animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
          transition={{ duration: reduce ? .2 : .7, ease: [0.22, 1, 0.36, 1] }} />
        <h1 className="mt-5 text-[28px] font-semibold tracking-tight">VibeMaps</h1>
        <p className="mt-1 text-sm text-white/50">Map, news and weather</p>
        <div className="mt-6 h-1 w-36 overflow-hidden rounded-full bg-white/10">
          <motion.div className="h-full rounded-full" style={{ background: 'linear-gradient(90deg,#0a84ff,#00b8a9,#ff2d78)' }} initial={{ width: '10%' }} animate={{ width: '100%' }}
            transition={{ duration: reduce ? .25 : .9, ease: 'easeInOut' }} />
        </div>
      </div>
    </motion.div>
  );
};
export default LoadingScreen;
