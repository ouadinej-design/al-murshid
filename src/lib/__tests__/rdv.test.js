import { describe, it, expect, beforeEach } from "vitest";
import { disable, commit, getRdv, markDone, skipToday, snooze, canSnooze, gateDue, doneToday, streakInfo, missedDays, pledgeOwed, payPledge, buildIcs, waLink, cleanPhone, timeReached } from "../rdv";

beforeEach(() => {
  const store = {};
  globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
});
const at = (d, h = 7, m = 0) => new Date(2026, 11, d, h, m);

describe("rendez-vous quotidien", () => {
  it("par défaut : dhikr + Coran à 05:30, porte à partir de 5h30", () => {
    expect(getRdv().time).toBe("05:30"); expect(getRdv().withDhikr).toBe(true);
    expect(gateDue(at(5, 5, 29))).toBe(false); expect(gateDue(at(5, 5, 30))).toBe(true);
    disable(); expect(gateDue(at(5, 7))).toBe(false);
  });
  it("la porte s'ouvre à l'heure choisie, jusqu'à ce que ce soit fait", () => {
    commit({ anchor: "fajr", time: "06:30" }, at(5, 6, 0));
    expect(gateDue(at(5, 6, 29))).toBe(false);
    expect(gateDue(at(5, 6, 30))).toBe(true);
    markDone(at(5, 7));
    expect(doneToday(at(5, 8))).toBe(true);
    expect(gateDue(at(5, 9))).toBe(false);
    expect(gateDue(at(6, 7))).toBe(true); // le lendemain
  });
  it("sauter aujourd'hui ferme la porte ; un seul report de 30 min", () => {
    commit({ anchor: "isha", time: "20:45" }, at(5, 8));
    snooze(at(5, 21, 0));
    expect(gateDue(at(5, 21, 10))).toBe(false);
    expect(gateDue(at(5, 21, 31))).toBe(true);
    expect(canSnooze(at(5, 22))).toBe(false);
    skipToday(at(5, 22));
    expect(gateDue(at(5, 22, 5))).toBe(false);
  });
  it("règle des 2 jours : un oubli ne casse pas, deux oui", () => {
    commit({ anchor: "fajr", time: "06:30" }, at(1, 6, 0));
    markDone(at(1, 7)); markDone(at(2, 7)); markDone(at(3, 7));
    // le 4 manqué, le 5 fait : la série continue
    markDone(at(5, 7));
    expect(streakInfo(at(5, 8)).streak).toBe(4);
    // le 6 et le 7 manqués : cassée
    expect(streakInfo(at(8, 8)).streak).toBe(0);
  });
  it("alerte quand hier a été manqué", () => {
    commit({ anchor: "fajr", time: "06:30" }, at(1, 6, 0));
    markDone(at(1, 7));
    expect(streakInfo(at(3, 7)).atRisk).toBe(true);
    expect(streakInfo(at(2, 7)).atRisk).toBe(false);
  });
  it("gage : jours manqués × montant, moins ce qui est déjà donné", () => {
    commit({ anchor: "fajr", time: "06:30", pledge: 2 }, at(1, 6, 0));
    markDone(at(1, 7));
    expect(missedDays(at(5, 7))).toBe(3); // 2, 3, 4
    expect(pledgeOwed(at(5, 7))).toBe(6);
    payPledge(4);
    expect(pledgeOwed(at(5, 7))).toBe(2);
  });
  it("calendrier .ics : rappel quotidien à l'heure choisie", () => {
    commit({ anchor: "fajr", time: "06:30" }, at(5, 6, 0));
    const ics = buildIcs(getRdv(), at(5, 5, 0));
    expect(ics).toContain("RRULE:FREQ=DAILY");
    expect(ics).toContain("DTSTART:20261205T063000");
    expect(ics).toContain("BEGIN:VALARM");
    expect(buildIcs(getRdv(), at(5, 8, 0))).toContain("DTSTART:20261206T063000"); // déjà passé → demain
  });
  it("lien WhatsApp", () => {
    expect(cleanPhone("+213 555-12 34 56")).toBe("213555123456");
    expect(waLink("00 213 555", "Salam ✅")).toBe("https://wa.me/213555?text=Salam%20%E2%9C%85");
    expect(timeReached(at(5, 6, 30), "06:30")).toBe(true);
  });
});

import { androidAlarmLink } from "../rdv";
describe("alarme Android", () => {
  it("intent SET_ALARM avec heure et minutes", () => {
    const l = androidAlarmLink("05:30", "Dhikr + Coran");
    expect(l).toContain("action=android.intent.action.SET_ALARM");
    expect(l).toContain("alarm.HOUR=5"); expect(l).toContain("alarm.MINUTES=30");
  });
});
