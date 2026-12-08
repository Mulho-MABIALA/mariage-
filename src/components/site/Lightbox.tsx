import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, Download, X } from "lucide-react";
import { useEffect } from "react";
import type { Photo } from "@/lib/types";
import { stopScroll } from "@/hooks/useSmoothScroll";

export default function Lightbox({ photos, index, onChange, onDownload }: { photos: Photo[]; index: number | null; onChange: (i: number | null) => void; onDownload?: (i: number) => void }) {
  const open = index !== null;
  const go = (d: number) => index !== null && onChange((index + d + photos.length) % photos.length);
  useEffect(() => {
    if (!open) return;
    stopScroll(true);
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onChange(null); if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1); };
    addEventListener("keydown", k);
    return () => { stopScroll(false); removeEventListener("keydown", k); };
  });
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[160] grid place-items-center bg-black/95" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="Photo en grand format">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.img key={photos[index].id} src={photos[index].src} alt={photos[index].alt}
              className="max-h-[84vh] max-w-[92vw] cursor-grab rounded-lg object-contain shadow-2xl active:cursor-grabbing"
              initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              drag="x" dragConstraints={{ left: 0, right: 0 }} onDragEnd={(_, i) => { if (i.offset.x < -80) go(1); else if (i.offset.x > 80) go(-1); }} />
          </AnimatePresence>
          <button onClick={() => onChange(null)} className="absolute right-4 top-4 grid size-12 place-items-center rounded-full border border-white/30 text-white" aria-label="Fermer"><X /></button>
          <button onClick={() => go(-1)} className="absolute left-3 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full border border-white/30 text-white" aria-label="Précédente"><ChevronLeft /></button>
          <button onClick={() => go(1)} className="absolute right-3 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full border border-white/30 text-white" aria-label="Suivante"><ChevronRight /></button>
          <p className="absolute bottom-5 text-sm tabular-nums text-white/60">{index + 1} / {photos.length}</p>
          {onDownload && <button onClick={() => onDownload(index)} className="btn-light btn-sm absolute bottom-4 right-4"><Download size={14} />Télécharger</button>}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
