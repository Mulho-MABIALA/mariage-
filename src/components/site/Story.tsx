import { motion } from "motion/react";
import { useLayoutEffect, useRef } from "react";
import { gsap, reducedMotion } from "@/lib/gsap";
import type { Moment, SiteConfig } from "@/lib/types";
import { SplitTitle } from "./Reveal";

export default function Story({ cfg, moments }: { cfg: SiteConfig; moments: Moment[] }) {
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (reducedMotion()) return;
    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(root);
      gsap.fromTo(q(".js-line"), { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: q(".js-tl")[0], start: "top 70%", end: "bottom 60%", scrub: true } });
      gsap.fromTo(q(".js-portrait img"), { yPercent: -8, scale: 1.15 }, { yPercent: 8, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true } });
    }, root);
    return () => ctx.revert();
  }, [moments.length]);

  return (
    <section ref={root} id="histoire" className="band">
      <div className="wrap grid items-start gap-12 md:grid-cols-[5fr_6fr] md:gap-20">
        <div className="js-portrait relative aspect-[4/3] overflow-hidden rounded-3xl md:sticky md:top-24 md:aspect-[4/5] md:max-h-[calc(100svh-7rem)]">
          <img src={cfg.coupleImage} alt="Portrait des mariés" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night/70 to-transparent p-6 text-ivory">
            <p className="script text-5xl">{cfg.brideName} &amp; {cfg.groomName}</p>
          </div>
        </div>
        <div>
          <SplitTitle className="h-title">Notre<br />histoire</SplitTitle>
          <p className="lead mt-5">{cfg.storyIntro}</p>
          <div className="my-10 grid grid-cols-2 gap-4">
            {[[cfg.brideName, "La mariée"], [cfg.groomName, "Le marié"]].map(([n, r]) => (
              <div key={r} className="border-t border-line pt-4"><p className="script text-5xl text-gold">{n}</p><p className="text-sm text-mute">{r}</p></div>
            ))}
          </div>
          <ol className="js-tl relative pl-8">
            <span className="js-line absolute left-[5px] top-2 h-full w-px origin-top bg-gold" aria-hidden />
            {moments.map((m, i) => (
              <motion.li key={m.id} className="relative pb-14"
                initial={{ opacity: 0, x: 40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: "-15%" }} transition={{ duration: 0.9, delay: 0.05 * i, ease: [0.22, 1, 0.36, 1] }}>
                <span className="absolute -left-8 top-1.5 size-3 rounded-full bg-gold ring-4 ring-ivory" />
                <p className="text-sm font-bold text-gold">{m.year}</p>
                <h3 className="font-serif text-3xl font-semibold italic">{m.title}</h3>
                <p className="mb-4 mt-1 text-mute">{m.text}</p>
                {m.image && (
                  <motion.img src={m.image} alt={m.title} loading="lazy" className="aspect-[16/10] w-full max-w-md rounded-2xl object-cover"
                    initial={{ clipPath: "inset(0 0 100% 0)" }} whileInView={{ clipPath: "inset(0 0 0% 0)" }} viewport={{ once: true }} transition={{ duration: 1.2, ease: [0.76, 0, 0.24, 1] }} />
                )}
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
