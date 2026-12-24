import { describe, it, expect, beforeEach } from "vitest";
import { GROUPS, PARTS, TOTAL_MIN, DOTS, dotText, SOUND_HOOK, deckFor, partLetters, allSyllables, syllable, FIRST_WORDS, wordSegments, finishSeance, seanceDoneToday, getSeances, ZWJ } from "../seance";
import { ABC } from "../play";

beforeEach(() => {
  const store = {};
  globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
});

describe("méthode séance alphabet", () => {
  it("28 lettres en 17 groupes, chacune une seule fois", () => {
    expect(GROUPS).toHaveLength(17);
    const all = GROUPS.flatMap((g) => g.letters);
    expect(all).toHaveLength(28);
    expect(new Set(all)).toEqual(new Set(ABC.map((l) => l.ar)));
    expect(all.every((ar) => SOUND_HOOK[ar])).toBe(true);
  });
  it("4 parties = 30 minutes (7 + 10 + 7 + 6)", () => {
    expect(PARTS.map((p) => p.min)).toEqual([7, 10, 7, 6]);
    expect(TOTAL_MIN).toBe(30);
    expect(partLetters(1)).toHaveLength(7);
    expect(partLetters(2)).toHaveLength(14);
    expect(partLetters(3)).toEqual([..."كلمنهوي"]);
    expect(partLetters(4)).toHaveLength(28);
  });
  it("paquet : toutes les lettres de la partie, duos dans l'ordre", () => {
    const d = deckFor(2);
    expect(new Set(d).size).toBe(14);
    expect(new Set(d.slice(0, 2))).toEqual(new Set([..."دذ"]));
    expect(new Set(d.slice(12))).toEqual(new Set([..."فق"]));
    expect(new Set(deckFor(4)).size).toBe(28);
  });
  it("points", () => {
    expect(dotText("ب")).toBe("1 point en dessous");
    expect(dotText("ث")).toBe("3 points au-dessus");
    expect(dotText("ح")).toBe("sans point");
    expect(DOTS["ي"]).toEqual({ n: 2, pos: "bas" });
  });
  it("lettre + voyelle = syllabe (a / ou / i)", () => {
    expect(["a", "ou", "i"].map((v) => syllable("ش", v).fr)).toEqual(["cha", "chou", "chi"]);
    expect(syllable("ش", "ou").ar).toBe("شُ");
    expect(allSyllables().length).toBe(17 * 3);
  });
  it("premiers mots : شَهِدَ = cha-hi-da, liaisons conservées", () => {
    const w = FIRST_WORDS[0];
    expect(w.read).toBe("cha-hi-da");
    expect(w.fr).toBe("il a témoigné");
    const segs = wordSegments(w.units);
    expect(segs.join("").replaceAll(ZWJ, "")).toBe("شَهِدَ");
    expect(segs[0].endsWith(ZWJ)).toBe(true); // ش s'attache à ه
    expect(segs[2].endsWith(ZWJ)).toBe(false); // dernière lettre
  });
  it("suivi des séances", () => {
    const now = new Date(2026, 11, 5, 9);
    expect(seanceDoneToday(now)).toBe(false);
    finishSeance(now);
    expect(seanceDoneToday(now)).toBe(true);
    expect(getSeances().count).toBe(1);
    expect(seanceDoneToday(new Date(2026, 11, 6, 9))).toBe(false);
  });
});

import { PICTURE } from "../seance";
describe("images", () => {
  it("une image par lettre", () => {
    for (const l of ABC) expect(PICTURE[l.ar]?.[0] && PICTURE[l.ar][1]).toBeTruthy();
  });
});
