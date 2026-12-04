// ═══════════════════════════════════════════════════════
// MÉTHODE « SÉANCE ALPHABET » — 28 lettres → 17 groupes, en 30 minutes
//  1) regroupement visuel : « qui se ressemble s'assemble »
//  2) une astuce de forme + une astuce de SON (un mot français) par lettre
//  3) on écrit les lettres dans le désordre, on vérifie, on recommence
//  4) lettre + voyelle = syllabe ; 3 formes (début, milieu, fin) ; premier vrai mot
// Les astuces sont originales : modifie-les si d'autres te parlent mieux.
// ═══════════════════════════════════════════════════════
import { localDayKey } from "./progress";

export const ZWJ = "‍";
export const FATHA = "َ", DAMMA = "ُ", KASRA = "ِ";

/** Les 17 groupes : Alif, famille ب ت ث, famille ج ح خ, 7 duos, 7 lettres isolées. */
export const GROUPS = [
  { id: 1, kind: "alif", title: "Alif", letters: [..."ا"] },
  { id: 2, kind: "barque", title: "La barque", letters: [..."بتث"] },
  { id: 3, kind: "coupe", title: "La coupe", letters: [..."جحخ"] },
  ...["دذ", "رز", "سش", "صض", "طظ", "عغ", "فق"].map((p, i) => ({ id: 4 + i, kind: "duo", title: `Duo ${i + 1}`, letters: [...p] })),
  ...[..."كلمنهوي"].map((c, i) => ({ id: 11 + i, kind: "isolee", title: "Isolée", letters: [c] })),
];

export const PARTS = [
  { n: 1, min: 7, title: "Alif, la barque et la coupe", desc: "7 lettres : ا · ب ت ث · ج ح خ", groups: [1, 2, 3], ordered: false },
  { n: 2, min: 10, title: "Les 7 duos", desc: "14 lettres, duo par duo, en partant du haut", groups: [4, 5, 6, 7, 8, 9, 10], ordered: true },
  { n: 3, min: 7, title: "Les 7 lettres isolées", desc: "ك ل م ن ه و ي : à apprendre par cœur", groups: [11, 12, 13, 14, 15, 16, 17], ordered: false },
  { n: 4, min: 6, title: "Tout au hasard", desc: "Les 28 lettres, mélangées", groups: GROUPS.map((g) => g.id), ordered: false },
];
export const TOTAL_MIN = PARTS.reduce((a, p) => a + p.min, 0); // 30

/** Points de chaque lettre : { n, pos: "haut" | "bas" } — le point change la lettre, jamais la forme. */
export const DOTS = {
  "ب": { n: 1, pos: "bas" }, "ت": { n: 2, pos: "haut" }, "ث": { n: 3, pos: "haut" },
  "ج": { n: 1, pos: "bas" }, "ح": { n: 0 }, "خ": { n: 1, pos: "haut" },
  "د": { n: 0 }, "ذ": { n: 1, pos: "haut" }, "ر": { n: 0 }, "ز": { n: 1, pos: "haut" },
  "س": { n: 0 }, "ش": { n: 3, pos: "haut" }, "ص": { n: 0 }, "ض": { n: 1, pos: "haut" },
  "ط": { n: 0 }, "ظ": { n: 1, pos: "haut" }, "ع": { n: 0 }, "غ": { n: 1, pos: "haut" },
  "ف": { n: 1, pos: "haut" }, "ق": { n: 2, pos: "haut" }, "ن": { n: 1, pos: "haut" }, "ي": { n: 2, pos: "bas" },
};
export function dotText(ar) {
  const d = DOTS[ar];
  if (!d) return "pas de point";
  if (!d.n) return "sans point";
  return `${d.n} point${d.n > 1 ? "s" : ""} ${d.pos === "haut" ? "au-dessus" : "en dessous"}`;
}

/** Astuce de SON : un mot français qui ressemble au son de la lettre. */
export const SOUND_HOOK = {
  "ا": "a comme « arbre »", "ب": "b comme « ballon »", "ت": "t comme « tortue »", "ث": "th anglais de « think » : langue entre les dents",
  "ج": "dj comme « djembé »", "ح": "h soufflé fort, comme essoufflé après le sport", "خ": "kh : racler la gorge, « khhh »",
  "د": "d comme « dauphin »", "ذ": "dh : le « th » mou de l'anglais « the »", "ر": "r roulé, comme un petit lion",
  "ز": "z comme « zèbre »", "س": "s comme « serpent »", "ش": "ch comme « chat »",
  "ص": "s « lourd » : bouche pleine, langue en arrière", "ض": "d « lourd » : même chose, avec d",
  "ط": "t « lourd » : bouche pleine", "ظ": "dh « lourd » : bouche pleine",
  "ع": "gorge serrée, comme un petit étranglement", "غ": "gh : un gargarisme léger",
  "ف": "f comme « feu »", "ق": "q : un k tout au fond de la gorge", "ك": "k comme « kangourou »",
  "ل": "l comme « lune »", "م": "m comme « maman »", "ن": "n comme « nez »",
  "ه": "h léger, comme souffler de la buée sur une vitre", "و": "ou comme « loup » (ou w)", "ي": "i comme « île » (ou y)",
};

/** Image d'aide-mémoire par lettre (emoji + mot) : l'enfant associe la lettre à une image. */
export const PICTURE = {
  "ا": ["🌳", "arbre"], "ب": ["🎈", "ballon"], "ت": ["🐢", "tortue"], "ث": ["😛", "langue dehors"],
  "ج": ["🏋️", "gym"], "ح": ["💨", "souffle"], "خ": ["😤", "gorge qui racle"],
  "د": ["🐬", "dauphin"], "ذ": ["🐝", "bourdon"], "ر": ["🦁", "lion"], "ز": ["🦓", "zèbre"],
  "س": ["🐍", "serpent"], "ش": ["🐱", "chat"], "ص": ["😢", "sad (triste)"], "ض": ["👨", "dad (papa)"],
  "ط": ["🍅", "tomate"], "ظ": ["🕶️", "ombre"], "ع": ["👁️", "eye (œil)"], "غ": ["☁️", "nuage"],
  "ف": ["🔥", "feu"], "ق": ["☕", "café"], "ك": ["🦘", "kangourou"], "ل": ["🌙", "lune"],
  "م": ["👩", "maman"], "ن": ["👃", "nez"], "ه": ["🪟", "buée"], "و": ["😮", "wow"], "ي": ["🏝️", "île"],
};

/** Quand le NOM de la lettre sonne comme un mot connu : on s'en sert comme astuce. */
export const NAME_ECHO = {
  "ج": "Jīm sonne comme « gym » : la salle de sport, l'haltère 🏋️",
  "ص": "Ṣād sonne comme « sad » (triste en anglais) 😢",
  "ض": "Ḍād sonne comme « dad » (papa en anglais) 👨",
  "ع": "ʿAyn sonne comme « eye » (œil en anglais) 👁️",
  "ق": "Qāf sonne comme « café » ☕",
  "و": "Wāw sonne comme « wow ! » 😮",
  "ث": "Thā sonne comme « thé » 🍵 (mais avec la langue entre les dents)",
  "د": "Dāl sonne comme « dal » (plat de lentilles) 🍲",
};

export function groupOf(ar) { return GROUPS.find((g) => g.letters.includes(ar)) || null; }
export function partLetters(n) {
  const p = PARTS.find((x) => x.n === n);
  return p.groups.flatMap((id) => GROUPS.find((g) => g.id === id).letters);
}

function shuffle(a, rand = Math.random) {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
/** Paquet de cartes d'une partie : les duos restent dans l'ordre du haut vers le bas, lettres mélangées dans le duo. */
export function deckFor(n, rand = Math.random) {
  const p = PARTS.find((x) => x.n === n);
  if (p.ordered) return p.groups.flatMap((id) => shuffle(GROUPS.find((g) => g.id === id).letters, rand));
  return shuffle(partLetters(n), rand);
}

// ───────────── Lettre + voyelle = syllabe ─────────────
/** Consonnes à son simple en français (pour la lecture des syllabes). */
export const CONS_FR = {
  "ب": "b", "ت": "t", "ث": "th", "ج": "dj", "خ": "kh", "د": "d", "ذ": "dh", "ر": "r", "ز": "z",
  "س": "s", "ش": "ch", "ف": "f", "ك": "k", "ل": "l", "م": "m", "ن": "n", "ه": "h",
};
export const VOWELS = [
  { key: "a", mark: FATHA, fr: "a", name: "fatḥa", where: "petit trait AU-DESSUS" },
  { key: "ou", mark: DAMMA, fr: "ou", name: "ḍamma", where: "petit « و » AU-DESSUS" },
  { key: "i", mark: KASRA, fr: "i", name: "kasra", where: "petit trait EN DESSOUS" },
];
export function syllable(ar, v) {
  const vw = VOWELS.find((x) => x.key === v);
  return { id: ar + v, ar: ar + vw.mark, fr: CONS_FR[ar] + vw.fr, letter: ar, vowel: vw };
}
export function allSyllables(letters = Object.keys(CONS_FR)) {
  return letters.filter((l) => CONS_FR[l]).flatMap((l) => VOWELS.map((v) => syllable(l, v.key)));
}

// ───────────── Premiers mots du Coran ─────────────
// Verbes à la 3ᵉ personne du masculin singulier (« il a … »), lettre + voyelle par lettre.
const W = (units, fr, note) => ({
  units: units.map(([l, v]) => ({ l, v: { a: FATHA, i: KASRA, u: DAMMA }[v] })),
  read: units.map(([l, v]) => (CONS_FR[l] || { "ع": "ʿ", "ق": "q", "ح": "ḥ" }[l]) + { a: "a", i: "i", u: "ou" }[v]).join("-"),
  fr, note,
});
export const FIRST_WORDS = [
  W([["ش", "a"], ["ه", "i"], ["د", "a"]], "il a témoigné", "Tu le retrouves dans la chahada : « أَشْهَدُ » = « je témoigne », la 1re personne du même verbe."),
  W([["ك", "a"], ["ت", "a"], ["ب", "a"]], "il a écrit", "De la même famille : « كِتَاب » (livre) et « كَاتِب » (écrivain)."),
  W([["خ", "a"], ["ل", "a"], ["ق", "a"]], "il a créé", "Un verbe très fréquent dans le Coran, pour parler de la création."),
  W([["د", "a"], ["خ", "a"], ["ل", "a"]], "il est entré", "On le retrouve dans « جَنَّة » : on « entre » au Paradis."),
  W([["س", "a"], ["م", "i"], ["ع", "a"]], "il a entendu", "Tu connais « سَمِيع » (celui qui entend tout), un nom d'Allah."),
  W([["ع", "a"], ["ل", "i"], ["م", "a"]], "il a su", "De la même racine : « عِلْم » (la science) et « عَلِيم » (Celui qui sait tout)."),
];
/** Segments colorables d'un mot en gardant les liaisons (ZWJ) ; une lettre + sa voyelle par segment. */
export function wordSegments(units) {
  const NON_JOINING = new Set([..."ادذرزو"]);
  return units.map((u, i) => {
    const prev = i > 0 && !NON_JOINING.has(units[i - 1].l);
    const next = i < units.length - 1 && !NON_JOINING.has(u.l);
    return (prev ? ZWJ : "") + u.l + u.v + (next ? ZWJ : "");
  });
}

// ───────────── Suivi des séances ─────────────
const KEY = "seance_v1";
function read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
function write(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* stockage indisponible */ } return s; }
export function getSeances() { const s = read(); return { count: s.count || 0, last: s.last || null, days: s.days || {}, words: s.words || 0 }; }
export function finishSeance(now = new Date()) {
  const s = getSeances();
  const day = localDayKey(now);
  return write({ ...s, count: s.count + 1, last: day, days: { ...s.days, [day]: (s.days[day] || 0) + 1 } });
}
export function unlockWord(i) { const s = getSeances(); return write({ ...s, words: Math.max(s.words, i + 1) }); }
export function seanceDoneToday(now = new Date()) { return !!getSeances().days[localDayKey(now)]; }
