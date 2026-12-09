import { useLayoutEffect, useRef } from "react";
import { gsap, SplitText, reducedMotion } from "@/lib/gsap";
import { fireworks } from "@/lib/fireworks";
import { fmtDate } from "@/lib/format";
import { scrollToId } from "@/hooks/useSmoothScroll";
import type { SiteConfig } from "@/lib/types";
import Sparkles from "./Sparkles";

/**
 * Intro cinéma épinglée : la photo zoome, les phrases se succèdent,
 * puis les prénoms s'écrivent lettre par lettre et le feu d'artifice éclate.
 */
export default function Intro({ cfg, ready, onInvite }: { cfg: SiteConfig; ready: boolean; onInvite: () => void }) {
  const root = useRef<HTMLElement>(null);
  const fired = useRef(false);

  const l1Ref = useRef<SplitText | null>(null);

  // La timeline épinglée est créée immédiatement (ordre des ScrollTrigger = ordre de la page)
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(root);
      const names = new SplitText(q(".js-names"), { type: "words,chars" });
      const l1 = new SplitText(q(".js-l1"), { type: "words,chars" });
      const l2 = new SplitText(q(".js-l2"), { type: "words,chars" });
      l1Ref.current = l1;
      gsap.set(l1.chars, { yPercent: 120, opacity: 0 });
      if (reducedMotion()) return;
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: root.current, start: "top top", end: "+=260%", pin: true, scrub: 1,
          onUpdate: (s) => {
            if (s.progress > 0.72 && !fired.current) { fired.current = true; fireworks(3800); }
          },
        },
      });
      tl.to(q(".js-bg"), { scale: 1, filter: "brightness(0.5)", ease: "none", duration: 10 }, 0)
        .to(q(".js-hint"), { opacity: 0, duration: 0.5 }, 0)
        .fromTo(l1.chars, { yPercent: 0, opacity: 1 }, { yPercent: -120, opacity: 0, stagger: 0.02, duration: 1, immediateRender: false }, 0.6)
        .from(l2.chars, { yPercent: 120, opacity: 0, stagger: 0.02, duration: 1 }, 2)
        .to(l2.chars, { yPercent: -120, opacity: 0, stagger: 0.02, duration: 1 }, 4.2)
        .fromTo(q(".js-names-wrap"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1 }, 5.4)
        .from(names.chars, { yPercent: 80, opacity: 0, rotateX: -80, stagger: 0.06, duration: 1.4, ease: "back.out(2)" }, 5.4)
        .from(q(".js-ring"), { scale: 0, rotate: -120, opacity: 0, duration: 1.2, ease: "back.out(1.6)" }, 6.2)
        .from(q(".js-after > *"), { y: 30, opacity: 0, stagger: 0.25, duration: 1 }, 7)
        .to(q(".js-bar"), { scaleX: 1, ease: "none", duration: 10 }, 0);
    }, root);
    return () => ctx.revert();
  }, []);

  // Entrée du premier titre une fois le rideau ouvert
  useLayoutEffect(() => {
    if (!ready || !l1Ref.current) return;
    const ctx = gsap.context(() => {
      gsap.to(l1Ref.current!.chars, { yPercent: 0, rotate: 0, opacity: 1, stagger: 0.03, duration: 1.1, ease: "expo.out", delay: 0.1 });
      gsap.from(".js-hint", { opacity: 0, y: 10, delay: 1.2 });
    }, root);
    return () => ctx.revert();
  }, [ready]);

  const rm = typeof window !== "undefined" && reducedMotion();
  return (
    <section ref={root} id="top" className="relative h-svh overflow-hidden bg-night text-ivory" aria-label="Accueil">
      <div className="js-bg absolute inset-0 scale-[1.3] bg-cover bg-[center_28%]" style={{ backgroundImage: `url(${cfg.heroImage})`, filter: "brightness(0.62)" }} role="img" aria-label="Photo principale des mariés" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_15%,rgba(0,0,0,.7)_85%)]" />
      <div className="grain absolute inset-0" />
      <Sparkles count={70} />

      <div className="absolute inset-0 grid place-items-center px-6 text-center">
        <h1 className="js-l1 cine text-[clamp(40px,min(11vw,18svh),170px)] drop-shadow-2xl" style={{ opacity: rm ? 0 : 1 }}>Deux histoires.</h1>
      </div>
      <div className="absolute inset-0 grid place-items-center px-6 text-center" aria-hidden>
        <p className="js-l2 cine text-[clamp(40px,min(11vw,18svh),170px)] drop-shadow-2xl" style={{ opacity: rm ? 0 : 1 }}>Une seule<br />promesse.</p>
      </div>
      <div className="js-names-wrap invisible absolute inset-0 grid place-items-center px-6 text-center" style={rm ? { visibility: "visible" } : undefined}>
        <div>
          <svg className="js-ring mx-auto mb-2 size-14 text-gold2 [@media(max-height:520px)]:size-8" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <circle cx="24" cy="38" r="15" /><circle cx="40" cy="38" r="15" /><path d="M32 8l4 6h-8z" fill="currentColor" />
          </svg>
          <p className="js-names script text-[clamp(44px,min(11vw,17svh),170px)] leading-[1.1]" style={{ perspective: 600 }}>{cfg.brideName} &amp; {cfg.groomName}</p>
          <div className="js-after">
            <p className="mt-3 text-[13px] font-semibold uppercase tracking-[0.35em] text-gold2">{fmtDate(cfg.weddingDate, { day: "numeric", month: "long", year: "numeric" })} · {cfg.city}</p>
            <p className="mx-auto mt-5 max-w-[46ch] text-[17px] text-ivory/85 [@media(max-height:560px)]:hidden">{cfg.welcome}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3 [@media(max-height:560px)]:mt-4">
              <button className="btn-light" onClick={() => scrollToId("programme")}>Le programme</button>
              <button className="btn-ghost" onClick={onInvite}>Ouvrir mon invitation</button>
            </div>
          </div>
        </div>
      </div>
      <p className="js-hint absolute bottom-8 left-1/2 -translate-x-1/2 text-[11px] uppercase tracking-[0.3em] text-ivory/70">
        Faites défiler <span className="mx-auto mt-3 block h-10 w-px animate-pulse bg-ivory/60" />
      </p>
      <div className="js-bar absolute bottom-0 left-0 h-[2px] w-full origin-left scale-x-0 bg-gold" />
    </section>
  );
}
