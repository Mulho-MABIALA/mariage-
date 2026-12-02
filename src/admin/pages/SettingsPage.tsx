import { useState } from "react";
import { api } from "@/lib/api";
import { useStore } from "@/lib/store";
import { isPast } from "@/lib/rules";
import type { SiteConfig } from "@/lib/types";
import { Field, PageHead, useAdmin } from "../ctx";

const TZ = ["Africa/Dakar", "Africa/Brazzaville", "Africa/Kinshasa", "Africa/Abidjan", "Africa/Douala", "Africa/Lagos", "Europe/Paris", "America/Montreal", "UTC"];

export default function SettingsPage() {
  const { act, ask, session } = useAdmin();
  const data = useStore((s) => s.data)!;
  const [c, setC] = useState<SiteConfig>(data.config);
  const set = <K extends keyof SiteConfig>(k: K, v: SiteConfig[K]) => setC((x) => ({ ...x, [k]: v }));
  return (
    <div className="space-y-6">
      <PageHead title="Paramètres" sub="Dates, échéance RSVP, règles et sécurité.">
        <button className="btn-gold btn-sm" onClick={() => act(() => api.saveConfig(c), "Paramètres enregistrés")}>Enregistrer</button>
      </PageHead>
      <section className="card grid gap-4 p-5 sm:grid-cols-2">
        <Field label="Date et heure du mariage" hint="Sert au compte à rebours."><input className="input" type="datetime-local" value={c.weddingDate} onChange={(e) => set("weddingDate", e.target.value)} /></Field>
        <Field label="Date limite des réponses (RSVP)" hint={isPast(c.rsvpDeadline, c.timezone) ? "⚠ Échéance passée : les invités ne peuvent plus modifier." : "Après cette date, le serveur bloque les modifications."}>
          <input className="input" type="datetime-local" value={c.rsvpDeadline} onChange={(e) => set("rsvpDeadline", e.target.value)} /></Field>
        <Field label="Fuseau horaire de référence"><select className="input" value={c.timezone} onChange={(e) => set("timezone", e.target.value)}>{TZ.map((t) => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Libellé affiché aux invités"><input className="input" value={c.tzLabel} onChange={(e) => set("tzLabel", e.target.value)} /></Field>
        <Field label="Adresse publique du site" hint="Utilisée pour fabriquer les liens d'invitation."><input className="input" type="url" value={c.siteUrl} onChange={(e) => set("siteUrl", e.target.value)} /></Field>
      </section>
      <section className="card space-y-3 p-5">
        <h2 className="font-semibold">Règles</h2>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-5 accent-gold" checked={c.guestCanCancelGift} onChange={(e) => set("guestCanCancelGift", e.target.checked)} />L'invité peut annuler lui-même sa réservation de cadeau</label>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="size-5 accent-gold" checked={c.askCompanionNames} onChange={(e) => set("askCompanionNames", e.target.checked)} />Demander les noms des accompagnants</label>
      </section>
      <section className="card p-5 text-sm">
        <h2 className="font-semibold">Comptes et sécurité</h2>
        <p className="mt-2">Connecté : <b>{session.email}</b> ({session.role}).</p>
        {api.mode === "demo" ? (
          <p className="mt-2 text-mute">Mode démo : les données sont enregistrées dans ce navigateur uniquement. Pour la mise en ligne, renseignez <code>VITE_SUPABASE_URL</code> et <code>VITE_SUPABASE_ANON_KEY</code> (voir README) : chaque marié aura son compte, avec les rôles owner / admin / viewer.</p>
        ) : (
          <p className="mt-2 text-mute">Ajoutez un administrateur : créez son compte dans Supabase → Authentication, puis ajoutez une ligne dans la table <code>admins</code> avec le rôle voulu (owner, admin ou viewer en lecture seule).</p>
        )}
      </section>
      {api.resetDemo && (
        <section className="card p-5">
          <h2 className="font-semibold">Démo</h2>
          <button className="btn-ghost btn-sm mt-3 text-bad" onClick={async () => { if (await ask("Remettre toutes les données de démonstration à zéro ?")) act(() => api.resetDemo!(), "Démo réinitialisée"); }}>Réinitialiser les données de démo</button>
        </section>
      )}
    </div>
  );
}
