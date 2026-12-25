import { describe, it, expect, beforeEach } from "vitest";
const mem = {};
globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, clear: () => { for (const k in mem) delete mem[k]; } };
import { refreshPrayers, saveDay, getDay } from "../day";

const tm = { data: { timings: { Fajr: "06:12", Dhuhr: "12:34", Asr: "15:20", Maghrib: "17:41", Isha: "19:03" } } };
const ok = (v) => ({ json: async () => v });

describe("refreshPrayers", () => {
  beforeEach(() => localStorage.clear());

  it("retombe sur les coordonnées quand le nom de ville est refusé", async () => {
    saveDay({ city: "Kaïs", country: "Algérie", prayers: null });
    const calls = [];
    const f = async (u) => {
      calls.push(u);
      if (u.includes("timingsByCity")) return ok({ code: 400, data: "Unable to find" });
      if (u.includes("geocoding")) return ok({ results: [{ latitude: 35.6, longitude: 7, country: "Algérie", country_code: "DZ" }] });
      return ok(tm);
    };
    const r = await refreshPrayers(new Date(), f);
    expect(r.ok).toBe(true);
    expect(getDay().prayers.t.fajr).toBe("06:12");
    expect(calls.some((u) => u.includes("country=Algeria"))).toBe(true);
  });

  it("dit ville introuvable (pas hors-ligne) si aucun service ne la connaît", async () => {
    saveDay({ city: "Zzz", country: "Algérie", prayers: null });
    const f = async (u) => (u.includes("geocoding") ? ok({}) : ok({ data: "x" }));
    expect((await refreshPrayers(new Date(), f)).reason).toBe("notfound");
  });

  it("dit pas de connexion quand le réseau échoue", async () => {
    saveDay({ city: "Alger", country: "Algérie", prayers: null });
    const r = await refreshPrayers(new Date(), async () => { throw new Error("off"); });
    expect(r.reason).toBe("network");
  });
});
