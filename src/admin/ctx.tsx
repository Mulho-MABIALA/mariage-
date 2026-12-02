import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { ImagePlus } from "lucide-react";
import Modal from "@/components/ui/Modal";
import { api } from "@/lib/api";
import { useStore } from "@/lib/store";
import type { AdminGift, AdminSession, AuditEntry, HistoryEntry, Invitation } from "@/lib/types";

interface AdminData {
  session: AdminSession;
  invs: Invitation[];
  gifts: AdminGift[];
  history: HistoryEntry[];
  audit: AuditEntry[];
  reload: () => Promise<void>;
  /** exécute une action, affiche un toast, recharge les données */
  act: (fn: () => Promise<unknown>, ok?: string) => Promise<boolean>;
  /** boîte de confirmation (remplace window.confirm) */
  ask: (text: string) => Promise<boolean>;
}
const Ctx = createContext<AdminData | null>(null);
export const useAdmin = () => useContext(Ctx)!;

export function AdminProvider({ session, children }: { session: AdminSession; children: ReactNode }) {
  const [state, setState] = useState<Omit<AdminData, "session" | "reload" | "act" | "ask">>({ invs: [], gifts: [], history: [], audit: [] });
  const toast = useStore((s) => s.toast);
  const load = useStore((s) => s.load);
  const reload = useCallback(async () => {
    const [invs, gifts, history, audit] = await Promise.all([api.listInvitations(), api.listAdminGifts(), api.listHistory(), api.listAudit()]);
    setState({ invs, gifts, history, audit });
  }, []);
  useEffect(() => { reload().catch((e) => toast(e.message, "err")); }, [reload, toast]);
  const act = useCallback(async (fn: () => Promise<unknown>, ok?: string) => {
    try { await fn(); if (ok) toast(ok); return true; }
    catch (e) { toast((e as Error).message, "err"); return false; }
    finally { await Promise.all([reload(), load()]); }
  }, [reload, load, toast]);
  const [q, setQ] = useState<{ text: string; res: (b: boolean) => void } | null>(null);
  const ask = useCallback((text: string) => new Promise<boolean>((res) => setQ({ text, res })), []);
  const close = (b: boolean) => { q?.res(b); setQ(null); };
  return (
    <Ctx.Provider value={{ session, ...state, reload, act, ask }}>
      {children}
      <Modal open={!!q} onClose={() => close(false)} label="Confirmation">
        <p className="pr-10 text-lg font-semibold">{q?.text}</p>
        <div className="mt-6 flex justify-end gap-2"><button className="btn-ghost" onClick={() => close(false)}>Annuler</button><button className="btn-gold !border-bad !bg-bad" onClick={() => close(true)}>Confirmer</button></div>
      </Modal>
    </Ctx.Provider>
  );
}

export function PageHead({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="font-serif text-4xl font-semibold italic">{title}</h1>{sub && <p className="mt-1 text-sm text-mute">{sub}</p>}</div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Field({ label, children, hint, className = "" }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return <label className={`block ${className}`}><span className="label">{label}</span>{children}{hint && <span className="mt-1 block text-xs text-mute">{hint}</span>}</label>;
}

export function ImageInput({ value, onChange, label = "Image" }: { value: string; onChange: (v: string) => void; label?: string }) {
  const [busy, setBusy] = useState(false);
  const toast = useStore((s) => s.toast);
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex items-center gap-3">
        {value ? <img src={value} alt="" className="size-20 rounded-xl object-cover" /> : <div className="grid size-20 place-items-center rounded-xl bg-ivory text-mute"><ImagePlus /></div>}
        <label className="btn-ghost btn-sm cursor-pointer">
          {busy ? "Envoi…" : "Choisir une photo"}
          <input type="file" accept="image/*" className="sr-only" onChange={async (e) => {
            const f = e.target.files?.[0]; if (!f) return;
            setBusy(true);
            try { onChange(await api.uploadImage(f)); } catch (err) { toast((err as Error).message, "err"); } finally { setBusy(false); }
          }} />
        </label>
      </div>
    </div>
  );
}

export const canWrite = (s: AdminSession) => s.role !== "viewer";
