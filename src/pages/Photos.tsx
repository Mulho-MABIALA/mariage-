import { motion } from "motion/react";
import { ArrowLeft, Download, Lock, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { api } from "@/lib/api";
import { downloadPhoto, downloadZip, fileBase } from "@/lib/download";
import { useStore } from "@/lib/store";
import type { SharedAlbum } from "@/lib/types";
import Lightbox from "@/components/site/Lightbox";
import Sparkles from "@/components/site/Sparkles";
import InviteDialog from "@/components/site/InviteDialog";

/** Espace « Photos du mariage » : les invités voient et téléchargent les photos (une par une ou tout en .zip). */
export default function PhotosPage() {
  const { data, guest, guestToken, toast } = useStore();
  const [album, setAlbum] = useState<SharedAlbum | null>(null);
  const [lb, setLb] = useState<number | null>(null);
  const [zip, setZip] = useState<number | null>(null);
  const [ask, setAsk] = useState(false);

  useEffect(() => { api.getSharedAlbum(guestToken).then(setAlbum).catch((e) => toast(e.message, "err")); }, [guestToken, data, toast]);
  useEffect(() => { window.scrollTo(0, 0); document.title = "Photos du mariage"; }, []);

  const cfg = data?.config;
  if (!cfg || !album) return <div className="grid min-h-svh place-items-center bg-night"><p className="script animate-pulse text-6xl text-gold2">{cfg?.brideName ?? "…"}</p></div>;
  const base = fileBase(cfg.brideName, cfg.groomName);
  const one = async (i: number) => {
    try { await downloadPhoto(album.photos[i], base, i); } catch { toast("Téléchargement impossible, réessayez.", "err"); }
  };
  const all = async () => {
    setZip(0);
    try { await downloadZip(album.photos, base, setZip); toast("Album téléchargé"); } catch { toast("Téléchargement interrompu, réessayez.", "err"); } finally { setZip(null); }
  };

  return (
    <div className="min-h-svh bg-ivory">
      <header className="relative overflow-hidden bg-night px-4 pb-20 pt-8 text-center text-ivory">
        <div className="absolute inset-0 bg-cover bg-[center_28%] opacity-25" style={{ backgroundImage: `url(${cfg.heroImage})` }} />
        <div className="absolute inset-0 bg-gradient-to-b from-night/30 to-night" />
        <Sparkles count={40} />
        <div className="relative mx-auto max-w-5xl">
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-ivory/80 hover:text-ivory"><ArrowLeft size={16} />Le site du mariage</Link>
          <motion.p className="script mt-12 text-5xl text-gold2" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>Souvenirs</motion.p>
          <motion.h1 className="cine mt-2 text-[clamp(44px,8vw,110px)]" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>Les photos<br />du mariage</motion.h1>
          <p className="mx-auto mt-4 max-w-[46ch] text-ivory/80">{cfg.brideName} &amp; {cfg.groomName} vous remercient. Gardez ces souvenirs : téléchargez vos photos préférées ou tout l'album.</p>
          {album.status === "ok" && album.photos.length > 0 && (
            <button className="btn-light mt-8" onClick={all} disabled={zip !== null}>
              {zip !== null ? <><LoaderCircle size={16} className="animate-spin" />Préparation… {zip}/{album.photos.length}</> : <><Download size={16} />Tout télécharger ({album.photos.length} photos, .zip)</>}
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-8">
        {album.status === "closed" && (
          <div className="card mx-auto max-w-lg p-8 text-center"><p className="script text-5xl text-gold">Bientôt</p><p className="mt-2">Les photos seront disponibles ici après le mariage. Revenez nous voir !</p></div>
        )}
        {album.status === "guests-only" && (
          <div className="card mx-auto max-w-lg p-8 text-center">
            <Lock className="mx-auto text-gold" />
            <p className="mt-3 font-serif text-3xl font-semibold italic">Réservé aux invités</p>
            <p className="mt-2 text-mute">Ouvrez votre invitation personnelle (le lien reçu par WhatsApp ou e-mail) pour accéder aux photos.</p>
            <button className="btn-gold mt-6" onClick={() => setAsk(true)}>Ouvrir mon invitation</button>
          </div>
        )}
        {album.status === "ok" && !album.photos.length && <p className="text-center text-mute">Les photos arrivent très bientôt.</p>}
        {album.status === "ok" && album.photos.length > 0 && (
          <>
            {guest && <p className="mb-6 text-center text-sm text-mute">Bonjour {guest.name} · touchez une photo pour l'agrandir</p>}
            <div className="columns-2 gap-3 md:columns-3 lg:columns-4 [&>*]:mb-3">
              {album.photos.map((p, i) => (
                <motion.figure key={p.id} className="group relative break-inside-avoid overflow-hidden rounded-2xl bg-line"
                  initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: (i % 4) * 0.06 }}>
                  <button onClick={() => setLb(i)} className="block w-full" aria-label={`Agrandir : ${p.alt}`}>
                    <img src={p.src} alt={p.alt} loading="lazy" className="w-full transition duration-700 group-hover:scale-105" />
                  </button>
                  <button onClick={() => one(i)} aria-label={`Télécharger : ${p.alt}`}
                    className="absolute bottom-2 right-2 grid size-11 place-items-center rounded-full bg-white/90 text-night shadow-lg transition [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-visible:opacity-100">
                    <Download size={18} />
                  </button>
                </motion.figure>
              ))}
            </div>
          </>
        )}
      </main>
      {album.status === "ok" && <Lightbox photos={album.photos} index={lb} onChange={setLb} onDownload={one} />}
      <InviteDialog open={ask} onClose={() => setAsk(false)} stay />
    </div>
  );
}
