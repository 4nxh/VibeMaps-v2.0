import { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const LoadingScreen = ({ onLoadingComplete }: { onLoadingComplete: () => void }) => {
  const reduce = useReducedMotion();
  useEffect(() => {
    const t = setTimeout(onLoadingComplete, reduce ? 350 : 1450);
    return () => clearTimeout(t);
  }, [onLoadingComplete, reduce]);

  return (
    <motion.div className="fixed inset-0 z-[200] flex items-center justify-center overflow-hidden"
      style={{ background: 'radial-gradient(700px 420px at 50% 35%,rgba(10,132,255,.35),transparent 65%),radial-gradient(500px 360px at 80% 85%,rgba(255,45,146,.22),transparent 60%),#050914' }}
      exit={{ opacity: 0, scale: reduce ? 1 : 1.04 }} transition={{ duration: .35 }}>
      {!reduce && [0,1,2].map(i => (
        <motion.div key={i} className="absolute rounded-full border border-white/15 pointer-events-none"
          initial={{ width: 150, height: 150, opacity: .7 }}
          animate={{ width: 560 + i * 140, height: 560 + i * 140, opacity: 0 }}
          transition={{ duration: 1.5, delay: i * .22, ease: 'easeOut' }} />
      ))}
      <div className="relative flex flex-col items-center" style={{ perspective: 900 }}>
        <motion.img src="/logo.svg" alt="VibeMaps"
          className="w-32 h-32 sm:w-40 sm:h-40 rounded-[36px] shadow-[0_35px_80px_rgba(0,0,0,.55)]"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 46, rotateX: 38, rotateY: -24, scale: .72 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, y: [46, -10, 0], rotateX: [38, -8, 0], rotateY: [-24, 10, 0], scale: [.72, 1.06, 1] }}
          transition={{ duration: reduce ? .25 : .95, ease: [0.22, 1, 0.36, 1] }} />
        <motion.h1 className="mt-6 text-4xl sm:text-5xl font-bold tracking-tight text-white"
          initial={{ opacity: 0, y: reduce ? 0 : 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : .38, duration: .45 }}>
          VibeMaps
        </motion.h1>
        <motion.div className="mt-4 flex gap-2"
          initial={{ opacity: 0, y: reduce ? 0 : 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : .55, duration: .4 }}>
          {['🗺️ Map','📰 News','🌤️ Weather','✨ Vibe'].map((c,i)=>(
            <motion.span key={c} className="glass pill px-3 py-1.5 text-[13px] font-semibold text-white/90"
              animate={reduce ? {} : { y: [0,-4,0] }} transition={{ duration: 1.1, delay: .6 + i*.12, repeat: Infinity, ease:'easeInOut' }}>{c}</motion.span>
          ))}
        </motion.div>
        <div className="mt-7 h-1.5 w-44 rounded-full bg-white/12 overflow-hidden">
          <motion.div className="h-full rounded-full bg-gradient-to-r from-[#0a84ff] via-[#bf5af2] to-[#ff2d92]"
            initial={{ width: '8%' }} animate={{ width: '100%' }} transition={{ duration: reduce ? .3 : 1.15, ease: 'easeInOut' }} />
        </div>
      </div>
    </motion.div>
  );
};
export default LoadingScreen;
