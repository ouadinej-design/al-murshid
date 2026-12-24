// ═══════════════════════════════════════════════════════
// RENDEZ-VOUS QUOTIDIEN — un engagement de 5 minutes, à heure fixe, accroché à un moment de la journée.
// Principes : un moment précis (ancrage), un minimum minuscule, une « porte » qui bloque l'app tant que
// ce n'est pas fait, la règle des 2 jours (jamais deux jours de suite), un proche qui sait, un gage facultatif.
// ═══════════════════════════════════════════════════════
import { localDayKey, shiftDayKey } from "./progress";

const KEY = "rdv_v1";

export const ANCHORS = [
  { id: "dhikr", label: "Avec mes dhikr, avant Fajr", time: "05:30", icon: "📿" },
  { id: "fajr", label: "Après Fajr", time: "06:30", icon: "🌅" },
  { id: "dhuhr", label: "Après Dhuhr", time: "13:30", icon: "☀️" },
  { id: "asr", label: "Après Asr", time: "16:30", icon: "🌤️" },
  { id: "maghrib", label: "Après Maghrib", time: "19:00", icon: "🌇" },
  { id: "isha", label: "Après Isha", time: "20:45", icon: "🌙" },
  { id: "sleep", label: "Avant de dormir", time: "22:00", icon: "😴" },
];

export const PASS_SCORE = 4; // sur 5 questions
export const SESSION_QUESTIONS = 5;

const DEFAULT = { enabled: true, anchor: "dhikr", time: "05:30", minutes: 10, withDhikr: true, friend: { name: "", phone: "" }, pledge: 0, paid: 0, startDay: null, done: {}, skipped: {}, snooze: null };

export function getRdv() {
  try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); return { ...DEFAULT, ...(v || {}), friend: { ...DEFAULT.friend, ...(v?.friend || {}) } }; } catch { return { ...DEFAULT }; }
}
export function saveRdv(patch) {
  const next = { ...getRdv(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* stockage indisponible */ }
  return next;
}

/** Active l'engagement : l'heure et l'ancrage choisis, démarrage aujourd'hui. */
export function commit({ anchor, time, friend, pledge, withDhikr }, now = new Date()) {
  const cur = getRdv();
  return saveRdv({ enabled: true, anchor, time, withDhikr: withDhikr ?? cur.withDhikr, friend: friend || cur.friend, pledge: Math.max(0, Number(pledge) || 0), startDay: cur.startDay || localDayKey(now) });
}
export function disable() { return saveRdv({ enabled: false }); }

export function parseTime(t) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t || "");
  if (!m) return { h: 6, m: 30 };
  return { h: Math.min(23, +m[1]), m: Math.min(59, +m[2]) };
}
export function timeReached(now, time) {
  const { h, m } = parseTime(time);
  return now.getHours() * 60 + now.getMinutes() >= h * 60 + m;
}

export function doneToday(now = new Date()) { return !!getRdv().done[localDayKey(now)]; }
export function skippedToday(now = new Date()) { return !!getRdv().skipped[localDayKey(now)]; }

export function markDone(now = new Date()) {
  const r = getRdv();
  const k = localDayKey(now);
  const skipped = { ...r.skipped }; delete skipped[k];
  return saveRdv({ done: { ...r.done, [k]: true }, skipped, startDay: r.startDay || k });
}
export function skipToday(now = new Date()) {
  const r = getRdv();
  return saveRdv({ skipped: { ...r.skipped, [localDayKey(now)]: true } });
}
/** Un seul report par jour (30 min). */
export function canSnooze(now = new Date()) { const s = getRdv().snooze; return !(s && s.day === localDayKey(now)); }
export function snooze(now = new Date(), minutes = 30) {
  if (!canSnooze(now)) return getRdv();
  return saveRdv({ snooze: { day: localDayKey(now), until: now.getTime() + minutes * 60000 } });
}

/** La porte doit-elle s'afficher maintenant ? */
export function gateDue(now = new Date()) {
  const r = getRdv();
  if (!r.enabled) return false;
  const k = localDayKey(now);
  if (r.done[k] || r.skipped[k]) return false;
  if (!timeReached(now, r.time)) return false;
  if (r.snooze && r.snooze.day === k && r.snooze.until > now.getTime()) return false;
  return true;
}

/** Série avec la règle des 2 jours : un jour manqué ne casse pas la série, deux de suite la cassent. */
export function streakInfo(now = new Date()) {
  const r = getRdv();
  const today = localDayKey(now);
  let key = r.done[today] ? today : shiftDayKey(today, -1); // aujourd'hui encore possible
  let streak = 0, misses = 0;
  for (let i = 0; i < 400; i++) {
    if (r.startDay && key < r.startDay) break;
    if (r.done[key]) { streak += 1; misses = 0; } else { misses += 1; if (misses >= 2) break; }
    key = shiftDayKey(key, -1);
  }
  const yesterdayMissed = !!r.startDay && shiftDayKey(today, -1) >= r.startDay && !r.done[shiftDayKey(today, -1)];
  return { streak, atRisk: yesterdayMissed && !r.done[today], total: Object.keys(r.done).length };
}

/** Jours manqués depuis le début (hors aujourd'hui) et gage dû. */
export function missedDays(now = new Date()) {
  const r = getRdv();
  if (!r.startDay) return 0;
  const today = localDayKey(now);
  let n = 0;
  for (let k = r.startDay; k < today; k = shiftDayKey(k, 1)) if (!r.done[k]) n += 1;
  return n;
}
export function pledgeOwed(now = new Date()) {
  const r = getRdv();
  return Math.max(0, missedDays(now) * (r.pledge || 0) - (r.paid || 0));
}
export function payPledge(amount) { const r = getRdv(); return saveRdv({ paid: (r.paid || 0) + Math.max(0, Number(amount) || 0) }); }

// ───────────── Rappel dans le calendrier du téléphone (fiable même app fermée) ─────────────
const pad = (n) => String(n).padStart(2, "0");
const stamp = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
export function buildIcs(r = getRdv(), now = new Date(), url = "") {
  const { h, m } = parseTime(r.time);
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0);
  if (start.getTime() <= now.getTime()) start.setDate(start.getDate() + 1);
  const end = new Date(start.getTime() + (r.minutes || 5) * 60000);
  const desc = `Ton rendez-vous de ${r.minutes || 5} minutes${r.withDhikr ? " (5 min de dhikr puis 5 min de Coran)" : " avec le Coran"}. Ouvre Al-Murshid et fais ta session.${url ? " " + url : ""}`;
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Al-Murshid//Rendez-vous//FR", "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT", `UID:rdv-quotidien@al-murshid`, `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`, "RRULE:FREQ=DAILY",
    `SUMMARY:${r.withDhikr ? "📿 Dhikr + 📖 Coran (10 min)" : "📖 Mon rendez-vous Coran (5 min)"}`, `DESCRIPTION:${desc}`,
    "BEGIN:VALARM", "TRIGGER:-PT0M", "ACTION:DISPLAY", "DESCRIPTION:Rendez-vous Coran", "END:VALARM",
    "BEGIN:VALARM", "TRIGGER:PT15M", "ACTION:DISPLAY", "DESCRIPTION:Tu as fait ton rendez-vous Coran ?", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
}

// ───────────── Alarme sonore dans l'horloge d'Android (ouvre l'horloge, préremplie) ─────────────
export function androidAlarmLink(time, message = "Dhikr + Coran") {
  const { h, m } = parseTime(time);
  return `intent:#Intent;action=android.intent.action.SET_ALARM;i.android.intent.extra.alarm.HOUR=${h};i.android.intent.extra.alarm.MINUTES=${m};S.android.intent.extra.alarm.MESSAGE=${encodeURIComponent(message)};B.android.intent.extra.alarm.SKIP_UI=false;end`;
}
export const isAndroid = () => typeof navigator !== "undefined" && /android/i.test(navigator.userAgent || "");

// ───────────── Un proche qui sait (WhatsApp) ─────────────
export function cleanPhone(p) { return String(p || "").replace(/[^\d]/g, "").replace(/^00/, ""); }
export function waLink(phone, text) {
  const n = cleanPhone(phone);
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}
export function doneMessage(r, streak) {
  return `Salam${r.friend?.name ? " " + r.friend.name : ""} ✅ J'ai fait mes dhikr et mon rendez-vous Coran du jour (${streak} jour${streak > 1 ? "s" : ""} de suite). Demande-moi demain si je l'ai refait, ça m'aide !`;
}
export function askMessage(r) {
  return `Salam${r.friend?.name ? " " + r.friend.name : ""} 🌙 Je m'engage à 5 minutes de Coran chaque jour (${r.time}). Peux-tu me demander chaque soir si je l'ai fait ? Ça m'aiderait beaucoup.`;
}
