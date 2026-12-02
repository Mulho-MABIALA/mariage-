import { AnimatePresence, motion } from "motion/react";
import { useCountdown } from "@/hooks/useCountdown";
import { fmtDate, fmtTime } from "@/lib/format";
import type { SiteConfig } from "@/lib/types";
import { SplitTitle } from "./Reveal";

function Digit({ v }: { v: string }) {
  return (
    <span className="relative inline-block h-[1em] w-[0.62em] overflow-hidden align-top">
      <AnimatePresence initial={false}>
        <motion.span key={v} className="absolute inset-0 text-center" initial={{ y: "100%", opacity: 0 }} animate={{ y: "0%", opacity: 1 }} exit={{ y: "-100%", opacity: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>{v}</motion.span>
      </AnimatePresence>
    </span>
  );
}

export default function Countdown({ cfg }: { cfg: SiteConfig }) {
  const c = useCountdown(cfg.weddingDate, cfg.timezone);
  const units: [number, string][] = [[c.days, "Jours"], [c.hours, "Heures"], [c.minutes, "Minutes"], [c.seconds, "Secondes"]];
  return (
    <section className="band relative overflow-hidden bg-night text-ivory" aria-label="Compte à rebours">
      <div className="wrap">
        {c.done ? (
          <div className="text-center"><p className="script text-7xl text-gold2">Merci</p><p className="lead mx-auto mt-4 text-ivory/80">{cfg.afterMessage}</p></div>
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <SplitTitle className="h-title">Le grand jour<br />approche</SplitTitle>
              <p className="text-ivory/70">{fmtDate(cfg.weddingDate)} · {fmtTime(cfg.weddingDate)}<br /><span className="text-sm">{cfg.tzLabel}</span></p>
            </div>
            <div className="mt-12 grid grid-cols-4 gap-2 sm:gap-4">
              {units.map(([n, l]) => (
                <div key={l} className="rounded-2xl border border-ivory/10 bg-ivory/[.03] px-1 py-6 text-center backdrop-blur sm:py-9">
                  <div className="font-serif text-[clamp(30px,8.5vw,120px)] font-semibold italic leading-none tabular-nums">
                    {String(n).padStart(2, "0").split("").map((d, i) => <Digit key={i} v={d} />)}
                  </div>
                  <p className="mt-2 text-[10px] uppercase tracking-[0.1em] text-ivory/60 sm:text-xs sm:tracking-[0.25em]">{l}</p>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
