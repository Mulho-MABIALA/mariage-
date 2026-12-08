import { ArrowLeft, ArrowRight, Copy, Trash2, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { uid } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { SharedPhoto } from "@/lib/types";
import { canWrite, PageHead, useAdmin } from "../ctx";
import { copyText } from "./Guests";

export default function SharedPhotosAdmin() {
  const { act, ask, session } = useAdmin();
  const { data, toast } = useStore();
  const cfg = data!.config;
  const [photos, setPhotos] = useState<SharedPhoto[]>([]);
  const [up, setUp] = useState(0);
  const [dirty, setDirty] = useState(false);
  const w = canWrite(session);
  useEffect(() => { api.listSharedPhotos().then(setPhotos); }, []);
  const change = (p: SharedPhoto[]) => { setPhotos(p); setDirty(true); };
  const move = (i: number, d: number) => { const p = [...photos]; const j = i + d; if (j < 0 || j >= p.length) return; [p[i], p[j]] = [p[j], p[i]]; change(p); };
  const pageUrl = `${cfg.siteUrl.replace(/\/$/, "")}${import.meta.env.VITE_ROUTER === "hash" ? "/#" : ""}/photos`;

  return (
    <div className="space-y-6">
      <PageHead title="Photos à télécharger" sub="L'album du jour J que les invités peuvent voir et télécharger (une par une ou en .zip).">
        <button className="btn-ghost btn-sm" onClick={async () => { if (await copyText(pageUrl)) toast("Lien de la page copié"); }}><Copy size={14} />Copier le lien</button>
        {w && <button className="btn-gold btn-sm" disabled={!dirty} onClick={async () => { if (await act(() => api.saveSharedPhotos(photos), "Album publié")) setDirty(false); }}>Publier l'album</button>}
      </PageHead>

      <section className="card space-y-3 p-5">
        <h2 className="font-semibold">Accès</h2>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-5 accent-gold" checked={cfg.photosOpen} disabled={!w}
          onChange={(e) => act(() => api.saveConfig({ ...cfg, photosOpen: e.target.checked }), e.target.checked ? "Espace photos ouvert" : "Espace photos fermé")} />
          Espace photos ouvert (un bandeau « Les photos du mariage » apparaît sur le site)</label>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-5 accent-gold" checked={cfg.photosGuestsOnly} disabled={!w}
          onChange={(e) => act(() => api.saveConfig({ ...cfg, photosGuestsOnly: e.target.checked }), "Accès mis à jour")} />
          Réservé aux invités (il faut avoir ouvert son lien d'invitation)</label>
        <p className="text-xs text-mute">Lien de la page : <code className="break-all">{pageUrl}</code></p>
      </section>

      <section className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">{photos.length} photo(s){dirty && <span className="ml-2 text-sm text-warn">· modifications non publiées</span>}</h2>
          {w && <label className="btn-ghost btn-sm cursor-pointer"><Upload size={14} />{up ? `Envoi… (${up} restante(s))` : "Ajouter des photos"}
            <input type="file" accept="image/*" multiple className="sr-only" onChange={async (e) => {
              const files = [...(e.target.files ?? [])]; e.target.value = ""; setUp(files.length);
              const added: SharedPhoto[] = [];
              for (const f of files) {
                try { added.push({ id: uid("s"), src: await api.uploadImage(f, { full: true }), alt: f.name.replace(/\.\w+$/, ""), order: 0 }); }
                catch (x) { toast((x as Error).message, "err"); }
                setUp((n) => n - 1);
              }
              if (added.length) change([...photos, ...added]);
            }} /></label>}
        </div>
        <p className="mt-1 text-xs text-mute">{api.mode === "demo"
          ? "Mode démo : les photos sont réduites et stockées dans ce navigateur (place limitée). En production, elles vont dans Supabase Storage en pleine qualité."
          : "Les fichiers sont envoyés en qualité originale. Pensez à cliquer sur « Publier l'album »."}</p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {photos.map((p, i) => (
            <div key={p.id} className="overflow-hidden rounded-xl bg-ivory">
              <img src={p.src} alt={p.alt} className="aspect-square w-full object-cover" loading="lazy" />
              {w && <div className="flex items-center justify-between p-1.5">
                <button onClick={() => move(i, -1)} className="grid size-8 place-items-center rounded-lg hover:bg-white" aria-label="Avant"><ArrowLeft size={14} /></button>
                <button onClick={async () => { if (await ask("Retirer cette photo de l'album ?")) change(photos.filter((x) => x.id !== p.id)); }} className="grid size-8 place-items-center rounded-lg text-bad hover:bg-white" aria-label="Retirer"><Trash2 size={14} /></button>
                <button onClick={() => move(i, 1)} className="grid size-8 place-items-center rounded-lg hover:bg-white" aria-label="Après"><ArrowRight size={14} /></button>
              </div>}
            </div>
          ))}
          {!photos.length && <p className="col-span-full py-6 text-center text-mute">Aucune photo pour l'instant.</p>}
        </div>
      </section>
    </div>
  );
}
