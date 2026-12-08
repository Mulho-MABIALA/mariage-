import { Download } from "lucide-react";
import { Link } from "react-router";
import type { SiteConfig } from "@/lib/types";
import { SplitTitle } from "./Reveal";

/** Bandeau vers l'espace « Photos du mariage » (affiché quand les mariés l'ouvrent). */
export default function PhotosCta({ cfg }: { cfg: SiteConfig }) {
  if (!cfg.photosOpen) return null;
  return (
    <section id="photos" className="band relative overflow-hidden bg-night text-ivory">
      <div className="absolute inset-0 bg-cover bg-[center_28%] opacity-20" style={{ backgroundImage: `url(${cfg.coupleImage})` }} />
      <div className="wrap relative flex flex-wrap items-end justify-between gap-8">
        <div>
          <p className="script text-4xl text-gold2">Souvenirs à emporter</p>
          <SplitTitle className="h-title">Les photos<br />du mariage</SplitTitle>
          <p className="mt-4 max-w-[48ch] text-ivory/75">Retrouvez toutes les photos et téléchargez-les en un clic, une par une ou tout l'album.{cfg.photosGuestsOnly && " Accès réservé aux invités."}</p>
        </div>
        <Link to="/photos" className="btn-light"><Download size={16} />Voir et télécharger</Link>
      </div>
    </section>
  );
}
