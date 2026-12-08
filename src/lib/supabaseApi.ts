/**
 * MODE PRODUCTION — Supabase (Postgres + Auth + Storage).
 * Toutes les règles sensibles (jeton, éligibilité, places, échéance, réservation atomique)
 * sont exécutées dans les fonctions SQL de supabase/migrations/001_schema.sql.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { compressImage, uid } from "./format";
import type { AdminGift, AdminSession, Api, EventItem, Gift, GuestView, Invitation, Photo, SiteConfig } from "./types";
import { ApiError } from "./types";
import { seedConfig } from "@/data/seed";

type Row = Record<string, any>;

const evFromRow = (r: Row): EventItem => ({
  id: r.id, name: r.name, description: r.description, date: r.date, start: r.start_time, end: r.end_time, venue: r.venue,
  address: r.address, city: r.city, country: r.country, dressCode: r.dress_code, mapsUrl: r.maps_url, image: r.image,
  info: r.info, addressGuestsOnly: r.address_guests_only, order: r.sort,
});
const evToRow = (e: EventItem) => ({
  id: e.id, name: e.name, description: e.description, date: e.date, start_time: e.start, end_time: e.end, venue: e.venue,
  address: e.address, city: e.city, country: e.country, dress_code: e.dressCode, maps_url: e.mapsUrl, image: e.image,
  info: e.info, address_guests_only: e.addressGuestsOnly, sort: e.order,
});
const giftFromRow = (r: Row): Gift => ({
  id: r.id, name: r.name, description: r.description, image: r.image, quantity: r.quantity, shopName: r.shop_name,
  shopAddress: r.shop_address, city: r.city, country: r.country, mapsUrl: r.maps_url, shopUrl: r.shop_url, status: r.status, order: r.sort,
});
const giftToRow = (g: Gift) => ({
  id: g.id, name: g.name, description: g.description, image: g.image, quantity: g.quantity, shop_name: g.shopName,
  shop_address: g.shopAddress, city: g.city, country: g.country, maps_url: g.mapsUrl, shop_url: g.shopUrl, sort: g.order,
});
const invFromRow = (r: Row): Invitation => ({
  id: r.id, token: r.invitation_secrets?.token ?? "", name: r.name, email: r.email, phone: r.phone, type: r.type,
  seats: r.seats, eligibleEventIds: r.eligible_event_ids ?? [], category: r.category, notes: r.notes, tableNumber: r.table_number ?? "", status: r.status,
  revoked: r.revoked, archived: r.archived, createdAt: r.created_at, rsvp: r.rsvp, sends: r.sends ?? [],
});

export function createSupabaseApi(url: string, key: string): Api {
  const sb: SupabaseClient = createClient(url, key);
  // NB : peut renvoyer null à l'exécution (maybeSingle / rpc sans résultat) — géré par l'appelant
  const ok = <T,>({ data, error }: { data: T; error: any }): NonNullable<T> => {
    if (error) throw new ApiError(error.message?.replace(/^.*?: /, "") || "Erreur serveur");
    return data as NonNullable<T>;
  };
  const guest = (raw: Row | null): GuestView | null =>
    raw && { ...(raw as GuestView), events: (raw.events ?? []).map(evFromRow) };

  return {
    mode: "supabase",

    async getPublicData() {
      const [c, m, e, g, p] = await Promise.all([
        sb.from("site_config").select("data").eq("id", 1).maybeSingle(),
        sb.from("moments").select("*").order("sort"),
        sb.from("public_events").select("*").order("sort"),
        sb.from("public_gifts").select("*").order("sort"),
        sb.from("photos").select("*").order("sort"),
      ]);
      return {
        config: { ...seedConfig, ...(ok(c)?.data ?? {}) } as SiteConfig,
        moments: ok(m).map((r: Row) => ({ id: r.id, year: r.year, title: r.title, text: r.text, image: r.image, order: r.sort })),
        events: ok(e).map(evFromRow),
        gifts: ok(g).map(giftFromRow),
        photos: ok(p).map((r: Row) => ({ id: r.id, src: r.src, alt: r.alt, order: r.sort })),
      };
    },

    async getInvitation(token) { return guest(ok(await sb.rpc("get_invitation", { p_token: token }))); },
    async submitRsvp(token, payload) { return guest(ok(await sb.rpc("submit_rsvp", { p_token: token, p_payload: payload })))!; },
    async reserveGift(token, giftId) { ok(await sb.rpc("reserve_gift", { p_token: token, p_gift: giftId })); },
    async cancelGift(token, giftId) { ok(await sb.rpc("cancel_gift", { p_token: token, p_gift: giftId })); },

    async signIn(email, password) {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw new ApiError("E-mail ou mot de passe incorrect.");
      const s = await this.getSession();
      if (!s) { await sb.auth.signOut(); throw new ApiError("Ce compte n'a pas accès à l'espace des mariés."); }
      return s;
    },
    async signOut() { await sb.auth.signOut(); },
    async getSession(): Promise<AdminSession | null> {
      const { data } = await sb.auth.getUser();
      if (!data.user) return null;
      const { data: a } = await sb.from("admins").select("email, role").eq("user_id", data.user.id).maybeSingle();
      return a ? { email: a.email, role: a.role } : null;
    },

    async listInvitations() {
      return ok(await sb.from("invitations").select("*, invitation_secrets(token)").order("created_at", { ascending: false })).map(invFromRow);
    },
    async saveInvitation(inv) {
      if (!inv.id) {
        const r = ok(await sb.rpc("admin_create_invitation", { p: inv })) as { id: string };
        return invFromRow(ok(await sb.from("invitations").select("*, invitation_secrets(token)").eq("id", r.id).single()));
      }
      ok(await sb.from("invitations").update({
        name: inv.name, email: inv.email, phone: inv.phone, type: inv.type, seats: inv.seats,
        eligible_event_ids: inv.eligibleEventIds, category: inv.category, notes: inv.notes, table_number: (inv.tableNumber ?? "").trim(),
      }).eq("id", inv.id));
      return invFromRow(ok(await sb.from("invitations").select("*, invitation_secrets(token)").eq("id", inv.id).single()));
    },
    async regenerateToken(id) { return ok(await sb.rpc("admin_regenerate_token", { p_id: id })) as string; },
    async setRevoked(id, revoked) { ok(await sb.from("invitations").update({ revoked }).eq("id", id)); },
    async setArchived(id, archived) { ok(await sb.from("invitations").update({ archived }).eq("id", id)); },
    async deleteInvitation(id) { ok(await sb.from("invitations").delete().eq("id", id)); },
    async adminSetRsvp(id, payload) { ok(await sb.rpc("admin_set_rsvp", { p_id: id, p_payload: payload })); },
    async logSend(id, channel, note = "") {
      const r = ok(await sb.from("invitations").select("sends").eq("id", id).single()) as Row;
      ok(await sb.from("invitations").update({ sends: [{ channel, at: new Date().toISOString(), note }, ...(r.sends ?? [])] }).eq("id", id));
    },
    async listHistory() {
      return ok(await sb.from("rsvp_history").select("*").order("at", { ascending: false })).map((r: Row) => ({
        id: r.id, invitationId: r.invitation_id, invitationName: r.invitation_name, at: r.at, origin: r.origin, before: r.before, after: r.after,
      }));
    },
    async listAudit() { return ok<any[] | null>(await sb.from("audit_log").select("*").order("at", { ascending: false }).limit(500)); },

    async saveEvent(e) { ok(await sb.from("events").upsert(evToRow(e))); },
    async deleteEvent(id) { ok(await sb.from("events").delete().eq("id", id)); },

    async listAdminGifts(): Promise<AdminGift[]> {
      const rows = ok(await sb.from("gifts").select("*, invitations(id, name)").order("sort"));
      return rows.map((r: Row) => ({ ...giftFromRow(r), reservedAt: r.reserved_at, reservedBy: r.invitations ? { invitationId: r.invitations.id, name: r.invitations.name } : null }));
    },
    async saveGift(g) { ok(await sb.from("gifts").upsert(giftToRow(g))); },
    async deleteGift(id) { ok(await sb.from("gifts").delete().eq("id", id)); },
    async setGiftGiven(id, given) {
      const r = ok(await sb.from("gifts").select("reserved_by").eq("id", id).single()) as Row;
      ok(await sb.from("gifts").update({ status: given ? "given" : r.reserved_by ? "reserved" : "available" }).eq("id", id));
    },
    async adminCancelReservation(id) {
      const r = ok(await sb.from("gifts").select("status").eq("id", id).single()) as Row;
      ok(await sb.from("gifts").update({ reserved_by: null, reserved_at: null, status: r.status === "given" ? "given" : "available" }).eq("id", id));
    },

    async saveConfig(c) { ok(await sb.from("site_config").upsert({ id: 1, data: c, updated_at: new Date().toISOString() })); },
    async saveMoment(m) { ok(await sb.from("moments").upsert({ id: m.id, year: m.year, title: m.title, text: m.text, image: m.image, sort: m.order })); },
    async deleteMoment(id) { ok(await sb.from("moments").delete().eq("id", id)); },
    async savePhotos(p: Photo[]) {
      const existing = ok(await sb.from("photos").select("id")) as Row[];
      const keep = new Set(p.map((x) => x.id));
      const gone = existing.filter((r) => !keep.has(r.id)).map((r) => r.id);
      if (gone.length) ok(await sb.from("photos").delete().in("id", gone));
      ok(await sb.from("photos").upsert(p.map((x, i) => ({ id: x.id, src: x.src, alt: x.alt, sort: i + 1 }))));
    },
    async getSharedAlbum(token) {
      const r = ok(await sb.rpc("get_shared_album", { p_token: token ?? "" })) as { status: "ok" | "closed" | "guests-only"; photos: Row[] };
      return { status: r.status, photos: (r.photos ?? []).map((x) => ({ id: x.id, src: x.src, alt: x.alt, order: x.sort })) };
    },
    async listSharedPhotos() {
      return ok(await sb.from("shared_photos").select("*").order("sort")).map((r: Row) => ({ id: r.id, src: r.src, alt: r.alt, order: r.sort }));
    },
    async saveSharedPhotos(p) {
      const existing = ok(await sb.from("shared_photos").select("id")) as Row[];
      const keep = new Set(p.map((x) => x.id));
      const gone = existing.filter((r) => !keep.has(r.id)).map((r) => r.id);
      if (gone.length) ok(await sb.from("shared_photos").delete().in("id", gone));
      if (p.length) ok(await sb.from("shared_photos").upsert(p.map((x, i) => ({ id: x.id, src: x.src, alt: x.alt, sort: i + 1 }))));
    },
    async uploadImage(file, opts) {
      // full : on garde l'original (photos à télécharger en haute définition)
      if (opts?.full) {
        const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
        const path = `album/${uid()}.${ext}`;
        ok(await sb.storage.from("media").upload(path, file, { contentType: file.type || "image/jpeg" }));
        return sb.storage.from("media").getPublicUrl(path).data.publicUrl;
      }
      const blob = await compressImage(file);
      const path = `${new Date().getFullYear()}/${uid()}.jpg`;
      ok(await sb.storage.from("media").upload(path, blob, { contentType: "image/jpeg" }));
      return sb.storage.from("media").getPublicUrl(path).data.publicUrl;
    },
  };
}
