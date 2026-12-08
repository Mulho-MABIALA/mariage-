/**
 * MODE DÉMO — reproduit le comportement du serveur dans le navigateur (localStorage).
 * Les mêmes règles sont appliquées côté base dans supabase/migrations (fonctions SQL).
 */
import { seedConfig, seedEvents, seedGifts, seedInvitations, seedMoments, seedPhotos, seedShared } from "@/data/seed";
import { compressImage, newToken, uid } from "./format";
import { summarize, toGuestView, validateRsvp, isPast } from "./rules";
import type { AdminGift, AdminSession, Api, AuditEntry, HistoryEntry, Invitation, RsvpPayload, SiteConfig, Moment, EventItem, Photo, SharedPhoto } from "./types";
import { ApiError } from "./types";

interface DB {
  v: number;
  config: SiteConfig;
  moments: Moment[];
  events: EventItem[];
  gifts: AdminGift[];
  photos: Photo[];
  shared: SharedPhoto[];
  invitations: Invitation[];
  history: HistoryEntry[];
  audit: AuditEntry[];
}
const KEY = "mariage-virna:db";
const DB_VERSION = 5; // à incrémenter quand le contenu d'exemple change
const SESSION = "mariage-virna:admin";
export const DEMO_ADMIN = { email: "virna@exemple.com", password: "virna2027" };

const fresh = (): DB => structuredClone({
  v: DB_VERSION, config: seedConfig, moments: seedMoments, events: seedEvents, gifts: seedGifts, photos: seedPhotos, shared: seedShared,
  invitations: seedInvitations, history: [
    { id: "h1", invitationId: "inv-ndiaye", invitationName: "Famille Ndiaye", at: "2026-11-20T10:12:00Z", origin: "invité", before: "En attente", after: "Confirmé : La Dot ×4, Mariage officiel ×3, Le Repas ×4" },
    { id: "h2", invitationId: "inv-jp", invitationName: "Jean-Paul Mabiala", at: "2026-11-25T18:40:00Z", origin: "invité", before: "En attente", after: "Refusé" },
    { id: "h3", invitationId: "inv-sarr", invitationName: "Famille Sarr", at: "2026-11-28T14:00:00Z", origin: "invité", before: "En attente", after: "Confirmé : Mariage officiel ×5, Le Repas ×4" },
  ], audit: [],
});

let db: DB = (() => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const d = JSON.parse(raw) as DB; if (d.v === DB_VERSION) return d; }
  } catch { /* stockage indisponible */ }
  return fresh();
})();

const listeners = new Set<() => void>();
export const onLocalChange = (fn: () => void) => (listeners.add(fn), () => listeners.delete(fn));
const commit = () => {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* quota */ }
  listeners.forEach((l) => l());
};
const wait = (ms = 120) => new Promise((r) => setTimeout(r, ms));
const clone = <T,>(x: T): T => structuredClone(x);
const now = () => new Date().toISOString();

function session(): AdminSession | null {
  try { return JSON.parse(sessionStorage.getItem(SESSION) || "null"); } catch { return null; }
}
function requireAdmin(write = true) {
  const s = session();
  if (!s) throw new ApiError("Session expirée : reconnectez-vous.");
  if (write && s.role === "viewer") throw new ApiError("Votre rôle ne permet pas de modifier.");
  return s;
}
function audit(action: string, detail: string) {
  db.audit.unshift({ id: uid("a"), at: now(), actor: session()?.email ?? "système", action, detail });
  db.audit = db.audit.slice(0, 500);
}
function byToken(token: string) {
  const inv = db.invitations.find((i) => i.token === token && !i.revoked && !i.archived);
  if (!inv) throw new ApiError("Ce lien d'invitation n'est pas valide ou a été révoqué.");
  return inv;
}
function applyRsvp(inv: Invitation, p: RsvpPayload, origin: HistoryEntry["origin"]) {
  const { status, selections } = validateRsvp(inv, p);
  const before = summarize(inv.status, inv.rsvp.selections, db.events);
  inv.status = status;
  inv.rsvp = {
    selections,
    companions: p.decline ? "" : p.companions.slice(0, 500),
    dietary: p.decline ? "" : p.dietary.slice(0, 300),
    message: p.message.slice(0, 1000),
    updatedAt: now(),
    firstConfirmedAt: inv.rsvp.firstConfirmedAt ?? (status === "confirmed" ? now() : null),
  };
  db.history.unshift({ id: uid("h"), invitationId: inv.id, invitationName: inv.name, at: now(), origin, before, after: summarize(status, selections, db.events) });
}

export const localApi: Api = {
  mode: "demo",

  async getPublicData() {
    const strip = ({ reservedBy: _r, reservedAt: _a, ...g }: AdminGift) => g;
    return clone({
      config: db.config,
      moments: [...db.moments].sort((a, b) => a.order - b.order),
      events: [...db.events].sort((a, b) => a.order - b.order),
      gifts: [...db.gifts].sort((a, b) => a.order - b.order).map(strip),
      photos: [...db.photos].sort((a, b) => a.order - b.order),
    });
  },

  async getInvitation(token) {
    await wait();
    const inv = db.invitations.find((i) => i.token === token && !i.revoked && !i.archived);
    if (!inv) return null;
    const mine = db.gifts.filter((g) => g.reservedBy?.invitationId === inv.id && g.status === "reserved").map((g) => g.id);
    return clone(toGuestView(inv, db.events, db.config.rsvpDeadline, db.config.timezone, mine));
  },

  async submitRsvp(token, payload) {
    await wait(300);
    const inv = byToken(token);
    if (isPast(db.config.rsvpDeadline, db.config.timezone)) throw new ApiError("La date limite est dépassée : votre réponse ne peut plus être modifiée.");
    applyRsvp(inv, payload, "invité");
    commit();
    return (await this.getInvitation(token))!;
  },

  async reserveGift(token, giftId) {
    await wait(250);
    const inv = byToken(token);
    const g = db.gifts.find((x) => x.id === giftId);
    if (!g) throw new ApiError("Cadeau introuvable.");
    // opération "atomique" : vérification + écriture sans attente intermédiaire
    if (g.status !== "available") throw new ApiError("Désolé, ce cadeau vient d'être réservé par un autre invité.");
    g.status = "reserved";
    g.reservedBy = { invitationId: inv.id, name: inv.name };
    g.reservedAt = now();
    commit();
  },

  async cancelGift(token, giftId) {
    await wait(200);
    const inv = byToken(token);
    if (!db.config.guestCanCancelGift) throw new ApiError("L'annulation se fait auprès des mariés.");
    const g = db.gifts.find((x) => x.id === giftId);
    if (!g || g.reservedBy?.invitationId !== inv.id || g.status !== "reserved") throw new ApiError("Cette réservation ne vous appartient pas.");
    g.status = "available"; g.reservedBy = null; g.reservedAt = null;
    commit();
  },

  async signIn(email, password) {
    await wait(400);
    if (email.trim().toLowerCase() !== DEMO_ADMIN.email || password !== DEMO_ADMIN.password) throw new ApiError("E-mail ou mot de passe incorrect.");
    const s: AdminSession = { email: DEMO_ADMIN.email, role: "owner" };
    sessionStorage.setItem(SESSION, JSON.stringify(s));
    audit("Connexion", s.email); commit();
    return s;
  },
  async signOut() { sessionStorage.removeItem(SESSION); },
  async getSession() { return session(); },

  async listInvitations() { requireAdmin(false); return clone(db.invitations); },

  async saveInvitation(data) {
    requireAdmin();
    if (data.id) {
      const inv = db.invitations.find((i) => i.id === data.id);
      if (!inv) throw new ApiError("Invitation introuvable.");
      Object.assign(inv, { ...data, rsvp: inv.rsvp, token: inv.token, status: inv.status });
      audit("Invitation modifiée", inv.name); commit();
      return clone(inv);
    }
    const inv: Invitation = {
      id: uid("inv-"), token: newToken(), name: data.name ?? "", email: data.email ?? "", phone: data.phone ?? "",
      type: data.type ?? "individual", seats: Math.max(1, data.seats ?? 1), eligibleEventIds: data.eligibleEventIds ?? [],
      category: data.category ?? "autre", notes: data.notes ?? "", tableNumber: (data.tableNumber ?? "").trim(), status: "pending", revoked: false, archived: false,
      createdAt: now(), rsvp: { selections: {}, companions: "", dietary: "", message: "", updatedAt: null, firstConfirmedAt: null }, sends: [],
    };
    db.invitations.unshift(inv);
    audit("Invitation créée", inv.name); commit();
    return clone(inv);
  },
  async regenerateToken(id) {
    requireAdmin();
    const inv = db.invitations.find((i) => i.id === id)!;
    inv.token = newToken(); inv.revoked = false;
    audit("Lien régénéré", inv.name); commit();
    return inv.token;
  },
  async setRevoked(id, revoked) { requireAdmin(); const inv = db.invitations.find((i) => i.id === id)!; inv.revoked = revoked; audit(revoked ? "Lien révoqué" : "Lien réactivé", inv.name); commit(); },
  async setArchived(id, archived) { requireAdmin(); const inv = db.invitations.find((i) => i.id === id)!; inv.archived = archived; audit(archived ? "Invitation archivée" : "Invitation restaurée", inv.name); commit(); },
  async deleteInvitation(id) {
    requireAdmin();
    const inv = db.invitations.find((i) => i.id === id);
    db.invitations = db.invitations.filter((i) => i.id !== id);
    db.gifts.forEach((g) => { if (g.reservedBy?.invitationId === id && g.status === "reserved") { g.status = "available"; g.reservedBy = null; g.reservedAt = null; } });
    audit("Invitation supprimée", inv?.name ?? id); commit();
  },
  async adminSetRsvp(id, payload) {
    requireAdmin();
    const inv = db.invitations.find((i) => i.id === id)!;
    applyRsvp(inv, payload, "administrateur");
    audit("RSVP modifié par un administrateur", inv.name); commit();
  },
  async logSend(id, channel, note = "") {
    requireAdmin();
    const inv = db.invitations.find((i) => i.id === id)!;
    inv.sends.unshift({ channel, at: now(), note });
    commit();
  },
  async listHistory() { requireAdmin(false); return clone(db.history); },
  async listAudit() { requireAdmin(false); return clone(db.audit); },

  async saveEvent(e) {
    requireAdmin();
    const i = db.events.findIndex((x) => x.id === e.id);
    if (i >= 0) db.events[i] = e; else db.events.push(e);
    audit("Événement enregistré", e.name); commit();
  },
  async deleteEvent(id) {
    requireAdmin();
    const used = db.invitations.some((i) => i.eligibleEventIds.includes(id) && (i.rsvp.selections[id] ?? 0) > 0);
    if (used) throw new ApiError("Des invités ont déjà confirmé cet événement : retirez d'abord leurs participations.");
    db.events = db.events.filter((e) => e.id !== id);
    db.invitations.forEach((i) => (i.eligibleEventIds = i.eligibleEventIds.filter((x) => x !== id)));
    audit("Événement supprimé", id); commit();
  },

  async listAdminGifts() { requireAdmin(false); return clone([...db.gifts].sort((a, b) => a.order - b.order)); },
  async saveGift(g) {
    requireAdmin();
    const i = db.gifts.findIndex((x) => x.id === g.id);
    if (i >= 0) db.gifts[i] = { ...db.gifts[i], ...g, status: db.gifts[i].status };
    else db.gifts.push({ ...g, status: "available", reservedBy: null, reservedAt: null });
    audit("Cadeau enregistré", g.name); commit();
  },
  async deleteGift(id) { requireAdmin(); db.gifts = db.gifts.filter((g) => g.id !== id); audit("Cadeau supprimé", id); commit(); },
  async setGiftGiven(id, given) {
    requireAdmin();
    const g = db.gifts.find((x) => x.id === id)!;
    g.status = given ? "given" : g.reservedBy ? "reserved" : "available";
    audit(given ? "Cadeau marqué offert" : "Statut offert retiré", g.name); commit();
  },
  async adminCancelReservation(id) {
    requireAdmin();
    const g = db.gifts.find((x) => x.id === id)!;
    g.reservedBy = null; g.reservedAt = null;
    if (g.status !== "given") g.status = "available";
    audit("Réservation annulée par un administrateur", g.name); commit();
  },

  async saveConfig(c) { requireAdmin(); db.config = c; audit("Contenu du site modifié", "Paramètres"); commit(); },
  async saveMoment(m) { requireAdmin(); const i = db.moments.findIndex((x) => x.id === m.id); if (i >= 0) db.moments[i] = m; else db.moments.push(m); commit(); },
  async deleteMoment(id) { requireAdmin(); db.moments = db.moments.filter((m) => m.id !== id); commit(); },
  async savePhotos(p) { requireAdmin(); db.photos = p.map((x, i) => ({ ...x, order: i + 1 })); audit("Galerie modifiée", `${p.length} photos`); commit(); },
  async getSharedAlbum(token) {
    await wait();
    if (!db.config.photosOpen) return { status: "closed", photos: [] };
    if (db.config.photosGuestsOnly && !db.invitations.some((i) => i.token === token && !i.revoked && !i.archived)) return { status: "guests-only", photos: [] };
    return { status: "ok", photos: clone([...db.shared].sort((a, b) => a.order - b.order)) };
  },
  async listSharedPhotos() { requireAdmin(false); return clone([...db.shared].sort((a, b) => a.order - b.order)); },
  async saveSharedPhotos(p) {
    requireAdmin();
    db.shared = p.map((x, i) => ({ ...x, order: i + 1 }));
    audit("Album à télécharger modifié", `${p.length} photos`);
    commit();
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { throw new ApiError("Mémoire du navigateur pleine (mode démo) : en production, les photos vont dans Supabase Storage sans limite."); }
  },
  async uploadImage(file) {
    // mode démo : stockage navigateur limité → image réduite
    const blob = await compressImage(file, 1400, 0.78);
    return new Promise((res) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.readAsDataURL(blob); });
  },
  async resetDemo() { db = fresh(); commit(); },
};
