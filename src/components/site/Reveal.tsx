import { useLayoutEffect, useRef, type ElementType, type ReactNode } from "react";
import { gsap, SplitText, reducedMotion } from "@/lib/gsap";

/** Titre révélé ligne par ligne (masque) à l'entrée dans l'écran. */
export function SplitTitle({ children, as: Tag = "h2", className = "" }: { children: ReactNode; as?: ElementType; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (reducedMotion()) return;
    const ctx = gsap.context(() => {
      const s = new SplitText(ref.current!, { type: "lines", mask: "lines" });
      gsap.from(s.lines, { yPercent: 110, duration: 1.2, stagger: 0.12, ease: "expo.out", scrollTrigger: { trigger: ref.current, start: "top 85%" } });
    });
    return () => ctx.revert();
  }, []);
  return <Tag ref={ref} className={className}>{children}</Tag>;
}

/** Fondu + montée à l'entrée dans l'écran, avec décalage pour les enfants. */
export function FadeUp({ children, className = "", stagger = 0.1, y = 40 }: { children: ReactNode; className?: string; stagger?: number; y?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (reducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from(ref.current!.children, { y, opacity: 0, duration: 1, stagger, ease: "power3.out", scrollTrigger: { trigger: ref.current, start: "top 85%" } });
    });
    return () => ctx.revert();
  }, [stagger, y]);
  return <div ref={ref} className={className}>{children}</div>;
}
