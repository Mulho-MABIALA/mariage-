import { ArrowLeft, ArrowRight, Plus, Trash2, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { uid } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Moment, Photo, SiteConfig } from "@/lib/types";
import { Field, ImageInput, PageHead, useAdmin } from "../ctx";

export default function Content() {
  const { act, ask } = useAdmin();
  const { data, toast } = useStore();
  const [cfg, setCfg] = useState<SiteConfig>(data!.config);
  const [photos, setPhotos] = useState<Photo[]>(data!.photos);
  const [uploading, setUploading] = useState(0);
  useEffect(() => { setPhotos(data!.photos); }, [data]);
  const set = <K extends keyof SiteConfig>(k: K, v: SiteConfig[K]) => setCfg((c) => ({ ...c, [k]: v }));
  const movePhoto = (i: number, d: number) => { const p = [...photos]; const j = i + d; if (j < 0 || j >= p.length) return; [p[i], p[j]] = [p[j], p[i]]; setPhotos(p); };

  return (
    <div className="space-y-6">
      <PageHead title="Contenu & galerie" sub="Textes, photos principales, histoire et galerie du site public.">
        <button className="btn-gold btn-sm" onClick={() => act(() => api.saveConfig(cfg), "Contenu publié sur le site")}>Publier les textes</button>
      </PageHead>

      <section className="card space-y-4 p-5">
        <h2 className="font-semibold">Accueil & textes</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Prénom de la mariée"><input className="input" value={cfg.brideName} onChange={(e) => set("brideName", e.target.value)} /></Field>
          <Field label="Prénom du marié"><input className="input" value={cfg.groomName} onChange={(e) => set("groomName", e.target.value)} /></Field>
          <Field label="Ville"><input className="input" value={cfg.city} onChange={(e) => set("city", e.target.value)} /></Field>
        </div>
        <Field label="Phrase d'accueil"><textarea className="input" rows={2} value={cfg.welcome} onChange={(e) => set("welcome", e.target.value)} /></Field>
        <Field label="Introduction de l'histoire"><textarea className="input" rows={2} value={cfg.storyIntro} onChange={(e) => set("storyIntro", e.target.value)} /></Field>
        <Field label="Thème du mariage"><textarea className="input" rows={2} value={cfg.theme} onChange={(e) => set("theme", e.target.value)} /></Field>
        <Field label="Consignes vestimentaires"><textarea className="input" rows={2} value={cfg.dressRules} onChange={(e) => set("dressRules", e.target.value)} /></Field>
        <Field label="Message après le mariage (remplace le compte à rebours)"><textarea className="input" rows={2} value={cfg.afterMessage} onChange={(e) => set("afterMessage", e.target.value)} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <ImageInput label="Photo principale (intro)" value={cfg.heroImage} onChange={(v) => set("heroImage", v)} />
          <ImageInput label="Photo « univers »" value={cfg.universImage} onChange={(v) => set("universImage", v)} />
          <ImageInput label="Portrait des mariés" value={cfg.coupleImage} onChange={(v) => set("coupleImage", v)} />
          <ImageInput label="Photo du lieu" value={cfg.venueImage} onChange={(v) => set("venueImage", v)} />
        </div>
      </section>

      <section className="card space-y-3 p-5">
        <h2 className="font-semibold">Couleurs du dress code</h2>
        {(["colorsYes", "colorsNo"] as const).map((k) => (
          <div key={k}><p className="text-sm text-mute">{k === "colorsYes" ? "Recommandées" : "À éviter"}</p>
            <div className="mt-2 flex flex-wrap gap-2">{cfg[k].map((c, i) => (
              <span key={i} className="flex items-center gap-1.5 rounded-full border border-line bg-white py-1 pl-1 pr-2">
                <input type="color" value={c.hex} onChange={(e) => set(k, cfg[k].map((x, j) => j === i ? { ...x, hex: e.target.value } : x))} className="size-8 cursor-pointer rounded-full border-0 bg-transparent" aria-label="Couleur" />
                <input value={c.name} onChange={(e) => set(k, cfg[k].map((x, j) => j === i ? { ...x, name: e.target.value } : x))} className="w-24 bg-transparent text-sm outline-none" aria-label="Nom de la couleur" />
                <button onClick={() => set(k, cfg[k].filter((_, j) => j !== i))} aria-label="Retirer"><Trash2 size={14} className="text-mute" /></button>
              </span>))}
              <button className="btn-ghost btn-sm" onClick={() => set(k, [...cfg[k], { hex: "#cccccc", name: "Couleur" }])}><Plus size={14} /></button></div></div>
        ))}
      </section>

      <section className="card space-y-3 p-5">
        <h2 className="font-semibold">Contacts utiles</h2>
        {cfg.contacts.map((c, i) => (
          <div key={i} className="flex gap-2">
            <input className="input min-h-11" value={c.label} onChange={(e) => set("contacts", cfg.contacts.map((x, j) => j === i ? { ...x, label: e.target.value } : x))} aria-label="Rôle" />
            <input className="input min-h-11" value={c.phone} onChange={(e) => set("contacts", cfg.contacts.map((x, j) => j === i ? { ...x, phone: e.target.value } : x))} aria-label="Téléphone" />
            <button className="btn-ghost btn-sm" onClick={() => set("contacts", cfg.contacts.filter((_, j) => j !== i))} aria-label="Retirer"><Trash2 size={14} /></button>
          </div>))}
        <button className="btn-ghost btn-sm" onClick={() => set("contacts", [...cfg.contacts, { label: "", phone: "" }])}><Plus size={14} />Ajouter un contact</button>
      </section>

      <section className="card p-5">
        <div className="flex items-center justify-between"><h2 className="font-semibold">Notre histoire — moments</h2>
          <button className="btn-ghost btn-sm" onClick={() => act(() => api.saveMoment({ id: uid("m"), year: String(new Date().getFullYear()), title: "Nouveau moment", text: "", image: "", order: data!.moments.length + 1 }))}><Plus size={14} />Ajouter</button></div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">{data!.moments.map((m) => <MomentEditor key={m.id} m={m} onSave={(x) => act(() => api.saveMoment(x), "Moment enregistré")} onDelete={async () => { if (await ask(`Supprimer « ${m.title} » ?`)) act(() => api.deleteMoment(m.id)); }} />)}</div>
      </section>

      <section className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Galerie ({photos.length} photos)</h2>
          <div className="flex gap-2">
            <label className="btn-ghost btn-sm cursor-pointer"><Upload size={14} />{uploading ? `Envoi… (${uploading})` : "Ajouter des photos"}
              <input type="file" accept="image/*" multiple className="sr-only" onChange={async (e) => {
                const files = [...(e.target.files ?? [])]; setUploading(files.length);
                const added: Photo[] = [];
                for (const f of files) { try { added.push({ id: uid("p"), src: await api.uploadImage(f), alt: f.name.replace(/\.\w+$/, ""), order: 0 }); } catch (x) { toast((x as Error).message, "err"); } setUploading((n) => n - 1); }
                setPhotos((p) => [...p, ...added]);
              }} /></label>
            <button className="btn-gold btn-sm" onClick={() => act(() => api.savePhotos(photos), "Galerie publiée")}>Publier la galerie</button>
          </div>
        </div>
        <p className="mt-1 text-xs text-mute">Les 8 premières apparaissent dans l'animation « polaroïds ». Utilisez les flèches pour changer l'ordre.</p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {photos.map((p, i) => (
            <div key={p.id} className="group relative overflow-hidden rounded-xl bg-ivory">
              <img src={p.src} alt={p.alt} className="aspect-square w-full object-cover" />
              <span className="absolute left-1.5 top-1.5 rounded-full bg-night/70 px-2 text-xs text-ivory">{i + 1}</span>
              <div className="flex items-center justify-between gap-1 p-1.5">
                <button onClick={() => movePhoto(i, -1)} className="grid size-8 place-items-center rounded-lg hover:bg-white" aria-label="Avant"><ArrowLeft size={14} /></button>
                <button onClick={() => setPhotos(photos.filter((x) => x.id !== p.id))} className="grid size-8 place-items-center rounded-lg text-bad hover:bg-white" aria-label="Retirer"><Trash2 size={14} /></button>
                <button onClick={() => movePhoto(i, 1)} className="grid size-8 place-items-center rounded-lg hover:bg-white" aria-label="Après"><ArrowRight size={14} /></button>
              </div>
            </div>))}
        </div>
      </section>
    </div>
  );
}

function MomentEditor({ m, onSave, onDelete }: { m: Moment; onSave: (m: Moment) => void; onDelete: () => void }) {
  const [x, setX] = useState(m);
  return (
    <div className="space-y-2 rounded-xl border border-line p-3">
      <div className="flex gap-2"><input className="input min-h-11 w-24" value={x.year} onChange={(e) => setX({ ...x, year: e.target.value })} aria-label="Année" /><input className="input min-h-11" value={x.title} onChange={(e) => setX({ ...x, title: e.target.value })} aria-label="Titre" /></div>
      <textarea className="input" rows={2} value={x.text} onChange={(e) => setX({ ...x, text: e.target.value })} aria-label="Texte" />
      <ImageInput value={x.image} onChange={(v) => setX({ ...x, image: v })} label="Photo" />
      <div className="flex justify-between"><button className="btn-ghost btn-sm text-bad" onClick={onDelete}><Trash2 size={14} /></button><button className="btn-gold btn-sm" onClick={() => onSave(x)}>Enregistrer</button></div>
    </div>
  );
}
