import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Volume2 } from "lucide-react";
import { FullScreen, AR, speak, vibrate } from "./play/shared";
import { ABC, recordLetter, getPlay, savePlay, saveBest } from "../lib/play";
import { colorOf, useColorMode } from "../lib/letterColors";
import { logActivity } from "../lib/progress";
import Pic from "./Pic";
import { PICTURE, NAME_ECHO, DOTS, dotText, SOUND_HOOK, GROUPS, VOWELS, CONS_FR, syllable, allSyllables, FIRST_WORDS, wordSegments, unlockWord, getSeances } from "../lib/seance";

const byAr = (ar) => ABC.find((l) => l.ar === ar);
const shuffle = (a) => [...a].sort(() => Math.random() - 0.5);
const pick = (a, n) => shuffle(a).slice(0, n);

/** Petit moteur de quiz : 10 questions, 4 choix, feedback, score, rejouer. */
export function QuizRound({ title, make, onClose, bestKey, passScore, onPass }) {
  const [game, setGame] = useState(0);
  const questions = useMemo(() => make(), [game]); // eslint-disable-line react-hooks/exhaustive-deps
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  const q = questions[step];
  const finished = step >= questions.length;
  const passed = !passScore || score >= passScore;
  useEffect(() => { if (finished && passScore && score >= passScore) onPass?.(score); }, [finished]); // eslint-disable-line react-hooks/exhaustive-deps

  if (finished) {
    return (
      <FullScreen title={title} onClose={onClose}>
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <p className="text-6xl">{score >= 8 ? "🏆" : score >= 5 ? "💪" : "🌱"}</p>
          <h3 className="mt-2 font-display text-2xl font-extrabold">{score}/{questions.length}</h3>
          <p className="text-sm text-slate-500">{passScore ? (passed ? "Rendez-vous validé ✅" : `Il faut ${passScore}/${questions.length} pour valider. Encore un essai !`) : score >= 8 ? "Excellent !" : "Rejoue : chaque partie fixe un peu plus."}</p>
          <button onClick={() => { setGame((g) => g + 1); setStep(0); setScore(0); setPicked(null); }} className="mt-6 w-full max-w-xs rounded-2xl bg-bleu py-3.5 font-display font-bold text-white">Rejouer</button>
          {passed && <button onClick={onClose} className="mt-2 w-full max-w-xs rounded-2xl border border-slate-200 bg-white py-3 font-bold text-slate-600">{passScore ? "Continuer" : "Terminer"}</button>}
        </div>
      </FullScreen>
    );
  }
  const answer = (o) => {
    if (picked) return;
    const ok = o.id === q.answer;
    setPicked(o.id); vibrate(ok ? 15 : [40, 60, 40]);
    q.onAnswer?.(ok); if (q.speak) speak(q.speak, 0.5);
    if (ok) setScore((s) => s + 1);
  };
  const next = () => {
    setPicked(null);
    if (step + 1 >= questions.length) {
      logActivity("games");
      if (bestKey) saveBest(bestKey, score + 0);
    }
    setStep(step + 1);
  };
  const good = picked === q.answer;
  return (
    <FullScreen title={title} onClose={onClose} right={<span className="text-xs font-bold text-slate-500">{step + 1}/{questions.length}</span>}>
      <div className="flex flex-1 flex-col px-5 pb-6">
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-vert transition-all" style={{ width: `${(step / questions.length) * 100}%` }} /></div>
        <p className="mt-4 text-sm font-semibold text-slate-600">{q.prompt}</p>
        <div className="relative mt-3 flex min-h-[130px] items-center justify-center rounded-3xl border border-slate-200 bg-white p-4 text-center shadow-sm">
          {q.display}
          {q.speak && <button onClick={() => speak(q.speak, 0.5)} aria-label="Écouter" className="absolute right-3 top-3 rounded-full bg-bleu/10 p-2 text-bleu"><Volume2 className="h-4 w-4" /></button>}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {q.options.map((o) => {
            const right = o.id === q.answer, isPicked = picked === o.id;
            const cls = !picked ? "border-slate-200 bg-white" : right ? "border-vert bg-vert/10 text-vert" : isPicked ? "border-rouge bg-rouge/10 text-rouge" : "border-slate-200 bg-white opacity-50";
            return (
              <button key={o.id} onClick={() => answer(o)} className={`min-h-[72px] rounded-2xl border-2 p-2 font-bold ${cls}`}>
                {o.ar ? <span dir="rtl" className="text-4xl leading-[1.5]" style={{ ...AR, color: picked ? undefined : o.color }}>{o.ar}</span> : <span className="text-base">{o.label}</span>}
              </button>
            );
          })}
        </div>
        {picked && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`mt-auto rounded-2xl p-3 ${good ? "bg-vert/10" : "bg-rouge/10"}`}>
            <p className={`font-display font-extrabold ${good ? "text-vert" : "text-rouge"}`}>{good ? "✓ Bravo !" : "Pas tout à fait…"}</p>
            <p className="text-xs text-slate-600">{q.explain}</p>
            <button onClick={next} className={`mt-2 w-full rounded-xl py-3 font-bold text-white ${good ? "bg-vert" : "bg-rouge"}`}>Continuer</button>
          </motion.div>
        )}
      </div>
    </FullScreen>
  );
}

const colorFor = (ar) => colorOf(ar, "lettre");

// ───────────── Jeu 1 : Jumeaux & points ─────────────
function makeTwins() {
  const fams = GROUPS.filter((g) => g.letters.length > 1);
  const out = [];
  for (let i = 0; i < 10; i++) {
    const g = fams[Math.floor(Math.random() * fams.length)];
    const target = g.letters[Math.floor(Math.random() * g.letters.length)];
    const others = ABC.map((l) => l.ar).filter((x) => x !== target && !g.letters.includes(x));
    const opts = shuffle([...g.letters, ...pick(others, Math.max(1, 4 - g.letters.length))]).slice(0, 4);
    if (!opts.includes(target)) opts[0] = target;
    const sib = g.letters.find((x) => x !== target);
    out.push({
      prompt: `Parmi ces lettres, laquelle est « ${dotText(target)} » ?`,
      display: (
        <div>
          <p className="text-xs text-slate-500">La famille : <span dir="rtl" className="text-lg" style={AR}>{g.letters.join(" ")}</span></p>
          <p className="mt-1 font-display text-2xl font-extrabold">{dotText(target)}</p>
        </div>
      ),
      options: shuffle([...new Set(opts)]).map((ar) => ({ id: ar, ar, color: colorFor(ar) })),
      answer: target, speak: target,
      explain: `${byAr(target).name} : ${dotText(target)}.${sib ? ` Sa jumelle ${byAr(sib).name} : ${dotText(sib)}.` : ""}`,
      onAnswer: (ok) => recordLetter(target, ok),
    });
  }
  return out;
}
export const TwinsGame = ({ onClose }) => <QuizRound title="👯 Jumeaux & points" make={makeTwins} onClose={onClose} bestKey="twins" />;

// ───────────── Jeu 2 : Son → lettre ─────────────
export function makeSounds(letters = ABC, n = 10) {
  return pick(letters, n).map((l) => {
    const opts = shuffle([l, ...pick(ABC.filter((x) => x.ar !== l.ar), 3)]);
    return {
      prompt: "Quelle lettre fait ce son ?",
      display: <div><div className="flex justify-center"><Pic ar={l.ar} size={80}/></div><p className="mt-1 font-display text-2xl font-extrabold">« {l.sound} »</p><p className="text-xs text-slate-500">{SOUND_HOOK[l.ar]}</p></div>,
      options: opts.map((o) => ({ id: o.ar, ar: o.ar, color: colorFor(o.ar) })),
      answer: l.ar, speak: l.ar,
      explain: `${l.name} : ${SOUND_HOOK[l.ar]}.${NAME_ECHO[l.ar] ? " " + NAME_ECHO[l.ar] + "." : ""}`,
      onAnswer: (ok) => recordLetter(l.ar, ok),
    };
  });
}
export const SoundGame = ({ onClose }) => <QuizRound title="🔊 Son → lettre" make={makeSounds} onClose={onClose} bestKey="sounds" />;

// ───────────── Jeu 3 : Lettre + voyelle = syllabe ─────────────
export function makeSyllables(n = 10, letters = null, offset = 0) {
  const pool = allSyllables();
  const sub = letters ? pool.filter((x) => letters.includes(x.letter)) : pool;
  return Array.from({ length: n }, (_, i) => {
    const s = (sub.length ? sub : pool)[Math.floor(Math.random() * (sub.length ? sub : pool).length)];
    i += offset;
    if (i % 2 === 0) {
      // lecture : syllabe arabe → transcription
      const opts = shuffle([s, syllable(s.letter, VOWELS.find((v) => v.key !== s.vowel.key).key), ...pick(pool.filter((x) => x.letter !== s.letter), 2)]);
      return {
        prompt: "Comment se lit cette syllabe ?",
        display: <p dir="rtl" className="text-7xl leading-[1.5]" style={{ ...AR, color: colorFor(s.letter) }}>{s.ar}</p>,
        options: [...new Map(opts.map((o) => [o.fr, o])).values()].slice(0, 4).map((o) => ({ id: o.fr, label: o.fr })),
        answer: s.fr, speak: s.ar,
        explain: `${byAr(s.letter).name} + ${s.vowel.name} (${s.vowel.where.toLowerCase()}) = « ${s.fr} ».`,
      };
    }
    // écriture : transcription → syllabe arabe
    const sameLetter = syllable(s.letter, VOWELS.find((v) => v.key !== s.vowel.key).key);
    const sameVowel = syllable(pick(Object.keys(CONS_FR).filter((c) => c !== s.letter), 1)[0], s.vowel.key);
    const opts = shuffle([s, sameLetter, sameVowel, pick(pool.filter((x) => x.id !== s.id && x.id !== sameLetter.id && x.id !== sameVowel.id), 1)[0]]);
    return {
      prompt: "Quelle syllabe fait ce son ?",
      display: <p className="font-display text-4xl font-extrabold">« {s.fr} »</p>,
      options: opts.map((o) => ({ id: o.id, ar: o.ar, color: colorFor(o.letter) })),
      answer: s.id, speak: s.ar,
      explain: `« ${s.fr} » = ${byAr(s.letter).name} + ${s.vowel.name} (${s.vowel.where.toLowerCase()}).`,
    };
  });
}
export const SyllableGame = ({ onClose }) => <QuizRound title="🔤 Lettre + voyelle" make={makeSyllables} onClose={onClose} bestKey="syllabes" />;

// ───────────── Premier mot du Coran ─────────────
export function FirstWord({ onClose }) {
  const [mode] = useColorMode();
  const seen = getSeances().words;
  const [i, setI] = useState(Math.min(seen, FIRST_WORDS.length - 1));
  const [phase, setPhase] = useState("intro"); // intro | read | reveal
  const [left, setLeft] = useState(5);
  const w = FIRST_WORDS[i];
  const segs = wordSegments(w.units);

  const startRead = () => {
    setPhase("read"); setLeft(5);
    let n = 5;
    const id = setInterval(() => { n -= 1; setLeft(n); if (n <= 0) { clearInterval(id); setPhase("reveal"); unlockWord(i); logActivity("games"); } }, 1000);
  };
  const word = (
    <p dir="rtl" className="text-7xl leading-[1.6]" style={AR}>
      {segs.map((s, k) => <span key={k} style={{ color: colorOf(w.units[k].l, mode) }}>{s}</span>)}
    </p>
  );
  return (
    <FullScreen title="🌟 Mon premier mot du Coran" onClose={onClose} right={<span className="text-xs font-bold text-slate-500">{i + 1}/{FIRST_WORDS.length}</span>}>
      <div className="space-y-4 px-5 pb-8 pt-3 text-center">
        <p className="text-xs text-slate-500">On lit de <b>droite à gauche</b>. Chaque lettre + sa voyelle = une syllabe.</p>
        <div className="rounded-3xl border-2 border-jaune bg-white p-5 shadow-sm">
          {word}
          {phase === "intro" && <p className="mt-2 text-sm text-slate-600">Tu as <b>5 secondes</b> pour essayer de le lire, lettre par lettre.</p>}
          {phase === "read" && <p className="mt-2 font-display text-5xl font-extrabold text-rouge">{left}</p>}
          {phase === "reveal" && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <div dir="rtl" className="my-2 flex justify-center gap-2">
                {w.units.map((u, k) => (
                  <span key={k} className="rounded-xl px-2 py-1" style={{ background: `${colorOf(u.l, mode)}14` }}>
                    <span className="block text-3xl leading-[1.5]" style={{ ...AR, color: colorOf(u.l, mode) }}>{u.l + u.v}</span>
                    <span className="block text-[11px] font-bold text-slate-600">{w.read.split("-")[k]}</span>
                  </span>
                ))}
              </div>
              <p className="font-display text-3xl font-extrabold text-bleu">{w.read.replaceAll("-", "")}</p>
              <p className="text-lg font-bold">« {w.fr} »</p>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">{w.note}</p>
              <button onClick={() => speak(w.units.map((u) => u.l + u.v).join(""), 0.5)} className="mt-2 inline-flex items-center gap-1 rounded-full bg-bleu/10 px-3 py-1.5 text-xs font-bold text-bleu"><Volume2 className="h-4 w-4" /> Écouter</button>
              <p className="mt-3 text-sm font-bold text-vert">🌟 1 mot du Coran débloqué !</p>
            </motion.div>
          )}
        </div>
        {phase === "intro" && <button onClick={startRead} className="w-full rounded-2xl bg-bleu py-4 font-display font-bold text-white">Je tente de le lire (5 s)</button>}
        {phase === "reveal" && (
          i + 1 < FIRST_WORDS.length
            ? <button onClick={() => { setI(i + 1); setPhase("intro"); }} className="w-full rounded-2xl bg-bleu py-4 font-display font-bold text-white">Mot suivant →</button>
            : <button onClick={onClose} className="w-full rounded-2xl bg-bleu py-4 font-display font-bold text-white">Terminer</button>
        )}
      </div>
    </FullScreen>
  );
}
