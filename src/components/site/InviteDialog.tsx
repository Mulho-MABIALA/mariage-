import { useState } from "react";
import { useNavigate } from "react-router";
import Modal from "@/components/ui/Modal";
import { api } from "@/lib/api";
import { useStore } from "@/lib/store";

/** Saisie manuelle du code (si l'invité n'a pas cliqué sur son lien). */
export default function InviteDialog({ open, onClose, stay }: { open: boolean; onClose: () => void; /** rester sur la page après ouverture (ex. page photos) */ stay?: boolean }) {
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();
  const guest = useStore((s) => s.guest);
  const submit = async (t: string) => {
    let token = t.trim();
    const m = token.match(/invitation\/([\w-]+)/);
    if (m) token = m[1];
    if (!token) return;
    setBusy(true); setErr("");
    const g = await useStore.getState().openInvitation(token).catch(() => null);
    setBusy(false);
    if (!g) return setErr("Ce code n'est pas valide ou a été révoqué. Vérifiez le lien reçu.");
    onClose(); if (!stay) nav(`/invitation/${token}`);
  };
  return (
    <Modal open={open} onClose={onClose} label="Ouvrir mon invitation">
      <p className="script text-4xl text-gold">Bienvenue</p>
      <h3 className="font-serif text-4xl font-semibold italic">Mon invitation</h3>
      {guest ? (
        <div className="mt-4"><p>Vous êtes connecté(e) en tant que <b>{guest.name}</b>.</p>
          <button className="btn-gold mt-5" onClick={() => { onClose(); nav("/invitation"); }}>Voir mon invitation</button></div>
      ) : (
        <form className="mt-4" onSubmit={(e) => { e.preventDefault(); submit(code); }}>
          <p className="text-mute">Votre lien personnel vous connecte automatiquement. Vous pouvez aussi coller ici le lien ou le code reçu par e-mail ou WhatsApp.</p>
          <label className="label mt-5" htmlFor="code">Lien ou code d'invitation</label>
          <input id="code" className="input" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" placeholder="ex. https://…/invitation/AbC123…" />
          {err && <p className="mt-2 text-sm text-bad" role="alert">{err}</p>}
          <button className="btn-gold mt-5" disabled={busy}>{busy ? "Vérification…" : "Ouvrir"}</button>
          {api.mode === "demo" && (
            <p className="mt-6 text-sm text-mute">Démo : {["aminata", "fam-ndiaye", "koffi", "jean-paul"].map((t) => (
              <button type="button" key={t} onClick={() => submit(t)} className="mx-1 my-1 rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-semibold">{t}</button>))}</p>
          )}
        </form>
      )}
    </Modal>
  );
}
