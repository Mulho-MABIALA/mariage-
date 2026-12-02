import type { EventItem, Invitation } from "./types";

/**
 * Statistiques calculées uniquement à partir des réponses enregistrées.
 * - Une personne participant à plusieurs événements est comptée dans chacun,
 *   mais une seule fois dans le total des personnes uniques (max par invitation).
 */
export function computeStats(invs: Invitation[], events: EventItem[]) {
  const list = invs.filter((i) => !i.archived);
  const confirmed = list.filter((i) => i.status === "confirmed");
  const uniqueConfirmed = confirmed.reduce((a, i) => a + Math.max(0, ...Object.values(i.rsvp.selections)), 0);
  const perEvent = events.map((e) => {
    const eligible = list.filter((i) => i.eligibleEventIds.includes(e.id));
    const going = confirmed.filter((i) => (i.rsvp.selections[e.id] ?? 0) > 0);
    return {
      event: e,
      people: going.reduce((a, i) => a + (i.rsvp.selections[e.id] ?? 0), 0),
      invitations: going,
      invitedSeats: eligible.reduce((a, i) => a + i.seats, 0),
      pending: eligible.filter((i) => i.status === "pending").length,
      declinedOrSkipped: eligible.filter((i) => i.status === "declined" || (i.status === "confirmed" && !i.rsvp.selections[e.id])).length,
    };
  });
  return {
    invitations: list.length,
    invitedPeople: list.reduce((a, i) => a + i.seats, 0),
    pending: list.filter((i) => i.status === "pending").length,
    confirmed: confirmed.length,
    declined: list.filter((i) => i.status === "declined").length,
    uniqueConfirmed,
    perEvent,
    byCategory: (["famille", "amis", "collègues", "autre"] as const).map((c) => ({
      name: c,
      invitations: list.filter((i) => i.category === c).length,
      confirmed: confirmed.filter((i) => i.category === c).reduce((a, i) => a + Math.max(0, ...Object.values(i.rsvp.selections)), 0),
    })),
  };
}
export type Stats = ReturnType<typeof computeStats>;
