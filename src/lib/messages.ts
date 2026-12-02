import { fmtDate, fmtTime, inviteLink } from "./format";
import type { EventItem, Invitation, SiteConfig } from "./types";

const evLines = (inv: Invitation, events: EventItem[]) =>
  events.filter((e) => inv.eligibleEventIds.includes(e.id)).map((e) => `• ${e.name} — ${fmtDate(e.date, { weekday: "long", day: "numeric", month: "long" })} à ${e.start}, ${e.venue}`).join("\n");

export function invitationMessage(cfg: SiteConfig, inv: Invitation, events: EventItem[], custom = "") {
  return `Bonjour ${inv.name},

${cfg.brideName} & ${cfg.groomName} ont la joie de vous inviter à leur mariage.
${custom ? custom + "\n" : ""}
${evLines(inv, events)}

Merci de confirmer votre présence avant le ${fmtDate(cfg.rsvpDeadline, { day: "numeric", month: "long" })} à ${fmtTime(cfg.rsvpDeadline)} via votre lien personnel (ne le partagez pas) :
${inviteLink(cfg.siteUrl, inv.token)}

Avec toute notre affection,
${cfg.brideName} & ${cfg.groomName}`;
}

export function reminderMessage(cfg: SiteConfig, inv: Invitation) {
  return `Bonjour ${inv.name},

Petit rappel : nous n'avons pas encore reçu votre réponse pour notre mariage. Pouvez-vous nous la donner avant le ${fmtDate(cfg.rsvpDeadline, { day: "numeric", month: "long" })} ?
${inviteLink(cfg.siteUrl, inv.token)}

Merci ! ${cfg.brideName} & ${cfg.groomName}`;
}

export function updateMessage(cfg: SiteConfig, inv: Invitation, ev: EventItem) {
  return `Bonjour ${inv.name},

Information mise à jour pour « ${ev.name} » : ${fmtDate(ev.date)} à ${ev.start}, ${ev.venue}, ${ev.address}, ${ev.city}.
Détails : ${inviteLink(cfg.siteUrl, inv.token)}

${cfg.brideName} & ${cfg.groomName}`;
}
