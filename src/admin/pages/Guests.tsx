import { Archive, ArchiveRestore, Ban, LayoutGrid, Copy, Mail, MessageCircle, Pencil, RefreshCw, Search, Trash2, UserCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { api } from "@/lib/api";
import { fmtDateTime, inviteLink, mailLink, waLink } from "@/lib/format";
import { invitationMessage } from "@/lib/messages";
import { statusLabel, summarize, toGuestView } from "@/lib/rules";
import { useStore } from "@/lib/store";
import type { Invitation } from "@/lib/types";
import Modal from "@/components/ui/Modal";
import RsvpWizard from "@/components/site/RsvpWizard";
import InvitationForm, { emptyDraft, type InvDraft } from "../InvitationForm";
import { canWrite, PageHead, useAdmin } from "../ctx";

export async function copyText(t: string) {
  try { await navigator.clipboard.writeText(t); return true; }
  catch {
    const ta = Object.assign(document.createElement("textarea"), { value: t });
    document.body.append(ta); ta.select();
    const ok = document.execCommand("copy"); ta.remove(); return ok;
  }
}

export default function Guests() {
  const { invs, act, ask, history, session } = useAdmin();
  const { data, toast } = useStore();
  const cfg = data!.config, events = data!.events;
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [type, setType] = useState("");
  const [st, setSt] = useState("");
  const [showArch, setShowArch] = useState(false);
  const [form, setForm] = useState<{ draft: InvDraft; existing?: Invitation } | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [rsvpFor, setRsvpFor] = useState<Invitation | null>(null);
  const [custom, setCustom] = useState("");
  const [table, setTable] = useState("");
  const [plan, setPlan] = useState(false);
  const write = canWrite(session);

  const list = useMemo(() => invs.filter((i) =>
    (showArch ? i.archived : !i.archived) && (!q || `${i.name} ${i.email} ${i.phone}`.toLowerCase().includes(q.toLowerCase())) &&
    (!cat || i.category === cat) && (!table || (table === "—" ? !i.tableNumber : i.tableNumber === table)) && (!type || i.type === type) && (!st || i.status === st)), [invs, q, cat, table, type, st, showArch]);
  const cur = invs.find((i) => i.id === detail) ?? null;
  const tables = useMemo(() => [...new Set(invs.filter((i) => !i.archived && i.tableNumber).map((i) => i.tableNumber))].sort((a, b) => a.localeCompare(b, "fr", { numeric: true })), [invs]);

  const copyLink = async (i: Invitation) => { if (await copyText(inviteLink(cfg.siteUrl, i.token))) { toast("Lien copié"); api.logSend(i.id, "copie", "Lien copié"); } };
  const save = async (d: InvDraft) => {
    let created: Invitation | null = null;
    const ok = await act(async () => { created = await api.saveInvitation(d); }, d.id ? "Invitation enregistrée" : "Invitation créée : lien prêt à envoyer");
    if (ok) { setForm(null); if (created && !d.id) setDetail((created as Invitation).id); }
  };

  return (
    <div>
      <PageHead title="Invités & invitations" sub={`${invs.filter((i) => !i.archived).length} invitations · ${invs.filter((i) => !i.archived).reduce((a, i) => a + i.seats, 0)} places`}>
        <button className="btn-ghost btn-sm" onClick={() => setPlan(true)}><LayoutGrid size={14} />Plan de table</button>
        {write && <button className="btn-gold btn-sm" onClick={() => setForm({ draft: emptyDraft(events.map((e) => e.id)) })}>+ Nouvelle invitation</button>}
      </PageHead>

      <div className="card mb-4 flex flex-wrap gap-2 p-3">
        <label className="relative min-w-[200px] flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" /><input className="input min-h-11 pl-9" placeholder="Rechercher un nom, e-mail, téléphone" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" /></label>
        <select className="input min-h-11 w-auto" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Catégorie"><option value="">Toutes catégories</option>{["famille", "amis", "collègues", "autre"].map((c) => <option key={c}>{c}</option>)}</select>
        <select className="input min-h-11 w-auto" value={type} onChange={(e) => setType(e.target.value)} aria-label="Type"><option value="">Tous types</option><option value="individual">Individuelle</option><option value="family">Familiale</option></select>
        <select className="input min-h-11 w-auto" value={st} onChange={(e) => setSt(e.target.value)} aria-label="Statut"><option value="">Tous statuts</option><option value="pending">En attente</option><option value="confirmed">Confirmé</option><option value="declined">Refusé</option></select>
        <select className="input min-h-11 w-auto" value={table} onChange={(e) => setTable(e.target.value)} aria-label="Table"><option value="">Toutes les tables</option><option value="—">Sans table</option>{tables.map((t) => <option key={t} value={t}>Table {t}</option>)}</select>
        <label className="flex items-center gap-2 px-2 text-sm"><input type="checkbox" checked={showArch} onChange={(e) => setShowArch(e.target.checked)} className="size-4 accent-gold" />Archivées</label>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="hidden bg-ivory text-left text-xs uppercase tracking-wider text-mute md:table-header-group">
            <tr><th className="p-3">Invité</th><th className="p-3">Table</th><th className="p-3">Type</th><th className="p-3 text-right">Places</th><th className="p-3">Événements</th><th className="p-3">Statut</th><th className="p-3">Envoi</th><th className="p-3" /></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {list.map((i) => (
              <tr key={i.id} className="grid cursor-pointer grid-cols-[1fr_auto] gap-1 p-3 hover:bg-ivory/60 md:table-row md:p-0" onClick={() => setDetail(i.id)}>
                <td className="md:p-3"><b>{i.name}</b>{i.revoked && <span className="pill-declined ml-2">lien révoqué</span>}<span className="block text-xs text-mute">{i.category}{i.email && ` · ${i.email}`}{i.phone && ` · ${i.phone}`}</span>{i.notes && <span className="block text-xs text-gold">{i.notes}</span>}</td>
                <td className="col-span-2 md:table-cell md:p-3">{i.tableNumber ? <span className="pill bg-ivory text-ink">Table {i.tableNumber}</span> : <span className="text-xs text-mute">—</span>}</td>
                <td className="hidden md:table-cell md:p-3">{i.type === "family" ? "Familiale" : "Individuelle"}</td>
                <td className="hidden text-right tabular-nums md:table-cell md:p-3">{i.seats}</td>
                <td className="col-span-2 text-xs text-mute md:table-cell md:p-3 md:text-sm md:text-ink">{i.eligibleEventIds.map((id) => events.find((e) => e.id === id)?.name).filter(Boolean).join(", ")}</td>
                <td className="row-start-1 md:table-cell md:p-3"><span className={`pill-${i.status}`}>{statusLabel[i.status]}</span></td>
                <td className="hidden text-xs text-mute md:table-cell md:p-3">{i.sends[0] ? `${i.sends[0].channel} · ${fmtDateTime(i.sends[0].at)}` : "—"}</td>
                <td className="hidden md:table-cell md:p-3" onClick={(e) => e.stopPropagation()}><button className="btn-ghost btn-sm" onClick={() => copyLink(i)}><Copy size={14} />Lien</button></td>
              </tr>
            ))}
            {!list.length && <tr><td className="p-6 text-center text-mute" colSpan={8}>Aucun invité ne correspond.</td></tr>}
          </tbody>
        </table>
      </div>

      <Modal open={!!form} onClose={() => setForm(null)} label="Invitation">{form && <InvitationForm initial={form.draft} existing={form.existing} onSave={save} onCancel={() => setForm(null)} />}</Modal>

      <Modal open={!!cur && !form && !rsvpFor} onClose={() => setDetail(null)} wide label="Fiche invité">
        {cur && (() => {
          const msg = invitationMessage(cfg, cur, events, custom);
          const link = inviteLink(cfg.siteUrl, cur.token);
          return (
            <div>
              <div className="flex flex-wrap items-center gap-3"><h2 className="font-serif text-3xl font-semibold italic">{cur.name}</h2><span className={`pill-${cur.status}`}>{statusLabel[cur.status]}</span></div>
              <p className="mt-1 text-sm text-mute">{cur.type === "family" ? "Invitation familiale" : "Invitation individuelle"} · {cur.seats} place(s) · {cur.category} · créée le {fmtDateTime(cur.createdAt)}</p>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl bg-ivory p-4 text-sm">
                  <h3 className="mb-2 font-semibold">Coordonnées</h3>
                  <p>{cur.email || "Pas d'e-mail"}<br />{cur.phone || "Pas de téléphone"}</p>
                  <p className="mt-2"><b>Table :</b> {cur.tableNumber || "non attribuée"}</p>
                  {cur.notes && <p className="mt-2 text-gold">Note : {cur.notes}</p>}
                  <h3 className="mb-1 mt-4 font-semibold">Réponse</h3>
                  <p>{summarize(cur.status, cur.rsvp.selections, events)}</p>
                  {cur.rsvp.companions && <p>Accompagnants : {cur.rsvp.companions}</p>}
                  {cur.rsvp.dietary && <p>Alimentation : {cur.rsvp.dietary}</p>}
                  {cur.rsvp.message && <p className="italic">« {cur.rsvp.message} »</p>}
                  {cur.rsvp.updatedAt && <p className="mt-1 text-xs text-mute">Mise à jour : {fmtDateTime(cur.rsvp.updatedAt)}</p>}
                </div>
                <div className="rounded-2xl border border-line p-4 text-sm">
                  <h3 className="mb-2 font-semibold">Lien personnel</h3>
                  <code className="block break-all rounded-lg bg-ivory p-2 text-xs">{link}</code>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button className="btn-ghost btn-sm" onClick={() => copyLink(cur)}><Copy size={14} />Copier</button>
                    {write && <button className="btn-ghost btn-sm" onClick={() => act(() => api.regenerateToken(cur.id), "Nouveau lien généré : l'ancien ne fonctionne plus")}><RefreshCw size={14} />Renouveler</button>}
                    {write && <button className="btn-ghost btn-sm" onClick={() => act(() => api.setRevoked(cur.id, !cur.revoked), cur.revoked ? "Lien réactivé" : "Lien révoqué")}><Ban size={14} />{cur.revoked ? "Réactiver" : "Révoquer"}</button>}
                  </div>
                  <h3 className="mb-1 mt-4 font-semibold">Suivi des envois</h3>
                  <ul className="text-xs text-mute">{cur.sends.slice(0, 5).map((s, k) => <li key={k}>{s.channel} · {fmtDateTime(s.at)} {s.note && `· ${s.note}`}</li>)}{!cur.sends.length && <li>Aucun envoi enregistré.</li>}</ul>
                  <p className="mt-1 text-[11px] text-mute">« Ouvert » signifie que le message a été préparé, pas qu'il a été délivré.</p>
                </div>
              </div>

              <h3 className="mb-2 mt-6 font-semibold">Envoyer l'invitation</h3>
              <input className="input min-h-11" placeholder="Texte personnalisé (facultatif)" value={custom} onChange={(e) => setCustom(e.target.value)} />
              <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap [overflow-wrap:anywhere] rounded-xl bg-ivory p-3 text-xs">{msg}</pre>
              <div className="mt-3 flex flex-wrap gap-2">
                <a className={`btn-gold btn-sm ${!cur.phone ? "pointer-events-none opacity-40" : ""}`} href={waLink(cur.phone, msg)} target="_blank" rel="noopener" onClick={() => api.logSend(cur.id, "whatsapp", "Message WhatsApp ouvert")}><MessageCircle size={14} />WhatsApp</a>
                <a className={`btn-ghost btn-sm ${!cur.email ? "pointer-events-none opacity-40" : ""}`} href={mailLink(cur.email, `Invitation au mariage de ${cfg.brideName} & ${cfg.groomName}`, msg)} onClick={() => api.logSend(cur.id, "email", "Brouillon e-mail ouvert")}><Mail size={14} />E-mail</a>
                <button className="btn-ghost btn-sm" onClick={async () => { if (await copyText(msg)) toast("Message copié"); }}><Copy size={14} />Copier le message</button>
              </div>

              <h3 className="mb-2 mt-6 font-semibold">Historique</h3>
              <ul className="space-y-1 text-xs">{history.filter((h) => h.invitationId === cur.id).map((h) => <li key={h.id}><b>{fmtDateTime(h.at)}</b> · {h.origin} · {h.before} → {h.after}</li>)}
                {!history.some((h) => h.invitationId === cur.id) && <li className="text-mute">Aucune modification.</li>}</ul>

              {write && (
                <div className="mt-7 flex flex-wrap gap-2 border-t border-line pt-5">
                  <button className="btn-ghost btn-sm" onClick={() => setForm({ draft: { ...cur }, existing: cur })}><Pencil size={14} />Modifier</button>
                  <button className="btn-ghost btn-sm" onClick={() => setRsvpFor(cur)}><UserCheck size={14} />Modifier la réponse</button>
                  <button className="btn-ghost btn-sm" onClick={() => act(() => api.setArchived(cur.id, !cur.archived), cur.archived ? "Invitation restaurée" : "Invitation archivée")}>{cur.archived ? <ArchiveRestore size={14} /> : <Archive size={14} />}{cur.archived ? "Restaurer" : "Archiver"}</button>
                  <button className="btn-ghost btn-sm text-bad" onClick={async () => { if (await ask(`Supprimer définitivement l'invitation « ${cur.name} » et sa réponse ? Cette action est irréversible.`)) { await act(() => api.deleteInvitation(cur.id), "Invitation supprimée"); setDetail(null); } }}><Trash2 size={14} />Supprimer</button>
                </div>
              )}
            </div>
          );
        })()}
      </Modal>

      <Modal open={plan} onClose={() => setPlan(false)} wide label="Plan de table">
        <h2 className="font-serif text-3xl font-semibold italic">Plan de table</h2>
        <p className="mt-1 text-sm text-mute">Personnes comptées : confirmées au repas (ou à l'événement le plus nombreux) · places invitées entre parenthèses.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {[...tables, ""].map((t) => {
            const list = invs.filter((i) => !i.archived && (i.tableNumber || "") === t);
            if (!list.length) return null;
            const people = list.filter((i) => i.status === "confirmed").reduce((a, i) => a + Math.max(0, ...Object.values(i.rsvp.selections)), 0);
            return (
              <div key={t || "none"} className={`rounded-2xl border p-4 ${t ? "border-line bg-white" : "border-dashed border-line bg-ivory"}`}>
                <div className="flex items-baseline justify-between"><b className="font-serif text-2xl italic">{t ? `Table ${t}` : "Sans table"}</b><span className="text-sm"><b>{people}</b> pers. <span className="text-mute">({list.reduce((a, i) => a + i.seats, 0)})</span></span></div>
                <ul className="mt-2 space-y-1 text-sm">{list.map((i) => <li key={i.id} className="flex justify-between gap-2"><button className="text-left hover:underline" onClick={() => { setPlan(false); setDetail(i.id); }}>{i.name}</button><span className={`pill-${i.status}`}>{statusLabel[i.status]}</span></li>)}</ul>
              </div>
            );
          })}
        </div>
      </Modal>

      <Modal open={!!rsvpFor} onClose={() => setRsvpFor(null)} label="Modification exceptionnelle">
        {rsvpFor && (
          <div>
            <p className="mb-4 rounded-xl bg-[#f1e7d6] p-3 text-sm text-warn">Modification administrateur pour <b>{rsvpFor.name}</b> : autorisée même après la date limite, et tracée dans l'historique.</p>
            <RsvpWizard admin guest={toGuestView(rsvpFor, events, cfg.rsvpDeadline, cfg.timezone, [])} cfg={cfg} onCancel={() => setRsvpFor(null)}
              onSubmit={async (p) => { const ok = await act(() => api.adminSetRsvp(rsvpFor.id, p), "Réponse modifiée"); if (ok) setRsvpFor(null); }} />
          </div>
        )}
      </Modal>
    </div>
  );
}
