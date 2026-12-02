import { describe, expect, it } from "vitest";
import { validateRsvp, zonedToUtc } from "../rules";
import { computeStats } from "../stats";
import { seedEvents, seedInvitations } from "@/data/seed";

const inv = { seats: 3, eligibleEventIds: ["mariage", "repas"] };

describe("règles RSVP", () => {
  it("accepte une sélection valide", () => {
    expect(validateRsvp(inv, { decline: false, selections: { mariage: 2, repas: 3 }, companions: "", dietary: "", message: "" }).status).toBe("confirmed");
  });
  it("refuse un événement non éligible", () => {
    expect(() => validateRsvp(inv, { decline: false, selections: { dot: 1 }, companions: "", dietary: "", message: "" })).toThrow();
  });
  it("refuse un dépassement de places", () => {
    expect(() => validateRsvp(inv, { decline: false, selections: { repas: 4 }, companions: "", dietary: "", message: "" })).toThrow();
  });
  it("refuse une confirmation sans événement", () => {
    expect(() => validateRsvp(inv, { decline: false, selections: {}, companions: "", dietary: "", message: "" })).toThrow();
  });
  it("un refus vide les sélections", () => {
    expect(validateRsvp(inv, { decline: true, selections: { repas: 2 }, companions: "", dietary: "", message: "" })).toEqual({ status: "declined", selections: {} });
  });
});

describe("fuseau horaire", () => {
  it("convertit l'heure de Dakar (GMT) et de Paris (été, GMT+2)", () => {
    expect(zonedToUtc("2027-07-17T15:00", "Africa/Dakar").toISOString()).toBe("2027-07-17T15:00:00.000Z");
    expect(zonedToUtc("2027-07-17T15:00", "Europe/Paris").toISOString()).toBe("2027-07-17T13:00:00.000Z");
  });
});

describe("statistiques", () => {
  it("compte chaque personne une seule fois au total mais dans chaque événement", () => {
    const s = computeStats(seedInvitations, seedEvents);
    expect(s.uniqueConfirmed).toBe(4 + 5); // Ndiaye max 4, Sarr max 5
    expect(s.perEvent.find((p) => p.event.id === "repas")!.people).toBe(4 + 4);
    expect(s.invitedPeople).toBe(1 + 4 + 2 + 5 + 2);
  });
});
