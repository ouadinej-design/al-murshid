// ═══════════════════════════════════════════════════════
// PROGRAMME ARABE — DE ZÉRO À L'AUTONOMIE
// 5 phases ; la phase 1 (alphabet) est détaillée jour par jour sur la 1re semaine :
// regroupement visuel des lettres, associations mentales, écriture, reconnaissance dans le désordre.
// ═══════════════════════════════════════════════════════
import { localDayKey } from "./progress";

const KEY = "cursus_v1";

export const START_LABEL = "décembre 2026";

export const PHASES = [
  { n: 1, icon: "🔤", title: "Alphabet", goal: "Reconnaître et mémoriser les 28 lettres.", when: "Semaine 1", tool: "cursus",
    tip: "Jour par jour, avec le programme ci-dessous." },
  { n: 2, icon: "📖", title: "Lecture", goal: "Voyelles, lettres attachées, syllabes et mots.", when: "Semaines 2 à 4", tool: "lessons",
    tip: "Outils : Voyelles, Les 4 formes, Apprendre à lire, Jouer & apprendre (syllabes)." },
  { n: 3, icon: "📜", title: "Lecture courante", goal: "Lire des textes vocalisés avec fluidité.", when: "Mois 2 à 3", tool: "jouer",
    tip: "Outils : Jouer & apprendre (mots), parcours de leçons, Comprendre les sourates." },
  { n: 4, icon: "🕌", title: "Lecture du Coran", goal: "Améliorer la prononciation, les règles de lecture et la récitation.", when: "Mois 4 à 6", tool: "prof",
    tip: "Outils : Tajwid, Réciter & être corrigé, Reconnaître un verset." },
  { n: 5, icon: "💡", title: "Compréhension", goal: "Vocabulaire, grammaire et compréhension des textes.", when: "En continu", tool: "mots",
    tip: "Outils : les 500 mots, Comprendre les sourates (mot à mot)." },
];

/** Les 5 exercices quotidiens (5 min chacun = 25 min). */
export const STEPS = [
  { key: "observer", icon: "👀", title: "Observer les lettres", min: 5, desc: "Regarde chaque lettre, sa forme, sa couleur et son astuce." },
  { key: "repeter",  icon: "🗣️", title: "Répéter noms et sons", min: 5, desc: "Écoute et répète chaque lettre 3 fois à voix haute." },
  { key: "ecrire",   icon: "✍️", title: "Les écrire", min: 5, desc: "Trace chaque lettre au doigt, plusieurs fois." },
  { key: "desordre", icon: "🔀", title: "Les reconnaître dans le désordre", min: 5, desc: "Le jeu Survie mélange les lettres : reconnais-les vite." },
  { key: "revision", icon: "🧠", title: "Révision sans regarder", min: 5, desc: "Mini-quiz sans aide : on te donne le nom, tu retrouves la lettre." },
];

/** Astuces mémo par lettre (association mentale ; à toi de les adapter). */
export const MNEMO = {
  "ا": "Un bâton droit : Alif, comme le chiffre 1.",
  "ب": "Une barque avec 1 point dessous : Bāʾ (b).",
  "ت": "La même barque, 2 points dessus : Tāʾ (t).",
  "ث": "La même barque, 3 points dessus : Thāʾ (th).",
  "ن": "La barque, 1 point dessus : Nūn (n).",
  "ي": "La barque, 2 points dessous : Yāʾ (y).",
  "ج": "Une coupe avec 1 point dedans : Jīm.",
  "ح": "La même coupe, sans point : Ḥāʾ (un « h » soufflé).",
  "خ": "La même coupe, 1 point dessus : Khāʾ (kh).",
  "د": "Un petit angle, sans point : Dāl (d).",
  "ذ": "Le même angle avec 1 point : Dhāl (dh).",
  "ر": "Une courbe qui descend, sans point : Rāʾ (r).",
  "ز": "La même courbe avec 1 point : Zayn (z).",
  "س": "3 petites dents, sans point : Sīn (s).",
  "ش": "Les 3 dents + 3 points : Shīn (sh).",
  "ص": "Une grande boucle couchée, sans point : Ṣād.",
  "ض": "La même boucle avec 1 point : Ḍād.",
  "ط": "Une boucle + un bâton, sans point : Ṭāʾ.",
  "ظ": "La même chose avec 1 point : Ẓāʾ.",
  "ع": "Un œil ouvert, sans point : ʿAyn.",
  "غ": "Le même œil avec 1 point : Ghayn (gh).",
  "ف": "Une tête ronde, 1 point dessus : Fāʾ (f).",
  "ق": "Une tête ronde, 2 points dessus : Qāf (q).",
  "ك": "Un trait avec un petit crochet : Kāf (k).",
  "ل": "Une grande tige verticale : Lām (l).",
  "م": "Une petite tête ronde avec une queue : Mīm (m).",
  "ه": "Elle change beaucoup de forme : Hāʾ (h). À revoir souvent.",
  "و": "Une tête ronde avec une queue courbée : Wāw (w / ou).",
};

export const WEEK1 = [
  { day: 1, letters: "ابتث", title: "Découvrir les premières lettres",
    tip: "ب ت ث ont pratiquement la même forme : ب = 1 point en dessous · ت = 2 points au-dessus · ث = 3 points au-dessus. C'est le regroupement visuel : on apprend une forme, puis on regarde les points." },
  { day: 2, letters: "نيجحخ", title: "La barque et la coupe",
    tip: "ن et ي ont la même barque que ب ت ث (1 point dessus / 2 points dessous). Puis la coupe ج ح خ : 1 point dedans (ج), aucun (ح), 1 point dessus (خ)." },
  { day: 3, letters: "دذرز", title: "Angles et courbes",
    tip: "د / ذ : même angle, ذ a un point. ر / ز : même courbe, ز a un point. Elles sont « égoïstes » : elles ne s'attachent jamais à la lettre suivante." },
  { day: 4, letters: "سشصض", title: "Dents et boucles",
    tip: "س / ش : 3 petites dents, ش a 3 points. ص / ض : grande boucle, ض a 1 point." },
  { day: 5, letters: "طظعغ", title: "Boucle-bâton et œil",
    tip: "ط / ظ : boucle + bâton, ظ a 1 point. ع / غ : l'œil, غ a 1 point. À chaque fois : même forme, le point change la lettre." },
  { day: 6, letters: "فقكل", title: "Têtes rondes et grandes tiges",
    tip: "ف (1 point) et ق (2 points) : tête ronde. ك et ل : traits verticaux. Ne les confonds pas avec ا : le ل est plus grand et se courbe en bas." },
  { day: 7, letters: "مهو", title: "Dernières lettres et bilan",
    tip: "م, ه et و : formes bien à part. Aujourd'hui, en plus : bilan des 28 lettres en désordre." },
].map((d) => ({ ...d, letters: [...d.letters] }));

export function dayInfo(n) { return WEEK1.find((d) => d.day === n) || null; }
/** Lettres de la journée n. */
export function dayLetters(n) { return dayInfo(n)?.letters || []; }
/** Toutes les lettres vues jusqu'au jour n inclus (revoir les précédentes). */
export function cumulativeLetters(n) { return WEEK1.filter((d) => d.day <= n).flatMap((d) => d.letters); }

function read() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}
function write(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* stockage indisponible */ }
  return s;
}

export function getCursus() {
  const s = read();
  return { start: s.start || null, days: s.days || {} };
}
export function startCursus(now = new Date()) {
  const s = getCursus();
  if (s.start) return s;
  return write({ ...s, start: localDayKey(now) });
}
export function stepsDone(n, s = getCursus()) {
  return s.days[n]?.steps || {};
}
export function setStep(n, key, value = true, now = new Date()) {
  const s = startCursus(now);
  const d = s.days[n] || { steps: {} };
  const steps = { ...d.steps, [key]: value };
  const complete = STEPS.every((st) => steps[st.key]);
  const next = { ...s, days: { ...s.days, [n]: { steps, completedOn: complete ? (d.completedOn || localDayKey(now)) : null } } };
  return write(next);
}
export function dayComplete(n, s = getCursus()) {
  return STEPS.every((st) => stepsDone(n, s)[st.key]);
}
/** Prochain jour à faire (premier incomplet), 8 si la semaine 1 est finie. */
export function currentDay(s = getCursus()) {
  for (const d of WEEK1) if (!dayComplete(d.day, s)) return d.day;
  return 8;
}
/** Un jour du programme a-t-il été terminé aujourd'hui ? (pour le programme du jour) */
export function doneToday(now = new Date(), s = getCursus()) {
  const k = localDayKey(now);
  return Object.values(s.days).some((d) => d.completedOn === k);
}
export function progress(s = getCursus()) {
  const days = WEEK1.filter((d) => dayComplete(d.day, s)).length;
  const letters = WEEK1.filter((d) => dayComplete(d.day, s)).flatMap((d) => d.letters).length;
  return { days, letters, total: 28 };
}
export function resetCursus() { write({}); }
