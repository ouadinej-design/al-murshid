// Contenu guidé du rendez-vous : dhikr du matin, 5 mots du jour, passage du Coran à lire.
import { ADHKAR_MALIKITES, EMBEDDED_VERSES } from "../appData";
import { UNITS, nextUnit, RANKED } from "./path";

const KEY = "rdv_read_v1";
const PER_DAY = 5;
export const SURAH_NAMES = {
  1: "Al-Fātiha", 93: "Ad-Ḍuḥā", 94: "Ash-Sharḥ", 95: "At-Tīn", 96: "Al-ʿAlaq", 97: "Al-Qadr", 98: "Al-Bayyina", 99: "Az-Zalzala",
  100: "Al-ʿĀdiyāt", 101: "Al-Qāriʿa", 102: "At-Takāthur", 103: "Al-ʿAṣr", 104: "Al-Humaza", 105: "Al-Fīl", 106: "Quraysh",
  107: "Al-Māʿūn", 108: "Al-Kawthar", 109: "Al-Kāfirūn", 110: "An-Naṣr", 111: "Al-Masad", 112: "Al-Ikhlāṣ", 113: "Al-Falaq", 114: "An-Nās",
};
// Ordre de lecture : on commence par les sourates les plus courtes et les plus récitées.
const WANT = [1, 112, 113, 114, 108, 103, 110, 109, 111, 105, 106, 107, 102, 101, 100, 99, 98, 97, 96, 95, 94, 93, 104];
export const ORDER = WANT.filter((s) => EMBEDDED_VERSES[s]?.length);

function read() { try { return { s: 0, v: 0, ...(JSON.parse(localStorage.getItem(KEY) || "null") || {}) }; } catch { return { s: 0, v: 0 }; } }
function write(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* */ } }

/** Dhikr du matin (à lire et compter). */
export function dhikrMorning() {
  return ADHKAR_MALIKITES.filter((d) => d.category === "MATIN_SOIR" || d.category === "MATIN");
}

/** Les 5 mots de la prochaine leçon du parcours. */
export function todayWords() {
  const unit = nextUnit();
  return unit == null ? null : { unit, words: UNITS[unit] };
}

/** Passage du jour : jusqu'à 5 versets d'une même sourate, à la suite du précédent. */
export function readingPassage(pos = read()) {
  const s = ORDER[((pos.s % ORDER.length) + ORDER.length) % ORDER.length];
  const all = EMBEDDED_VERSES[s];
  const v = Math.min(pos.v, all.length - 1);
  const verses = all.slice(v, v + PER_DAY);
  return { surah: s, name: SURAH_NAMES[s] || `Sourate ${s}`, verses, from: verses[0]?.number, to: verses[verses.length - 1]?.number, total: all.length, end: v + verses.length >= all.length, next: { s: pos.s, v: v + verses.length } };
}
/** À appeler une fois le passage lu : on avance au suivant (sourate suivante si celle-ci est finie). */
export function commitReading(passage) {
  try { localStorage.setItem("rdv_last_read_v1", JSON.stringify({ s: passage.surah, v: passage.verses[0]?.number - 1, n: passage.verses.length })); } catch { /* */ }
  write(passage.end ? { s: read().s + 1, v: 0 } : passage.next);
}
export const verseAudioUrl = (s, v) => `https://everyayah.com/data/Alafasy_128kbps/${String(s).padStart(3, "0")}${String(v).padStart(3, "0")}.mp3`;

/** Mots déjà appris à revoir le soir : d'abord ceux dont la révision est due, puis les plus récents. */
export function reviewWords(n = 5, now = Date.now()) {
  let cards = {};
  try { cards = JSON.parse(localStorage.getItem("anki_cards") || "{}") || {}; } catch { /* */ }
  const byId = new Map(RANKED.map((w) => [String(w.id), w]));
  return Object.entries(cards)
    .filter(([id, c]) => c?.reps > 0 && byId.has(String(id)))
    .map(([id, c]) => ({ w: byId.get(String(id)), due: (c.nextReview || 0) <= now ? 0 : 1, at: c.nextReview || 0 }))
    .sort((a, b) => a.due - b.due || (a.due ? b.at - a.at : a.at - b.at))
    .slice(0, n).map((x) => x.w);
}

/** Passage à relire le soir : celui lu le matin (sinon le prochain). */
export function eveningPassage() {
  try {
    const l = JSON.parse(localStorage.getItem("rdv_last_read_v1") || "null");
    const all = l && EMBEDDED_VERSES[l.s];
    if (all) {
      const verses = all.slice(l.v, l.v + l.n);
      if (verses.length) return { surah: l.s, name: SURAH_NAMES[l.s] || `Sourate ${l.s}`, verses, from: verses[0].number, to: verses[verses.length - 1].number, total: all.length, end: false, next: null };
    }
  } catch { /* */ }
  return readingPassage();
}
