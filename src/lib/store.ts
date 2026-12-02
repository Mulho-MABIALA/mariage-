import { create } from "zustand";
import { api } from "./api";
import { onLocalChange } from "./localApi";
import type { GuestView, PublicData } from "./types";

const TOKEN_KEY = "mariage-virna:token";

interface Toast { id: number; text: string; tone: "ok" | "err" }

interface State {
  data: PublicData | null;
  error: string | null;
  guestToken: string | null;
  guest: GuestView | null;
  toasts: Toast[];
  load: () => Promise<void>;
  openInvitation: (token: string) => Promise<GuestView | null>;
  refreshGuest: () => Promise<void>;
  leaveInvitation: () => void;
  toast: (text: string, tone?: Toast["tone"]) => void;
}

export const useStore = create<State>((set, get) => ({
  data: null,
  error: null,
  guestToken: (() => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } })(),
  guest: null,
  toasts: [],
  async load() {
    try { set({ data: await api.getPublicData(), error: null }); }
    catch (e) { set({ error: (e as Error).message }); }
  },
  async openInvitation(token) {
    const g = await api.getInvitation(token);
    if (g) {
      try { localStorage.setItem(TOKEN_KEY, token); } catch { /* */ }
      set({ guestToken: token, guest: g });
    }
    return g;
  },
  async refreshGuest() {
    const t = get().guestToken;
    if (!t) return;
    const g = await api.getInvitation(t);
    if (!g) { get().leaveInvitation(); return; }
    set({ guest: g });
  },
  leaveInvitation() {
    try { localStorage.removeItem(TOKEN_KEY); } catch { /* */ }
    set({ guestToken: null, guest: null });
  },
  toast(text, tone = "ok") {
    const id = Date.now() + Math.random();
    set((s) => ({ toasts: [...s.toasts, { id, text, tone }] }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 3200);
  },
}));

// En mode démo, toute écriture (dashboard, autre onglet…) rafraîchit le site public
if (api.mode === "demo") {
  onLocalChange(() => { useStore.getState().load(); useStore.getState().refreshGuest(); });
  window.addEventListener("storage", (e) => { if (e.key === "mariage-virna:db") location.reload(); });
}
