import { useLayoutEffect, useRef, useState } from "react";
import { gsap, reducedMotion } from "@/lib/gsap";
import type { Photo } from "@/lib/types";
import Lightbox from "./Lightbox";
import { scrollToId } from "@/hooks/useSmoothScroll";

// positions finales des polaroïds (vw, vh, rotation)
const POS = [[-30, -24, -8], [-6, -30, 5], [20, -22, -4], [32, 10, 7], [-34, 16, 4], [-10, 22, -6], [12, 26, 3], [28, -6, -9]];

export default function Gallery({ photos, background }: { photos: Photo[]; background: string }) {
  const root = useRef<HTMLElement>(null);
  const [lb, setLb] = useState<number | null>(null);
  const top = photos.slice(0, 8);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();
      mm.add({ m: "(max-width: 767px)", d: "(min-width: 768px)" }, (c) => {
        const m = c.conditions?.m;
        const pols = q(".js-pol");
        pols.forEach((el, i) => {
          const [x, y, r] = POS[i % POS.length];
          gsap.set(el, { xPercent: -50, yPercent: -50, x: `${(m ? x * 1.1 : x * 0.7 + 17)}vw`, y: `${m ? y * 0.6 + 14 : y + 4}vh`, rotate: r });
        });
        if (reducedMotion()) return;
        const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: "+=200%", pin: true, scrub: 1 } });
        tl.from(q(".js-bg"), { scale: 1.4, filter: "blur(40px) brightness(.3)", duration: 2 }, 0)
          .from(pols, { y: "120vh", rotate: (i) => (i % 2 ? 40 : -40), stagger: 0.25, duration: 1.4, ease: "power3.out" }, 0.2)
          .from(q(".js-gttl > *"), { x: -80, opacity: 0, stagger: 0.15, duration: 0.8 }, 0);
      });
      if (!reducedMotion())
        gsap.from(q(".js-tile"), { y: 60, opacity: 0, scale: 0.94, stagger: { each: 0.06, from: "random" }, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: q(".js-grid")[0], start: "top 85%" } });
    }, root);
    return () => ctx.revert();
  }, [photos.length]);

  return (
    <section ref={root} id="galerie" aria-label="Galerie">
      <div className="relative h-svh overflow-hidden bg-night">
        <div className="js-bg absolute -inset-10 bg-cover bg-center" style={{ backgroundImage: `url(${background})`, filter: "blur(22px) brightness(.5)" }} />
        <div className="js-gttl absolute left-[max(5vw,18px)] top-[14vh] z-20 text-ivory">
          <p className="script text-4xl text-gold2">Souvenirs</p>
          <h2 className="cine text-[clamp(38px,min(8vw,12svh),116px)] drop-shadow-[0_4px_30px_rgba(0,0,0,.6)]">Nos plus<br />beaux<br />moments</h2>
          <button className="btn-light mt-6" onClick={() => scrollToId("toutes-photos")}>Toute la galerie</button>
        </div>
        {top.map((p, i) => (
          <button key={p.id} onClick={() => setLb(i)} data-cursor className="js-pol absolute left-1/2 top-1/2 z-10 w-[clamp(96px,min(16vw,26svh),230px)] rounded-sm bg-white p-2 pb-7 shadow-[0_25px_60px_rgba(0,0,0,.5)] transition-[box-shadow] hover:z-30 hover:shadow-[0_30px_80px_rgba(0,0,0,.7)]" aria-label={`Agrandir : ${p.alt}`}>
            <img src={p.src} alt={p.alt} className="aspect-[4/5] w-full object-cover" loading="lazy" />
          </button>
        ))}
      </div>
      <div id="toutes-photos" className="band bg-ivory">
        <div className="js-grid wrap grid auto-rows-[180px] grid-cols-2 gap-3 md:auto-rows-[220px] md:grid-cols-4">
          {photos.map((p, i) => (
            <button key={p.id} onClick={() => setLb(i)} data-cursor className={`js-tile group overflow-hidden rounded-2xl bg-line ${i % 5 === 0 ? "row-span-2" : ""} ${i % 7 === 3 ? "md:col-span-2" : ""}`} aria-label={`Agrandir : ${p.alt}`}>
              <img src={p.src} alt={p.alt} loading="lazy" className="h-full w-full object-cover transition duration-700 ease-silk group-hover:scale-110" />
            </button>
          ))}
        </div>
      </div>
      <Lightbox photos={photos} index={lb} onChange={setLb} />
    </section>
  );
}
