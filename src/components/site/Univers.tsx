import { useLayoutEffect, useRef } from "react";
import { gsap, reducedMotion } from "@/lib/gsap";
import type { SiteConfig } from "@/lib/types";

/** La photo plein écran se rétracte en carte sous le titre (effet « L'univers rouge & bleu »). */
export default function Univers({ cfg }: { cfg: SiteConfig }) {
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (reducedMotion()) return;
    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();
      mm.add({ mobile: "(max-width: 767px)", desktop: "(min-width: 768px)" }, (c) => {
        const m = c.conditions?.mobile;
        gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: "+=180%", pin: true, scrub: 1 } })
          .fromTo(q(".js-img"), { clipPath: "inset(0% 0% 0% 0% round 0px)" }, { clipPath: m ? "inset(44% 5% 6% 5% round 24px)" : "inset(42% 22% 6% 22% round 28px)", ease: "power2.inOut", duration: 1 })
          .fromTo(q(".js-inner"), { scale: 1.25 }, { scale: 1, duration: 1, ease: "none" }, 0)
          .to(q(".js-cap"), { opacity: 0, y: -40, duration: 0.35 }, 0)
          .from(q(".js-ttl > *"), { y: 60, opacity: 0, stagger: 0.12, duration: 0.5 }, 0.35);
      });
    }, root);
    return () => ctx.revert();
  }, []);
  return (
    <section ref={root} className="relative h-svh overflow-hidden bg-paper" aria-label="Notre univers">
      <div className="js-ttl absolute inset-x-0 top-[9vh] z-20 px-6 text-center">
        <p className="cine text-[clamp(32px,min(5.6vw,9svh),88px)] text-night">L'univers<br />de {cfg.brideName}</p>
        <p className="mx-auto mt-4 max-w-[52ch] text-mute [@media(max-height:620px)]:hidden">Élégance, famille et joie : un mariage pensé comme un film dont vous êtes les invités d'honneur.</p>
      </div>
      <div className="js-img absolute inset-0 z-10 overflow-hidden">
        <div className="js-inner absolute inset-0 bg-cover bg-[center_35%]" style={{ backgroundImage: `url(${cfg.universImage})` }} role="img" aria-label="Les mariés main dans la main" />
        <div className="js-cap absolute inset-x-0 bottom-[10vh] text-center text-ivory">
          <p className="cine text-[clamp(40px,7vw,100px)] drop-shadow-[0_4px_30px_rgba(0,0,0,.5)]">Ensemble,<br />pour toujours</p>
        </div>
      </div>
    </section>
  );
}
