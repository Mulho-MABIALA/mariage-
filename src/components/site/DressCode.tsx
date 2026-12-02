import { motion } from "motion/react";
import { useLayoutEffect, useRef } from "react";
import { gsap, reducedMotion } from "@/lib/gsap";
import type { SiteConfig } from "@/lib/types";
import { SplitTitle } from "./Reveal";

const base = import.meta.env.BASE_URL;
export default function DressCode({ cfg }: { cfg: SiteConfig }) {
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (reducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".js-par").forEach((el, i) =>
        gsap.fromTo(el, { y: 80 * (i % 2 ? 1.6 : 0.6) }, { y: -60 * (i % 2 ? 1.6 : 0.6), ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true } }));
    }, root);
    return () => ctx.revert();
  }, []);
  const sw = (list: SiteConfig["colorsYes"], no = false) => (
    <div className="mb-6 mt-3 flex flex-wrap gap-4">
      {list.map((c, i) => (
        <motion.div key={c.name} className="flex w-[72px] flex-col items-center gap-2 text-center text-xs text-mute"
          initial={{ scale: 0, opacity: 0 }} whileInView={{ scale: 1, opacity: 1 }} viewport={{ once: true }} transition={{ type: "spring", delay: i * 0.08, stiffness: 260, damping: 16 }}>
          <span className="relative size-14 rounded-full border border-black/10 shadow-inner" style={{ background: c.hex }}>
            {no && <span className="absolute inset-x-[-4px] top-1/2 h-0.5 -rotate-45 bg-bad" />}
          </span>{c.name}
        </motion.div>
      ))}
    </div>
  );
  return (
    <section ref={root} id="dresscode" className="band overflow-hidden">
      <div className="wrap grid items-center gap-14 md:grid-cols-[1fr_1.25fr]">
        <div>
          <SplitTitle className="h-title">Thème &amp;<br />dress code</SplitTitle>
          <p className="lead mt-5">{cfg.theme}</p>
          <h3 className="mt-8 text-xs font-bold uppercase tracking-[0.18em]">Couleurs recommandées</h3>{sw(cfg.colorsYes)}
          <h3 className="text-xs font-bold uppercase tracking-[0.18em]">À éviter</h3>{sw(cfg.colorsNo, true)}
          <p className="text-[15px]">{cfg.dressRules}</p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {["dress-1.jpg", "dress-2.jpg", "dress-3.jpg"].map((f, i) => (
            <img key={f} src={`${base}images/${f}`} alt={`Inspiration tenue ${i + 1}`} loading="lazy" className="js-par aspect-[3/4] w-full rounded-2xl object-cover shadow-xl" />
          ))}
        </div>
      </div>
    </section>
  );
}
