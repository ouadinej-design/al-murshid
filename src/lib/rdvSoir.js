// Rendez-vous du soir : lire et réciter les dhikr de l'après-midi/soir, à heure fixe (20:00 par défaut).
import { localDayKey } from "./progress";
import { timeReached } from "./rdv";
import { ADHKAR_MALIKITES } from "../appData";

const KEY = "rdv_soir_v1";
const DEFAULT = { enabled: true, time: "20:00", done: {}, skipped: {}, snooze: null };

export function getSoir() {
  try { return { ...DEFAULT, ...(JSON.parse(localStorage.getItem(KEY) || "null") || {}) }; } catch { return { ...DEFAULT }; }
}
export function saveSoir(patch) {
  const next = { ...getSoir(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* */ }
  return next;
}
export function soirDoneToday(now = new Date()) { return !!getSoir().done[localDayKey(now)]; }
export function markSoirDone(now = new Date()) { const r = getSoir(); return saveSoir({ done: { ...r.done, [localDayKey(now)]: true } }); }
export function skipSoir(now = new Date()) { const r = getSoir(); return saveSoir({ skipped: { ...r.skipped, [localDayKey(now)]: true } }); }
export function canSnoozeSoir(now = new Date()) { const s = getSoir().snooze; return !(s && s.day === localDayKey(now)); }
export function snoozeSoir(now = new Date(), min = 30) {
  if (!canSnoozeSoir(now)) return getSoir();
  return saveSoir({ snooze: { day: localDayKey(now), until: now.getTime() + min * 60000 } });
}
export function soirGateDue(now = new Date()) {
  const r = getSoir();
  if (!r.enabled) return false;
  const k = localDayKey(now);
  if (r.done[k] || r.skipped[k]) return false;
  if (!timeReached(now, r.time)) return false;
  if (r.snooze && r.snooze.day === k && r.snooze.until > now.getTime()) return false;
  return true;
}

/** Dhikr du soir : ceux du « soir » et « matin et soir » (identifiant « soir:N », comme dans l'écran Adhkar). */
export function dhikrSoir() {
  return ADHKAR_MALIKITES.filter((d) => /^(soir|matin_soir)$/i.test(d.category))
    .map((d) => (/^matin_soir$/i.test(d.category) ? { ...d, id: `soir:${d.id}` } : d));
}
/** Coche le dhikr dans le compteur du jour de l'écran Adhkar. */
export function markRecited(d) {
  try {
    const day = localDayKey();
    const saved = JSON.parse(localStorage.getItem("adhkar_recited_v2") || "null");
    const counts = saved && saved.day === day ? saved.counts || {} : {};
    counts[d.id] = d.repetition;
    localStorage.setItem("adhkar_recited_v2", JSON.stringify({ day, counts }));
  } catch { /* */ }
}
