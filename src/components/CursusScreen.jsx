import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Check, Volume2, Lock } from "lucide-react";
import { FullScreen, AR, speak, vibrate } from "./play/shared";
import Survie from "./play/Survie";
import TraceLetter from "./play/TraceLetter";
import ColorModePicker from "./ColorModePicker";
import SeanceScreen, { GroupsGrid } from "./SeanceScreen";
import { TwinsGame, SoundGame, SyllableGame, FirstWord } from "./MethodGames";
import { getSeances, TOTAL_MIN } from "../lib/seance";
import { ABC, getPlay, savePlay, letterForms, itemOptions, recordLetter } from "../lib/play";
import { colorOf, useColorMode } from "../lib/letterColors";
import { logActivity } from "../lib/progress";
import {
  PHASES, STEPS, WEEK1, MNEMO, START_LABEL, getCursus, startCursus, setStep, dayInfo, dayLetters,
  cumulativeLetters, stepsDone, dayComplete, currentDay, progress, resetCursus,
} from "../lib/cursus";

const byAr = (ar) => ABC.find((l) => l.ar === ar);

/** 1) Observer : chaque lettre en grand, couleur, astuce, formes. */
function ObserveSheet({ letters, onDone, onClose }) {
  const [mode] = useColorMode();
  return (
    <FullScreen title="👀 Observer" onClose={onClose}>
      <div className="space-y-3 px-5 pb-8 pt-3">
        <p className="text-xs text-slate-500">Prends ton temps. Touche une lettre pour l'écouter.</p>
        {letters.map((ar) => {
          const l = byAr(ar);
          return (
            <div key={ar} className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-4">
                <button onClick={() => speak(ar, 0.5)} aria-label={`Écouter ${l.name}`}
                  className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl text-6xl"
                  style={{ ...AR, color: colorOf(ar, mode), background: `${colorOf(ar, mode)}14` }}>{ar}</button>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-xl font-extrabold">{l.name}</p>
                  <p className="text-sm text-slate-500">se prononce « {l.sound} »</p>
                  <p className="mt-1 text-xs leading-snug text-slate-600">{MNEMO[ar]}</p>
                </div>
              </div>
              <div dir="rtl" className="mt-3 grid grid-cols-4 gap-1.5">
                {letterForms(ar).map((f) => (
                  <div key={f.key} className="flex flex-col items-center rounded-xl bg-creme py-1">
                    <span className="text-2xl leading-[1.7]" style={{ ...AR, color: colorOf(ar, mode) }}>{f.f}</span>
                    <span className="text-[10px] text-slate-500">{f.label}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
        <button onClick={onDone} className="w-full rounded-2xl bg-bleu py-4 font-display font-bold text-white">J'ai observé ✓</button>
      </div>
    </FullScreen>
  );
}

/** 2) Répéter : écouter puis répéter 3 fois chaque lettre. */
function RepeatSheet({ letters, onDone, onClose }) {
  const [mode] = useColorMode();
  const [count, setCount] = useState({});
  const all = letters.every((a) => (count[a] || 0) >= 3);
  return (
    <FullScreen title="🗣️ Répéter" onClose={onClose}>
      <div className="space-y-3 px-5 pb-8 pt-3">
        <p className="text-xs text-slate-500">Touche 🔊, écoute, puis répète à voix haute. 3 fois par lettre.</p>
        {letters.map((ar) => {
          const l = byAr(ar), c = count[ar] || 0;
          return (
            <button key={ar} onClick={() => { speak(ar, 0.5); vibrate(10); setCount((m) => ({ ...m, [ar]: Math.min(3, (m[ar] || 0) + 1) })); }}
              className={`flex w-full items-center gap-4 rounded-3xl border-2 bg-white p-4 text-left ${c >= 3 ? "border-vert" : "border-slate-200"}`}>
              <span className="text-5xl leading-[1.5]" style={{ ...AR, color: colorOf(ar, mode) }}>{ar}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-lg font-extrabold">{l.name}</span>
                <span className="block text-sm text-slate-500">« {l.sound} »</span>
              </span>
              <span className="flex items-center gap-1.5">
                {[0, 1, 2].map((i) => <span key={i} className={`h-3 w-3 rounded-full ${i < c ? "bg-vert" : "bg-slate-200"}`} />)}
                <Volume2 className="ml-1 h-5 w-5 text-bleu" />
              </span>
            </button>
          );
        })}
        <button disabled={!all} onClick={onDone} className={`w-full rounded-2xl py-4 font-display font-bold text-white ${all ? "bg-bleu" : "bg-slate-300"}`}>
          {all ? "Terminé ✓" : "Répète chaque lettre 3 fois"}
        </button>
      </div>
    </FullScreen>
  );
}

/** 5) Révision sans regarder : on donne le nom, tu retrouves la lettre (sans couleur). */
function NoLookQuiz({ letters, onDone, onClose }) {
  const pool = useMemo(() => letters.map((ar) => ({ id: ar, ar, fr: `${byAr(ar).name} · ${byAr(ar).sound}` })), [letters]);
  const questions = useMemo(() => {
    const n = Math.max(6, Math.min(10, letters.length * 2));
    return Array.from({ length: n }, (_, i) => pool[i % pool.length]).sort(() => Math.random() - 0.5);
  }, [pool, letters.length]);
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  const q = questions[step];
  const options = useMemo(() => (q ? itemOptions(q, pool.length >= 4 ? pool : [...pool, ...ABC.slice(0, 4).map((l) => ({ id: l.ar, ar: l.ar, fr: `${l.name} · ${l.sound}` }))]) : []), [q]); // eslint-disable-line react-hooks/exhaustive-deps

  if (step >= questions.length) {
    const good = score >= Math.ceil(questions.length * 0.7);
    return (
      <FullScreen title="🧠 Révision" onClose={onClose}>
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <p className="text-6xl">{good ? "🏆" : "🌱"}</p>
          <h3 className="mt-2 font-display text-2xl font-extrabold">{score}/{questions.length}</h3>
          <p className="mt-1 text-sm text-slate-500">{good ? "Bravo, ces lettres commencent à rester." : "Pas grave : refais l'étape « Observer » puis réessaie. La répétition fait le travail."}</p>
          <button onClick={() => onDone(good)} className="mt-6 w-full max-w-xs rounded-2xl bg-bleu py-3.5 font-display font-bold text-white">{good ? "Terminer l'étape ✓" : "Fermer"}</button>
        </div>
      </FullScreen>
    );
  }
  const answer = (o) => {
    if (picked) return;
    const ok = o.id === q.id;
    setPicked(o.id); recordLetter(q.id, ok); vibrate(ok ? 15 : [40, 60, 40]);
    if (ok) setScore((s) => s + 1);
  };
  return (
    <FullScreen title="🧠 Révision sans regarder" onClose={onClose} right={<span className="text-xs font-bold text-slate-500">{step + 1}/{questions.length}</span>}>
      <div className="flex flex-1 flex-col px-5 pb-6">
        <p className="mt-4 text-sm font-semibold text-slate-600">Où est la lettre…</p>
        <div className="mt-3 flex min-h-[110px] items-center justify-center rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="font-display text-3xl font-extrabold">{q.fr.split(" · ")[0]} <span className="text-lg font-bold text-slate-400">« {q.fr.split(" · ")[1]} »</span></p>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {options.map((o) => {
            const right = o.id === q.id, isPicked = picked === o.id;
            const cls = !picked ? "border-slate-200 bg-white" : right ? "border-vert bg-vert/10" : isPicked ? "border-rouge bg-rouge/10" : "border-slate-200 bg-white opacity-50";
            return <button key={o.id} onClick={() => answer(o)} className={`min-h-[84px] rounded-2xl border-2 text-5xl ${cls}`} style={AR}>{o.ar}</button>;
          })}
        </div>
        {picked && (
          <button onClick={() => { setPicked(null); setStep(step + 1); }} className={`mt-auto rounded-xl py-3 font-bold text-white ${picked === q.id ? "bg-vert" : "bg-rouge"}`}>
            {picked === q.id ? "✓ Bravo ! Continuer" : "Continuer"}
          </button>
        )}
      </div>
    </FullScreen>
  );
}

export default function CursusScreen({ onOpenTool }) {
  const [mode] = useColorMode();
  const [s, setS] = useState(getCursus);
  const [sel, setSel] = useState(() => Math.min(7, currentDay(getCursus())));
  const [open, setOpen] = useState(null); // observer | repeter | ecrire | desordre | revision
  const [showColors, setShowColors] = useState(false);
  const [method, setMethod] = useState(null); // seance | twins | sounds | syllables | word
  const seances = getSeances();
  const refresh = () => setS(getCursus());
  const day = dayInfo(sel);
  const letters = dayLetters(sel);
  const cum = cumulativeLetters(sel);
  const steps = stepsDone(sel, s);
  const doneCount = STEPS.filter((st) => steps[st.key]).length;
  const cur = currentDay(s);
  const prog = progress(s);
  const finished = cur === 8;

  const mark = (key, v = true) => {
    const wasComplete = dayComplete(sel);
    setStep(sel, key, v);
    if (v && !wasComplete && dayComplete(sel)) logActivity("lessons");
    refresh();
  };
  // Les jeux se limitent aux lettres vues jusqu'à ce jour
  const withFocus = (letterList) => savePlay({ focusLetters: letterList });
  const closeGame = (key) => { savePlay({ focusLetters: undefined }); mark(key); setOpen(null); };

  return (
    <div className="space-y-4">
      {/* En-tête */}
      <section className="rounded-3xl bg-gradient-to-br from-rouge to-orange p-5 text-white shadow-md">
        <p className="text-[10px] font-extrabold uppercase tracking-wider text-white/80">Départ : {START_LABEL}</p>
        <h3 className="mt-0.5 font-display text-2xl font-extrabold leading-tight">Arabe : de zéro à l'autonomie</h3>
        <p className="mt-1 text-sm text-white/90">Un apprentissage progressif, régulier et durable.</p>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/25"><div className="h-full rounded-full bg-white" style={{ width: `${(prog.letters / 28) * 100}%` }} /></div>
        <p className="mt-1 text-xs text-white/90">{prog.letters}/28 lettres travaillées · {prog.days}/7 jours terminés</p>
      </section>

      {/* Séance alphabet 30 min (méthode des 17 groupes) */}
      <section className="rounded-3xl border-2 border-bleu bg-white p-4 shadow-sm">
        <p className="text-[10px] font-extrabold uppercase tracking-wider text-bleu">⏱️ Méthode express · {TOTAL_MIN} minutes</p>
        <h3 className="font-display text-lg font-extrabold">Séance alphabet : 28 lettres → 17 groupes</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">Les lettres jumelles s'assemblent. 4 parties chronométrées (7 + 10 + 7 + 6 min) : tu regardes, puis tu écris les lettres dans le désordre.</p>
        <div className="mt-3"><GroupsGrid /></div>
        <button onClick={() => setMethod("seance")} className="mt-3 w-full rounded-2xl bg-bleu py-3.5 font-display font-bold text-white">{seances.count ? "Refaire une séance" : "Lancer la séance de 30 min"}</button>
        {seances.count > 0 && <p className="mt-1 text-center text-[11px] text-slate-400">{seances.count} séance{seances.count > 1 ? "s" : ""} faite{seances.count > 1 ? "s" : ""}</p>}
      </section>

      {/* Jeux de la méthode */}
      <section>
        <h3 className="mb-2 font-display text-lg font-extrabold">Jeux de la méthode</h3>
        <div className="grid grid-cols-2 gap-2.5">
          {[
            { k: "twins", icon: "👯", t: "Jumeaux & points", s: "Quelle lettre a ce point ?" },
            { k: "sounds", icon: "🔊", t: "Son → lettre", s: "Retrouve la lettre qui fait ce son" },
            { k: "syllables", icon: "🔤", t: "Lettre + voyelle", s: "a · ou · i : lis les syllabes" },
            { k: "word", icon: "🌟", t: "Mon premier mot", s: "Lis un vrai mot du Coran" },
          ].map((g) => (
            <button key={g.k} onClick={() => setMethod(g.k)} className="rounded-2xl border border-slate-200 bg-white p-3 text-left shadow-sm active:scale-[0.98]">
              <span className="text-2xl">{g.icon}</span>
              <span className="mt-1 block text-sm font-extrabold">{g.t}</span>
              <span className="block text-[11px] leading-snug text-slate-500">{g.s}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Les 5 phases */}
      <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Ton parcours en 5 phases</p>
        <ol className="space-y-2">
          {PHASES.map((p) => {
            const active = p.n === (finished ? 2 : 1);
            const done = p.n === 1 && finished;
            return (
              <li key={p.n} className={`flex items-start gap-3 rounded-2xl border p-3 ${active ? "border-bleu bg-bleu/5" : "border-slate-200"}`}>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-lg">{done ? "✅" : p.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold">Phase {p.n} – {p.title}</span>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">{p.when}</span>
                  </span>
                  <span className="block text-xs text-slate-600">{p.goal}</span>
                  {p.n > 1 && <span className="mt-0.5 block text-[11px] text-slate-400">{p.tip}</span>}
                  {p.n > 1 && (
                    <button onClick={() => onOpenTool?.(p.tool)} className="mt-1 text-[11px] font-bold text-bleu">Ouvrir un outil de cette phase →</button>
                  )}
                </span>
              </li>
            );
          })}
        </ol>
        <p className="mt-2 text-[11px] text-slate-400">Durées indicatives : avance à ton rythme. La phase 1 est détaillée ci-dessous, les suivantes s'appuient sur les outils de l'app.</p>
      </section>

      {/* Semaine 1 */}
      <section>
        <h3 className="mb-2 font-display text-lg font-extrabold">Première semaine : maîtriser l'alphabet</h3>
        <p className="mb-2 text-xs text-slate-500">Lettres regroupées par ressemblance visuelle, associations mentales, écriture et reconnaissance dans le désordre. 25 minutes par jour.</p>
        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {WEEK1.map((d) => {
            const done = dayComplete(d.day, s);
            return (
              <button key={d.day} onClick={() => setSel(d.day)}
                className={`flex min-w-[58px] flex-col items-center rounded-2xl border-2 px-2 py-1.5 ${sel === d.day ? "border-bleu bg-bleu/10" : done ? "border-vert/50 bg-vert/10" : "border-slate-200 bg-white"}`}>
                <span className="text-[10px] font-bold text-slate-500">Jour</span>
                <span className="font-display text-lg font-extrabold">{done ? "✓" : d.day}</span>
                {d.day === cur && <span className="text-[9px] font-extrabold text-rouge">aujourd'hui</span>}
              </button>
            );
          })}
        </div>
      </section>

      {/* Détail du jour */}
      <section className="rounded-3xl border-2 border-jaune bg-white p-4 shadow-sm">
        <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700">Jour {sel} · {day.title}</p>
        <div dir="rtl" className="mt-2 flex flex-wrap justify-center gap-2">
          {letters.map((ar) => (
            <button key={ar} onClick={() => speak(ar, 0.5)} className="flex flex-col items-center rounded-2xl px-4 py-1" style={{ background: `${colorOf(ar, mode)}14` }}>
              <span className="text-5xl leading-[1.5]" style={{ ...AR, color: colorOf(ar, mode) }}>{ar}</span>
              <span className="text-xs font-bold" style={{ color: colorOf(ar, mode) }}>{byAr(ar).name}</span>
              <span className="text-[10px] text-slate-500">{byAr(ar).sound}</span>
            </button>
          ))}
        </div>
        <div className="mt-3 rounded-2xl bg-amber-50 p-3">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700">L'astuce de mémorisation</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-700">{day.tip}</p>
        </div>
        {sel > 1 && <p className="mt-2 text-[11px] text-slate-500">Les jeux du jour mélangent aussi les lettres des jours précédents ({cum.length} au total).</p>}
        <button onClick={() => setShowColors((v) => !v)} className="mt-2 text-[11px] font-bold text-bleu">{showColors ? "Masquer" : "Changer"} les couleurs des lettres</button>
        {showColors && <div className="mt-2"><ColorModePicker compact /></div>}
      </section>

      {/* Entraînement quotidien */}
      <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Ton entraînement · 25 min</p>
          <p className="text-xs font-bold text-slate-500">{doneCount}/5</p>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-vert transition-all" style={{ width: `${(doneCount / 5) * 100}%` }} /></div>
        <ul className="mt-3 space-y-2">
          {STEPS.map((st, i) => {
            const done = !!steps[st.key];
            return (
              <li key={st.key} className={`flex items-center gap-3 rounded-2xl border p-3 ${done ? "border-vert/40 bg-vert/5" : "border-slate-200"}`}>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-xl">{done ? "✅" : st.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-extrabold">{i + 1}. {st.title} <span className="font-medium text-slate-400">· {st.min} min</span></span>
                  <span className="block text-[11px] leading-snug text-slate-500">{st.desc}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <button onClick={() => { startCursus(); if (st.key === "ecrire" || st.key === "desordre") withFocus(st.key === "ecrire" ? letters : cum); setOpen(st.key); }}
                    className="rounded-full bg-bleu px-3 py-1.5 text-xs font-extrabold text-white">{done ? "Refaire" : "Commencer"}</button>
                  <button onClick={() => mark(st.key, !done)} className="text-[10px] font-bold text-slate-400">{done ? "Décocher" : "Déjà fait ✓"}</button>
                </span>
              </li>
            );
          })}
        </ul>
        {dayComplete(sel, s) && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-3 rounded-2xl bg-vert/10 p-3 text-center">
            <p className="font-display font-extrabold text-vert">Jour {sel} terminé, masha'Allah ! 🎉</p>
            <p className="text-xs text-slate-600">{sel < 7 ? "Reviens demain pour le jour suivant : un peu chaque jour vaut mieux que beaucoup d'un coup." : "Alphabet terminé ! Passe à la phase 2 : voyelles et syllabes."}</p>
            {sel < 7 && <button onClick={() => setSel(sel + 1)} className="mt-2 text-xs font-bold text-bleu">Voir le jour {sel + 1} →</button>}
          </motion.div>
        )}
      </section>

      <button onClick={() => { if (window.confirm("Remettre le programme à zéro (jours et exercices) ?")) { resetCursus(); refresh(); setSel(1); } }}
        className="w-full rounded-xl py-2 text-xs font-bold text-slate-400">↺ Recommencer le programme</button>

      {method === "seance" && <SeanceScreen onClose={() => setMethod(null)} onFinish={refresh} />}
      {method === "twins" && <TwinsGame onClose={() => setMethod(null)} />}
      {method === "sounds" && <SoundGame onClose={() => setMethod(null)} />}
      {method === "syllables" && <SyllableGame onClose={() => setMethod(null)} />}
      {method === "word" && <FirstWord onClose={() => setMethod(null)} />}
      {open === "observer" && <ObserveSheet letters={letters} onClose={() => setOpen(null)} onDone={() => { mark("observer"); setOpen(null); }} />}
      {open === "repeter" && <RepeatSheet letters={letters} onClose={() => setOpen(null)} onDone={() => { mark("repeter"); setOpen(null); }} />}
      {open === "ecrire" && <TraceLetter stage="lettres" only={letters} onClose={() => closeGame("ecrire")} />}
      {open === "desordre" && <Survie stage="lettres" onClose={() => closeGame("desordre")} />}
      {open === "revision" && <NoLookQuiz letters={cum} onClose={() => setOpen(null)} onDone={(good) => { if (good) mark("revision"); setOpen(null); }} />}
    </div>
  );
}
