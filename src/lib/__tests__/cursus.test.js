import { describe, it, expect, beforeEach } from "vitest";
import { WEEK1, STEPS, dayLetters, cumulativeLetters, getCursus, setStep, dayComplete, currentDay, doneToday, progress, MNEMO, PHASES } from "../cursus";
import { unlockedLetters, currentStage, ABC } from "../play";

beforeEach(() => {
  const store = {};
  globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
});

describe("programme arabe", () => {
  it("la semaine 1 couvre exactement les 28 lettres, une fois chacune", () => {
    const all = WEEK1.flatMap((d) => d.letters);
    expect(all).toHaveLength(28);
    expect(new Set(all).size).toBe(28);
    expect(new Set(all)).toEqual(new Set(ABC.map((l) => l.ar)));
    expect(all.every((ar) => MNEMO[ar])).toBe(true);
    expect(dayLetters(1)).toEqual(["ا", "ب", "ت", "ث"]);
    expect(cumulativeLetters(2)).toHaveLength(9);
    expect(PHASES).toHaveLength(5);
    expect(STEPS.reduce((a, s) => a + s.min, 0)).toBe(25);
  });
  it("un jour est terminé quand les 5 exercices sont faits ; le suivant devient « aujourd'hui »", () => {
    const now = new Date(2026, 11, 4, 8);
    expect(currentDay()).toBe(1);
    STEPS.slice(0, 4).forEach((s) => setStep(1, s.key, true, now));
    expect(dayComplete(1)).toBe(false);
    expect(doneToday(now)).toBe(false);
    setStep(1, STEPS[4].key, true, now);
    expect(dayComplete(1)).toBe(true);
    expect(doneToday(now)).toBe(true);
    expect(doneToday(new Date(2026, 11, 5, 8))).toBe(false);
    expect(currentDay()).toBe(2);
    expect(progress().letters).toBe(4);
    expect(getCursus().start).toBe("2026-12-04");
  });
  it("les jeux se limitent aux lettres choisies (focus)", () => {
    const p = { profile: { level: "bien" }, focusLetters: ["ا", "ب", "ت", "ث"] };
    expect(unlockedLetters(p).map((l) => l.ar)).toEqual(["ا", "ب", "ت", "ث"]);
    expect(currentStage(p)).toBe("lettres");
  });
});
