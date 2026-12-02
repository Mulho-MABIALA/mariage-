import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

/** Écran d'ouverture : monogramme + compteur, puis rideau qui s'ouvre. */
export default function Preloader({ names, images, onDone }: { names: [string, string]; images: string[]; onDone: () => void }) {
  const [pct, setPct] = useState(0);
  const [open, setOpen] = useState(true);
  useEffect(() => {
    let loaded = 0, shown = 0, raf = 0;
    const total = Math.max(1, images.length);
    images.forEach((src) => { const i = new Image(); i.onload = i.onerror = () => loaded++; i.src = src; });
    const start = performance.now();
    const step = () => {
      const target = Math.min(100, (loaded / total) * 70 + Math.min(30, (performance.now() - start) / 40));
      shown += (target - shown) * 0.08;
      setPct(Math.round(shown));
      if (shown > 99.4 || performance.now() - start > 6000) { setPct(100); setTimeout(() => setOpen(false), 350); return; }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [images]);

  return (
    <AnimatePresence onExitComplete={onDone}>
      {open && (
        <motion.div className="fixed inset-0 z-[300] text-ivory" exit={{ pointerEvents: "none" }}>
          <motion.div className="absolute inset-x-0 top-0 h-1/2 bg-night" exit={{ y: "-100%" }} transition={{ duration: 1.1, ease: [0.76, 0, 0.24, 1] }} />
          <motion.div className="absolute inset-x-0 bottom-0 h-1/2 bg-night" exit={{ y: "100%" }} transition={{ duration: 1.1, ease: [0.76, 0, 0.24, 1] }} />
          <motion.div className="absolute inset-0 grid place-items-center" exit={{ opacity: 0, scale: 1.08 }} transition={{ duration: 0.5 }}>
            <div className="text-center">
              <motion.div className="script text-[clamp(64px,12vw,140px)] leading-none text-gold2"
                initial={{ clipPath: "inset(0 100% 0 0)", opacity: 0 }} animate={{ clipPath: "inset(0 0% 0 0)", opacity: 1 }} transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}>
                {names[0][0]} &amp; {names[1][0]}
              </motion.div>
              <motion.p className="mt-4 text-xs uppercase tracking-[0.4em] text-ivory/60" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
                {names[0]} &amp; {names[1]}
              </motion.p>
              <div className="mx-auto mt-8 h-px w-48 overflow-hidden bg-ivory/15"><div className="h-full bg-gold" style={{ width: `${pct}%` }} /></div>
              <p className="mt-3 font-serif text-lg italic tabular-nums text-ivory/70">{pct}%</p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
