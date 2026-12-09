import { motion } from "motion/react";
import { useState } from "react";
import { fireworks, sideCannons } from "@/lib/fireworks";

/** Enveloppe 3D : le sceau se brise, le rabat s'ouvre, la carte sort… et le feu d'artifice éclate. */
export default function Envelope({ to, initials, onOpened }: { to: string; initials: string; onOpened: () => void }) {
  const [open, setOpen] = useState(false);
  const go = () => {
    if (open) return;
    setOpen(true);
    setTimeout(() => { fireworks(3000); sideCannons(1800); }, 900);
    setTimeout(onOpened, 2300);
  };
  const paper = "linear-gradient(135deg,#efe4d1,#e2d3b8)";
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-10 px-4 py-16 [@media(max-height:560px)]:gap-5 [@media(max-height:560px)]:py-6">
      <motion.p className="text-center text-xs uppercase tracking-[0.4em] text-ivory/60" initial={{ opacity: 0 }} animate={{ opacity: open ? 0 : 1 }}>Une invitation pour</motion.p>
      <motion.h1 className="-mt-6 text-center font-serif text-4xl italic text-ivory sm:text-5xl" initial={{ opacity: 0, y: 20 }} animate={{ opacity: open ? 0 : 1, y: 0 }} transition={{ delay: 0.2 }}>{to}</motion.h1>

      <motion.button onClick={go} aria-label="Ouvrir l'enveloppe" data-cursor
        className="relative aspect-[3/2] w-[min(520px,90vw,90svh)] [perspective:1400px]"
        initial={{ y: 60, opacity: 0, rotate: -4 }} animate={{ y: open ? 120 : 0, opacity: 1, rotate: 0 }} transition={{ type: "spring", damping: 18, stiffness: 90, delay: open ? 0.6 : 0.3 }}
        whileHover={!open ? { y: -8, rotate: 1 } : undefined}>
        {/* dos */}
        <div className="absolute inset-0 rounded-lg shadow-[0_40px_80px_rgba(0,0,0,.55)]" style={{ background: paper }} />
        {/* carte qui sort */}
        <motion.div className="absolute inset-x-[6%] top-[8%] bottom-[6%] flex flex-col items-center justify-center rounded-md bg-paper text-center shadow-lg"
          animate={open ? { y: "-78%" } : { y: 0 }} transition={{ delay: 0.75, duration: 1.1, ease: [0.22, 1, 0.36, 1] }} style={{ zIndex: 2 }}>
          <p className="script text-5xl text-gold">{initials}</p>
          <p className="mt-1 text-[11px] uppercase tracking-[0.3em] text-mute">Vous êtes invité(e)</p>
        </motion.div>
        {/* poche avant */}
        <div className="absolute inset-0 rounded-lg" style={{ zIndex: 3, background: paper, clipPath: "polygon(0 0, 50% 55%, 100% 0, 100% 100%, 0 100%)", filter: "brightness(1.04)" }} />
        <div className="absolute inset-0 rounded-lg" style={{ zIndex: 3, clipPath: "polygon(0 100%, 50% 52%, 100% 100%)", background: "linear-gradient(0deg,rgba(0,0,0,.08),transparent)" }} />
        {/* rabat */}
        <motion.div className="absolute inset-x-0 top-0 h-[58%] origin-top [transform-style:preserve-3d]" style={{ zIndex: open ? 1 : 4 }}
          animate={{ rotateX: open ? 180 : 0 }} transition={{ duration: 0.8, ease: [0.65, 0, 0.35, 1] }}>
          <div className="absolute inset-0 [backface-visibility:hidden]" style={{ background: "linear-gradient(180deg,#e6d8bf,#d9c6a5)", clipPath: "polygon(0 0, 100% 0, 50% 100%)" }} />
          <div className="absolute inset-0 [transform:rotateX(180deg)] [backface-visibility:hidden]" style={{ background: "#d6c3a2", clipPath: "polygon(0 0, 100% 0, 50% 100%)" }} />
        </motion.div>
        {/* sceau */}
        <motion.div className="absolute left-1/2 top-[50%] grid size-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-ivory shadow-[0_6px_18px_rgba(0,0,0,.35)]"
          style={{ zIndex: 5, background: "radial-gradient(circle at 35% 30%, #c9a46a, #8e6a33 70%)" }}
          animate={open ? { scale: [1, 1.25, 0], rotate: 25, opacity: [1, 1, 0] } : { scale: [1, 1.06, 1] }}
          transition={open ? { duration: 0.6 } : { repeat: Infinity, duration: 2.2 }}>
          <span className="script text-3xl">{initials}</span>
        </motion.div>
      </motion.button>
      <motion.p className="text-sm text-ivory/70" animate={{ opacity: open ? 0 : [0.4, 1, 0.4] }} transition={{ repeat: open ? 0 : Infinity, duration: 2.4 }}>
        Touchez le sceau pour ouvrir
      </motion.p>
    </div>
  );
}
