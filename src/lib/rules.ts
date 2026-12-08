import type { EventItem, GuestView, Invitation, RsvpPayload, RsvpStatus } from "./types";
import { ApiError } from "./types";

/** Convertit une date locale "YYYY-MM-DDTHH:mm" d'un fuseau IANA en instant UTC. */
export function zonedToUtc(local: string, timeZone: string): Date {
  const [d, t = "00:00"] = local.split("T");
  const [y, m, day] = d.split("-").map(Number);
  const [hh, mm] = t.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, day, hh, mm);
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  });
  const parts = Object.fromEntries(fmt.formatToParts(new Date(guess)).map((p) => [p.type, p.value]));
  const asTz = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute);
  return new Date(guess - (asTz - guess));
}

export const isPast = (local: string, tz: string) => Date.now() > zonedToUtc(local, tz).getTime();

/**
 * Règles métier du RSVP (identiques à la fonction SQL submit_rsvp côté serveur).
 * Retourne le statut et des sélections nettoyées, ou lève une erreur lisible.
 */
export function validateRsvp(inv: Pick<Invitation, "seats" | "eligibleEventIds">, p: RsvpPayload): { status: RsvpStatus; selections: Record<string, number> } {
  if (p.decline) return { status: "declined", selections: {} };
  const selections: Record<string, number> = {};
  for (const [id, n] of Object.entries(p.selections)) {
    if (!n) continue;
    if (!inv.eligibleEventIds.includes(id)) throw new ApiError("Un des événements choisis ne fait pas partie de votre invitation.");
    if (!Number.isInteger(n) || n < 1 || n > inv.seats) throw new ApiError(`Le nombre de participants doit être compris entre 1 et ${inv.seats}.`);
    selections[id] = n;
  }
  if (!Object.keys(selections).length) throw new ApiError("Choisissez au moins un événement, ou déclinez l'invitation.");
  return { status: "confirmed", selections };
}

export function summarize(status: RsvpStatus, selections: Record<string, number>, events: EventItem[]): string {
  if (status === "pending") return "En attente";
  if (status === "declined") return "Refusé";
  return "Confirmé : " + Object.entries(selections).map(([k, v]) => `${events.find((e) => e.id === k)?.name ?? k} ×${v}`).join(", ");
}

export const statusLabel: Record<RsvpStatus, string> = { pending: "En attente", confirmed: "Confirmé", declined: "Refusé" };

export function toGuestView(inv: Invitation, events: EventItem[], deadline: string, tz: string, myGiftIds: string[]): GuestView {
  return {
    id: inv.id, name: inv.name, type: inv.type, seats: inv.seats, status: inv.status,
    events: events.filter((e) => inv.eligibleEventIds.includes(e.id)).sort((a, b) => a.order - b.order),
    rsvp: inv.rsvp, tableNumber: inv.tableNumber ?? "", deadline, locked: isPast(deadline, tz), myGiftIds,
  };
}
