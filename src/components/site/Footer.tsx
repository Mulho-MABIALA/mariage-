import { Link } from "react-router";
import { fmtDate } from "@/lib/format";
import { burstAt } from "@/lib/fireworks";
import type { SiteConfig } from "@/lib/types";
import Sparkles from "./Sparkles";

export default function Footer({ cfg, onInvite }: { cfg: SiteConfig; onInvite: () => void }) {
  return (
    <footer className="relative overflow-hidden bg-night pb-10 pt-28 text-center text-ivory">
      <Sparkles count={40} />
      <div className="relative">
        <p className="px-4 text-xs uppercase tracking-[0.2em] text-ivory/50 sm:tracking-[0.4em]">Nous avons hâte de vous voir</p>
        <button onClick={(e) => burstAt(e.clientX, e.clientY)} className="script mt-4 block w-full text-[clamp(64px,13vw,190px)] leading-none text-gold2 transition hover:scale-[1.02]" aria-label="Lancer des confettis">
          {cfg.brideName} &amp; {cfg.groomName}
        </button>
        <p className="mt-4 text-ivory/70">{fmtDate(cfg.weddingDate)} · {cfg.city}</p>
        <button onClick={onInvite} className="btn-light mt-10">Répondre à l'invitation</button>
        <div className="mt-20 flex flex-wrap items-center justify-center gap-6 text-[13px] text-ivory/50">
          <Link to="/admin" className="hover:text-ivory">Espace mariés</Link>
          <span>Textes, dates, lieux et photos d'exemple : à remplacer avant la mise en ligne.</span>
        </div>
      </div>
    </footer>
  );
}
