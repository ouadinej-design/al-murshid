// MA JOURNÉE EN 4 TEMPS : matin, midi, après-midi, soir. Chaque temps a une heure (fixe ou liée à une prière).
// Les heures de prière sont calculées pour la ville de l'utilisateur (API Aladhan), mises en cache pour la hors-ligne.
import { localDayKey } from "./progress";

const KEY = "day_v1";
export const PRAYERS = [
  { id: "fajr", label: "Fajr", api: "Fajr" }, { id: "dhuhr", label: "Dhuhr", api: "Dhuhr" }, { id: "asr", label: "Asr", api: "Asr" },
  { id: "maghrib", label: "Maghrib", api: "Maghrib" }, { id: "isha", label: "Isha", api: "Isha" },
];
export const BLOCKS = [
  { id: "matin", label: "Matin" }, { id: "midi", label: "Midi" }, { id: "apm", label: "Après-midi" }, { id: "soir", label: "Soir" },
];
export const OFFSETS = [{ v: -15, l: "15 min avant" }, { v: 0, l: "juste après" }, { v: 15, l: "15 min après" }, { v: 30, l: "30 min après" }, { v: 60, l: "1 h après" }];

export const DEFAULT = {
  city: "", country: "", prayers: null, // { day, t: { fajr:"05:41", … } }
  blocks: {
    matin: { mode: "fixed", time: "05:00", prayer: "fajr", offset: 0 },
    midi: { mode: "prayer", time: "13:30", prayer: "dhuhr", offset: 15 },
    apm: { mode: "prayer", time: "16:30", prayer: "asr", offset: 15 },
    soir: { mode: "fixed", time: "20:00", prayer: "isha", offset: -15 },
  },
  remind: false, dismissed: {},
};

export function getDay() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null") || {};
    const blocks = {}; for (const b of BLOCKS) blocks[b.id] = { ...DEFAULT.blocks[b.id], ...(v.blocks?.[b.id] || {}) };
    return { ...DEFAULT, ...v, blocks };
  } catch { return { ...DEFAULT }; }
}
export function saveDay(patch) {
  const next = { ...getDay(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* */ }
  return next;
}
export function setBlock(id, patch) { const d = getDay(); return saveDay({ blocks: { ...d.blocks, [id]: { ...d.blocks[id], ...patch } } }); }

export function toMin(t) { const m = /^(\d{1,2}):(\d{2})/.exec(t || ""); return m ? Math.min(23, +m[1]) * 60 + Math.min(59, +m[2]) : null; }
export function fmt(min) { const m = ((min % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; }

/** Minute de début d'un temps (heure fixe, ou prière + décalage ; repli sur l'heure fixe si la prière est inconnue). */
export function blockStart(b, prayers) {
  if (b.mode === "prayer") {
    const p = toMin(prayers?.[b.prayer]);
    if (p != null) return p + (Number(b.offset) || 0);
  }
  return toMin(b.time) ?? 0;
}
export function starts(d = getDay()) {
  const t = d.prayers?.t || null;
  const out = {}; for (const b of BLOCKS) out[b.id] = blockStart(d.blocks[b.id], t);
  return out;
}
/** Temps en cours : le dernier dont l'heure est passée (avant le premier : le matin, « à venir »). */
export function currentBlock(now = new Date(), d = getDay()) {
  const s = starts(d); const m = now.getHours() * 60 + now.getMinutes();
  let cur = null; for (const b of BLOCKS) if (m >= s[b.id]) cur = b.id;
  return { id: cur || "matin", started: !!cur, starts: s };
}

const METHODS = { algerie: 19, algeria: 19, algérie: 19, france: 12, maroc: 21, morocco: 21, tunisie: 20, tunisia: 20 };
export function methodFor(country) { return METHODS[String(country || "").trim().toLowerCase()] || 3; }

/** Récupère les heures de prière du jour pour la ville (réseau) ; garde le cache en cas d'échec. */
export async function refreshPrayers(now = new Date(), fetcher = (u) => fetch(u)) {
  const d = getDay();
  if (!d.city.trim()) return { ok: false, reason: "city" };
  const day = localDayKey(now);
  if (d.prayers?.day === day && d.prayers.city === d.city && d.prayers.country === d.country) return { ok: true, cached: true };
  try {
    const dd = `${String(now.getDate()).padStart(2, "0")}-${String(now.getMonth() + 1).padStart(2, "0")}-${now.getFullYear()}`;
    const url = `https://api.aladhan.com/v1/timingsByCity/${dd}?city=${encodeURIComponent(d.city.trim())}&country=${encodeURIComponent(d.country.trim() || d.city.trim())}&method=${methodFor(d.country)}`;
    const r = await fetcher(url);
    const j = await r.json();
    const tm = j?.data?.timings; if (!tm) throw new Error("réponse vide");
    const t = {}; for (const p of PRAYERS) t[p.id] = String(tm[p.api]).slice(0, 5);
    saveDay({ prayers: { day, city: d.city, country: d.country, t } });
    return { ok: true };
  } catch { return { ok: false, reason: "network" }; }
}

/** Rappel doux : le temps est ouvert, pas terminé, pas écarté aujourd'hui. */
export function dismissBlock(id, now = new Date()) { const d = getDay(); return saveDay({ dismissed: { ...d.dismissed, [`${localDayKey(now)}:${id}`]: true } }); }
export function isDismissed(id, now = new Date()) { return !!getDay().dismissed[`${localDayKey(now)}:${id}`]; }

/** Quel temps accueille un élément du programme. */
export function blockOf(item) {
  switch (item.type) {
    case "cursus": case "lesson": return "matin";
    case "adhkarTab": return item.ref === "soir" ? "soir" : item.ref === "matin" ? "matin" : "apm";
    case "dhikr": return String(item.ref).startsWith("soir") ? "soir" : "matin";
    case "reading": return "midi";
    case "revision": return "soir";
    default: return "apm";
  }
}
