import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Volume2 } from "lucide-react";
import { FullScreen, AR, speak, vibrate } from "./play/shared";
import { ABC, recordLetter } from "../lib/play";
import { colorOf, useColorMode } from "../lib/letterColors";
import { logActivity } from "../lib/progress";
import { MNEMO } from "../lib/cursus";
import { PICTURE, NAME_ECHO, GROUPS, PARTS, TOTAL_MIN, SOUND_HOOK, dotText, deckFor, partLetters, groupOf, finishSeance } from "../lib/seance";

const byAr = (ar) => ABC.find((l) => l.ar === ar);
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** La carte des 17 groupes (4 lignes de 7), les lettres hors partie sont estompées. */
export function GroupsGrid({ active, onPick }) {
  const [mode] = useColorMode();
  const rows = [
    [..."ابتثجحخ"],
    [..."دذرزسشص"], [..."ضطظعغفق"], [..."كلمنهوي"],
  ];
  return (
    <div dir="rtl" className="grid gap-1.5 rounded-2xl bg-white p-2.5 shadow-sm">
      {rows.map((r, i) => (
        <div key={i} className="grid grid-cols-7 gap-1.5">
          {r.map((ar) => {
            const on = !active || active.includes(ar);
            return (
              <button key={ar} onClick={() => { speak(ar, 0.5); onPick?.(ar); }}
                className="flex h-11 items-center justify-center rounded-full text-2xl transition-opacity"
                style={{ ...AR, color: colorOf(ar, mode), background: `${colorOf(ar, mode)}1A`, opacity: on ? 1 : 0.18 }}>{ar}</button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** Fiche d'une lettre : forme, points, astuce de forme, astuce de son. */
function LetterCard({ ar, big = false }) {
  const [mode] = useColorMode();
  const l = byAr(ar);
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3">
      <button onClick={() => speak(ar, 0.5)} aria-label={`Écouter ${l.name}`}
        className={`flex shrink-0 items-center justify-center rounded-2xl ${big ? "h-24 w-24 text-7xl" : "h-16 w-16 text-5xl"}`}
        style={{ ...AR, color: colorOf(ar, mode), background: `${colorOf(ar, mode)}14` }}>{ar}</button>
      <div className="flex w-14 shrink-0 flex-col items-center" aria-label={PICTURE[ar][1]}>
        <span className="text-4xl leading-none">{PICTURE[ar][0]}</span>
        <span className="mt-0.5 text-[10px] font-bold text-slate-500">{PICTURE[ar][1]}</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-display text-base font-extrabold">{l.name} <span className="text-xs font-medium text-slate-400">· {dotText(ar)}</span></p>
        <p className="text-xs leading-snug text-slate-700">🔊 {SOUND_HOOK[ar]}</p>
        {NAME_ECHO[ar] && <p className="text-xs font-semibold leading-snug text-bleu">🗣️ {NAME_ECHO[ar]}</p>}
        <p className="text-[11px] leading-snug text-slate-500">✏️ {MNEMO[ar]}</p>
      </div>
    </div>
  );
}

/**
 * Séance alphabet : 4 parties chronométrées (7 + 10 + 7 + 6 min).
 * Pour chaque partie : on regarde les lettres, puis on les ÉCRIT dans le désordre
 * (sur papier ou au doigt), on vérifie, et on recommence celles qu'on rate.
 */
export default function SeanceScreen({ onClose, onFinish }) {
  const [mode] = useColorMode();
  const [partIdx, setPartIdx] = useState(-1); // -1 = intro
  const [phase, setPhase] = useState("look"); // look | write | summary
  const [deck, setDeck] = useState([]);
  const [pos, setPos] = useState(0);
  const [shown, setShown] = useState(false);
  const [stats, setStats] = useState({ ok: 0, ko: 0, missed: [] });
  const [left, setLeft] = useState(0);
  const [all, setAll] = useState({ ok: 0, ko: 0 });
  const retried = useRef(new Set());
  const part = PARTS[partIdx];

  // chronomètre de la partie
  useEffect(() => {
    if (partIdx < 0 || phase === "summary") return undefined;
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [partIdx, phase]);

  const startPart = (i) => {
    retried.current = new Set();
    setPartIdx(i); setPhase("look"); setDeck(deckFor(PARTS[i].n)); setPos(0); setShown(false);
    setStats({ ok: 0, ko: 0, missed: [] }); setLeft(PARTS[i].min * 60);
  };
  const grade = (ok) => {
    const ar = deck[pos];
    recordLetter(ar, ok); vibrate(ok ? 12 : [30, 50, 30]);
    setStats((s) => ({ ok: s.ok + (ok ? 1 : 0), ko: s.ko + (ok ? 0 : 1), missed: ok || s.missed.includes(ar) ? s.missed : [...s.missed, ar] }));
    let nd = deck;
    if (!ok && !retried.current.has(ar)) { retried.current.add(ar); nd = [...deck, ar]; setDeck(nd); } // on la revoit une fois en fin de paquet
    setShown(false);
    if (pos + 1 >= nd.length) setPhase("summary"); else setPos(pos + 1);
  };
  const endPart = () => {
    setAll((a) => ({ ok: a.ok + stats.ok, ko: a.ko + stats.ko }));
    if (partIdx + 1 < PARTS.length) startPart(partIdx + 1);
    else { finishSeance(); logActivity("lessons"); setPartIdx(99); }
  };

  // ── Intro
  if (partIdx < 0) {
    return (
      <FullScreen title="⏱️ Séance alphabet" onClose={onClose}>
        <div className="space-y-4 px-5 pb-8 pt-3">
          <div className="rounded-3xl bg-gradient-to-br from-bleu to-violet-600 p-5 text-white shadow-md" style={{ background: "linear-gradient(135deg,#0F4C9B,#7C3AED)" }}>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-white/80">Les 28 lettres en {TOTAL_MIN} minutes</p>
            <h3 className="font-display text-2xl font-extrabold leading-tight">28 lettres → 17 groupes</h3>
            <p className="mt-1 text-sm text-white/90">« Qui se ressemble s'assemble » : les lettres jumelles ne changent que par leurs points.</p>
          </div>
          <GroupsGrid />
          <ol className="space-y-2">
            {PARTS.map((p) => (
              <li key={p.n} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-bleu/10 font-display font-extrabold text-bleu">{p.n}</span>
                <span className="min-w-0 flex-1"><span className="block text-sm font-extrabold">{p.title}</span><span className="block text-[11px] text-slate-500">{p.desc}</span></span>
                <span className="shrink-0 rounded-full bg-slate-100 px-2 py-1 text-xs font-bold text-slate-600">{p.min} min</span>
              </li>
            ))}
          </ol>
          <div className="rounded-2xl bg-amber-50 p-3 text-xs leading-relaxed text-slate-700">
            <b>Comment ça marche ?</b> Tu regardes bien les lettres, puis on te donne un nom et un son : tu <b>écris la lettre dans le désordre</b> (sur un papier ou du doigt), puis tu vérifies. Si tu bloques, cherche jusqu'à retrouver la lettre. Garde un stylo et une feuille à côté de toi.
          </div>
          <button onClick={() => startPart(0)} className="w-full rounded-2xl bg-bleu py-4 font-display text-base font-bold text-white shadow-md">Commencer la partie 1 →</button>
        </div>
      </FullScreen>
    );
  }

  // ── Fin de la séance
  if (partIdx === 99) {
    const total = all.ok + all.ko;
    return (
      <FullScreen title="⏱️ Séance terminée" onClose={() => { onFinish?.(); onClose(); }}>
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <motion.p initial={{ scale: 0.4 }} animate={{ scale: 1 }} className="text-7xl">🏆</motion.p>
          <h3 className="mt-2 font-display text-2xl font-extrabold">Séance terminée, masha'Allah !</h3>
          <p className="mt-1 text-sm text-slate-500">{all.ok}/{total} lettres retrouvées du premier coup. Demain, refais une séance : la répétition fait le travail.</p>
          <p className="mt-3 text-xs text-slate-400">Prochaine étape : les syllabes (lettre + voyelle) et ton premier mot du Coran.</p>
          <button onClick={() => { onFinish?.(); onClose(); }} className="mt-6 w-full max-w-xs rounded-2xl bg-bleu py-3.5 font-display font-bold text-white">Continuer</button>
        </div>
      </FullScreen>
    );
  }

  const timer = (
    <span className={`rounded-full px-2.5 py-1 text-xs font-extrabold tabular-nums ${left === 0 ? "bg-rouge text-white" : "bg-slate-100 text-slate-700"}`}>⏱ {mmss(left)}</span>
  );
  const title = `Partie ${part.n}/4 · ${part.title}`;

  // ── Résumé de la partie
  if (phase === "summary") {
    return (
      <FullScreen title={title} onClose={onClose} right={timer}>
        <div className="space-y-3 px-5 pb-8 pt-4 text-center">
          <p className="text-5xl">{stats.ko === 0 ? "🌟" : "💪"}</p>
          <h3 className="font-display text-xl font-extrabold">{stats.ok} réussies · {stats.ko} ratées</h3>
          {stats.missed.length > 0 && (
            <div className="space-y-2 text-left">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">À regarder encore</p>
              {stats.missed.map((ar) => <LetterCard key={ar} ar={ar} />)}
            </div>
          )}
          <button onClick={endPart} className="w-full rounded-2xl bg-bleu py-4 font-display font-bold text-white">
            {partIdx + 1 < PARTS.length ? `Partie ${partIdx + 2} : ${PARTS[partIdx + 1].title} →` : "Terminer la séance ✓"}
          </button>
          {left > 0 && <p className="text-[11px] text-slate-400">Il te reste {mmss(left)} sur cette partie : tu peux aussi la refaire.</p>}
          <button onClick={() => startPart(partIdx)} className="text-xs font-bold text-bleu">↺ Refaire cette partie</button>
        </div>
      </FullScreen>
    );
  }

  // ── Regarder les lettres
  if (phase === "look") {
    const ls = partLetters(part.n);
    return (
      <FullScreen title={title} onClose={onClose} right={timer}>
        <div className="space-y-3 px-5 pb-8 pt-3">
          <p className="text-sm font-semibold text-slate-700">👀 Regarde bien ces lettres{part.n === 4 ? "" : " et leurs astuces"}.</p>
          <GroupsGrid active={ls} />
          {part.n !== 4 && (
            <div className="space-y-2">
              {(part.ordered ? GROUPS.filter((g) => part.groups.includes(g.id)) : GROUPS.filter((g) => part.groups.includes(g.id))).map((g) => (
                <div key={g.id} className="space-y-1.5">
                  {g.letters.length > 1 && <p className="text-[10px] font-extrabold uppercase tracking-wider text-bleu">{g.title} : {g.letters.join(" ")}</p>}
                  {g.letters.map((ar) => <LetterCard key={ar} ar={ar} />)}
                </div>
              ))}
            </div>
          )}
          <button onClick={() => setPhase("write")} className="sticky bottom-3 w-full rounded-2xl bg-bleu py-4 font-display font-bold text-white shadow-lg">C'est bon, j'écris dans le désordre →</button>
        </div>
      </FullScreen>
    );
  }

  // ── Écrire dans le désordre
  const ar = deck[pos];
  const l = byAr(ar);
  return (
    <FullScreen title={title} onClose={onClose} right={timer}>
      <div className="flex flex-1 flex-col px-5 pb-6">
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-vert transition-all" style={{ width: `${(pos / deck.length) * 100}%` }} /></div>
        <p className="mt-1 text-right text-[11px] text-slate-400">{pos + 1}/{deck.length}</p>
        <p className="mt-2 text-sm font-semibold text-slate-600">✍️ Écris la lettre sur ton papier :</p>
        <div className="mt-2 rounded-3xl border border-slate-200 bg-white p-5 text-center shadow-sm">
          <p className="text-7xl leading-none">{PICTURE[ar][0]}</p>
          <p className="mt-1 font-display text-3xl font-extrabold">{l.name}</p>
          <p className="text-sm text-slate-500">« {l.sound} » · {SOUND_HOOK[ar]}</p>
          {NAME_ECHO[ar] && <p className="mt-1 text-xs font-semibold text-bleu">🗣️ {NAME_ECHO[ar]}</p>}
          {!shown ? (
            <button onClick={() => { setShown(true); speak(ar, 0.5); }} className="mt-5 w-full rounded-2xl border-2 border-dashed border-bleu/40 py-8 text-sm font-bold text-bleu">Voir la lettre pour vérifier</button>
          ) : (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="mt-3">
              <p dir="rtl" className="text-8xl leading-[1.4]" style={{ ...AR, color: colorOf(ar, mode) }}>{ar}</p>
              <p className="text-xs text-slate-500">{dotText(ar)} · {MNEMO[ar]}</p>
              <button onClick={() => speak(ar, 0.5)} className="mt-2 inline-flex items-center gap-1 rounded-full bg-bleu/10 px-3 py-1.5 text-xs font-bold text-bleu"><Volume2 className="h-4 w-4" /> Écouter</button>
            </motion.div>
          )}
        </div>
        {shown && (
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button onClick={() => grade(false)} className="rounded-2xl bg-rouge/10 py-4 font-display font-bold text-rouge">✗ Raté</button>
            <button onClick={() => grade(true)} className="rounded-2xl bg-vert/15 py-4 font-display font-bold text-vert">✓ Je l'avais</button>
          </div>
        )}
        {left === 0 && <p className="mt-3 text-center text-xs font-bold text-rouge">⏰ Temps écoulé : finis la carte puis passe à la suite, ou continue si tu veux.</p>}
        <button onClick={() => setPhase("summary")} className="mt-auto pt-4 text-xs font-bold text-slate-400">Terminer cette partie</button>
      </div>
    </FullScreen>
  );
}
