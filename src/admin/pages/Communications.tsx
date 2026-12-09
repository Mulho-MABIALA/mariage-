import { Copy, Mail, MessageCircle } from "lucide-react";
import { useState } from "react";
import { api } from "@/lib/api";
import { fmtDateTime, inviteLink, mailLink, waLink } from "@/lib/format";
import { invitationMessage, reminderMessage } from "@/lib/messages";
import { useStore } from "@/lib/store";
import { PageHead, useAdmin } from "../ctx";
import { copyText } from "./Guests";

export default function Communications() {
  const { invs } = useAdmin();
  const { data, toast } = useStore();
  const cfg = data!.config;
  const [tab, setTab] = useState<"relance" | "jamais">("relance");
  const live = invs.filter((i) => !i.archived && !i.revoked);
  const pending = live.filter((i) => i.status === "pending");
  const never = live.filter((i) => !i.sends.length);
  const list = tab === "relance" ? pending : never;
  const msg = (i: (typeof invs)[number]) => (tab === "relance" ? reminderMessage(cfg, i) : invitationMessage(cfg, i, data!.events));

  return (
    <div>
      <PageHead title="Communications" sub="Préparez les envois WhatsApp et e-mail. Rien n'est envoyé automatiquement : vous validez chaque message dans l'application.">
        <button className="btn-ghost btn-sm" onClick={async () => { if (await copyText(list.map((i) => `${i.name} : ${inviteLink(cfg.siteUrl, i.token)}`).join("\n"))) toast(`${list.length} liens copiés`); }}><Copy size={14} />Copier tous les liens</button>
      </PageHead>
      <div className="mb-4 flex gap-2">
        <button onClick={() => setTab("relance")} className={`min-h-10 rounded-full border px-4 text-sm font-semibold ${tab === "relance" ? "border-night bg-night text-ivory" : "border-line bg-white"}`}>Relancer — en attente ({pending.length})</button>
        <button onClick={() => setTab("jamais")} className={`min-h-10 rounded-full border px-4 text-sm font-semibold ${tab === "jamais" ? "border-night bg-night text-ivory" : "border-line bg-white"}`}>Jamais envoyées ({never.length})</button>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {list.map((i) => (
          <div key={i.id} className="card min-w-0 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><b>{i.name}</b><p className="text-xs text-mute">{i.phone || "pas de téléphone"} · {i.email || "pas d'e-mail"}</p></div>
              <span className="text-xs text-mute">{i.sends[0] ? `Dernier envoi : ${fmtDateTime(i.sends[0].at)}` : "Jamais envoyé"}</span></div>
            <pre className="mt-3 max-h-28 overflow-auto whitespace-pre-wrap [overflow-wrap:anywhere] rounded-lg bg-ivory p-2 text-xs">{msg(i)}</pre>
            <div className="mt-3 flex flex-wrap gap-2">
              {i.phone && <a className="btn-gold btn-sm" target="_blank" rel="noopener" href={waLink(i.phone, msg(i))} onClick={() => api.logSend(i.id, "whatsapp", tab === "relance" ? "Relance" : "Invitation")}><MessageCircle size={14} />WhatsApp</a>}
              {i.email && <a className="btn-ghost btn-sm" href={mailLink(i.email, tab === "relance" ? "Petit rappel : votre réponse" : `Invitation au mariage de ${cfg.brideName} & ${cfg.groomName}`, msg(i))} onClick={() => api.logSend(i.id, "email", tab === "relance" ? "Relance" : "Invitation")}><Mail size={14} />E-mail</a>}
              <button className="btn-ghost btn-sm" onClick={async () => { if (await copyText(msg(i))) toast("Message copié"); }}><Copy size={14} />Copier</button>
            </div>
          </div>
        ))}
        {!list.length && <p className="text-mute">Personne dans cette liste. 🎉</p>}
      </div>
      <p className="mt-6 text-xs text-mute">Pour un envoi automatique d'e-mails (confirmation RSVP, relances), branchez un fournisseur comme Resend ou Brevo via une Edge Function Supabase — voir le README.</p>
    </div>
  );
}
