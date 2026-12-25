import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { CalendarPlus, MessageCircle, Bell, Volume2 } from "lucide-react";
import { FullScreen, AR, Flame, speak, vibrate } from "./play/shared";
import { QuizRound, makeSounds, makeSyllables } from "./MethodGames";
import { ABC, getPlay } from "../lib/play";
import { makeOptions, completeUnit } from "../lib/path";
import Pic from "./Pic";
import { getSoir, saveSoir, soirDoneToday, markSoirDone, skipSoir, canSnoozeSoir, snoozeSoir, dhikrSoir, markRecited } from "../lib/rdvSoir";
import { dhikrMorning, todayWords, readingPassage, commitReading, verseAudioUrl, reviewWords, eveningPassage } from "../lib/rdvContent";
import { logActivity } from "../lib/progress";
import {
  ANCHORS, PASS_SCORE, SESSION_QUESTIONS, getRdv, commit, disable, doneToday, markDone, skipToday, snooze, canSnooze, streakInfo,
  missedDays, pledgeOwed, payPledge, buildIcs, androidAlarmLink, isAndroid, waLink, doneMessage, askMessage,
} from "../lib/rdv";

/** 5 questions sur les 5 mots du jour (sinon, repli sur les lettres les moins sues). */
export function makeRdvQuestions(words) {
  if (words?.length) {
    return words.map((w) => ({
      prompt: "Que veut dire ce mot ?",
      display: <p dir="rtl" className="text-6xl leading-[1.5]" style={AR}>{w.ar}</p>,
      options: makeOptions(w, "fr").map((o) => ({ id: String(o.id), label: o.fr })),
      answer: String(w.id), speak: w.ar,
      explain: `${w.ar} (${w.tr}) = ${w.fr}`,
    }));
  }
  const counts = getPlay().letters || {};
  const weak = ABC.map((l, i) => ({ l, i, c: counts[l.ar] || 0 })).sort((a, b) => a.c - b.c || a.i - b.i).slice(0, 3).map((x) => x.l);
  return [...makeSounds(weak, 3), ...makeSyllables(2, weak.map((l) => l.ar))];
}

function Shell({ gate, title, onClose, children }) {
  if (!gate) return <FullScreen title={title} onClose={onClose}>{children}</FullScreen>;
  return createPortal(
    <div className="fixed inset-0 z-[120] flex flex-col overflow-y-auto bg-creme text-encre" role="dialog" aria-modal="true" aria-label={title}>{children}</div>,
    document.body
  );
}

function Step({ gate, n, total, title, children, footer, onClose }) {
  return (
    <Shell gate={gate} title={title} onClose={onClose}>
      <div className="flex min-h-full flex-1 flex-col px-5 pb-6 pt-6">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-vert">Étape {n} sur {total}</p>
        <h2 className="font-display text-2xl font-extrabold">{title}</h2>
        <div className="mt-3 flex-1">{children}</div>
        <div className="sticky bottom-0 -mx-5 mt-4 bg-creme px-5 pb-1 pt-3">{footer}</div>
      </div>
    </Shell>
  );
}

/** Étape 1 : les dhikr du matin, à lire et à compter (on n'a pas besoin de les savoir par cœur). */
function DhikrStep({ gate, n, total, onDone, list: given, title = "Mes dhikr du matin", onItemDone }) {
  const list = useRef(given || dhikrMorning()).current;
  const [i, setI] = useState(0);
  const [count, setCount] = useState(0);
  const d = list[i];
  const next = () => { if (i + 1 >= list.length) onDone(); else { setI(i + 1); setCount(0); } };
  const tap = () => {
    vibrate(15);
    if (count + 1 >= d.repetition) { vibrate([40, 60, 40]); onItemDone?.(d); setCount(d.repetition); setTimeout(next, 350); } else setCount(count + 1);
  };
  return (
    <Step gate={gate} n={n} total={total} title={title}
      footer={<div className="space-y-2">
        <button onClick={tap} className="w-full rounded-2xl bg-vert py-4 font-display text-lg font-extrabold text-white shadow-lg active:scale-[0.98]">Réciter ({count}/{d.repetition})</button>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={next} className="rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-bold text-slate-600">{i + 1 >= list.length ? "Terminer" : "Dhikr suivant →"}</button>
          <button onClick={onDone} className="rounded-xl border border-vert/40 bg-vert/10 py-2.5 text-sm font-bold text-vert">J'ai fini mes dhikr</button>
        </div>
      </div>}>
      <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
        <span>Dhikr {i + 1} / {list.length}</span>
        <button onClick={() => speak(d.arabic, 0.6)} className="rounded-full bg-bleu/10 p-2 text-bleu" aria-label="Écouter"><Volume2 className="h-4 w-4" /></button>
      </div>
      <div className="rounded-3xl border border-slate-200 bg-white p-4 text-center shadow-sm">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-vert">{d.title.replace(/^\d+\.\s*/, "")}</p>
        <p dir="rtl" className="mt-3 text-3xl leading-[2.1]" style={AR}>{d.arabic}</p>
        <p className="mt-2 text-sm italic leading-relaxed text-slate-500">{d.transliteration}</p>
        <p className="mt-3 text-sm leading-relaxed text-slate-700">{d.french}</p>
        {d.benefice && <p className="mt-3 rounded-xl bg-jaune/20 p-2 text-xs text-[#8B6914]">{d.benefice}</p>}
        {d.source && <p className="mt-2 text-[10px] text-slate-400">{d.source}</p>}
      </div>
    </Step>
  );
}

/** Étape : les 5 mots de la leçon du jour. */
function WordsStep({ gate, n, total, data, onDone, title, button }) {
  return (
    <Step gate={gate} n={n} total={total} title={title || `Mes 5 mots · leçon ${data.unit + 1}`}
      footer={<button onClick={onDone} className="w-full rounded-2xl bg-vert py-4 font-display text-lg font-extrabold text-white shadow-lg">{button || "J'ai lu les 5 mots →"}</button>}>
      <p className="mb-3 text-xs text-slate-500">Lis chaque mot à voix haute, touche pour l'écouter. Tu seras interrogé dessus à la fin.</p>
      <div className="space-y-2.5">
        {data.words.map((w) => (
          <div key={w.id} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3">
            <p dir="rtl" className="w-28 shrink-0 text-center text-3xl leading-[1.6]" style={AR}>{w.ar}</p>
            <div className="min-w-0 flex-1"><p className="text-sm font-bold text-bleu">{w.tr}</p><p className="text-sm text-slate-700">{w.fr}</p></div>
            <button onClick={() => speak(w.ar, 0.6)} className="rounded-full bg-bleu/10 p-2 text-bleu" aria-label="Écouter"><Volume2 className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
    </Step>
  );
}

/** Étape : lecture du passage du jour (suite du précédent), avec écoute verset par verset. */
function ReadStep({ gate, n, total, passage, onDone }) {
  const audio = useRef(null);
  const [playing, setPlaying] = useState(null);
  useEffect(() => () => { audio.current?.pause(); }, []);
  const playFrom = (k) => {
    audio.current?.pause();
    const v = passage.verses[k];
    if (!v) { setPlaying(null); return; }
    const a = new Audio(verseAudioUrl(passage.surah, v.number));
    audio.current = a; setPlaying(k);
    a.onended = () => playFrom(k + 1); a.onerror = () => setPlaying(null);
    a.play().catch(() => setPlaying(null));
  };
  return (
    <Step gate={gate} n={n} total={total} title={`Lecture · ${passage.name} ${passage.from}-${passage.to}`}
      footer={<button onClick={onDone} className="w-full rounded-2xl bg-vert py-4 font-display text-lg font-extrabold text-white shadow-lg">J'ai lu le passage →</button>}>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs text-slate-500">Lis à voix haute, puis écoute pour te corriger.</p>
        <button onClick={() => (playing == null ? playFrom(0) : (audio.current?.pause(), setPlaying(null)))} className="flex items-center gap-1 rounded-full bg-bleu px-3 py-1.5 text-xs font-bold text-white">
          {playing == null ? <><Volume2 className="h-4 w-4" /> Écouter</> : "⏸ Pause"}
        </button>
      </div>
      <div className="space-y-2.5">
        {passage.verses.map((v, k) => (
          <div key={v.number} className={`rounded-2xl border bg-white p-3 ${playing === k ? "border-bleu" : "border-slate-200"}`}>
            <p dir="rtl" className="text-right text-3xl leading-[2.2]" style={AR}>{v.arabic} <span className="text-sm text-slate-400">﴿{v.number}﴾</span></p>
            <p className="mt-1 text-xs italic text-slate-500">{v.transliteration}</p>
            <p className="mt-1 text-sm text-slate-700">{v.french}</p>
          </div>
        ))}
      </div>
    </Step>
  );
}

/**
 * Le rendez-vous guidé : dhikr → 5 mots → lecture du Coran → quiz sur les mots (4/5 pour valider).
 * En mode « porte » (gate) l'app reste bloquée tant que ce n'est pas validé.
 */
export function RdvFlow({ gate = false, onClose, onChange }) {
  const r = getRdv();
  const info = streakInfo();
  const words = useRef(todayWords()).current;
  const passage = useRef(readingPassage()).current;
  const steps = useRef([...(r.withDhikr ? ["dhikr"] : []), ...(words ? ["words"] : []), "read", "quiz"]).current;
  const [phase, setPhase] = useState("intro"); // intro | <étape> | done
  const [secs, setSecs] = useState(12);
  const [score, setScore] = useState(0);
  const passed = useRef(false);

  useEffect(() => {
    if (!gate || phase !== "intro" || secs <= 0) return undefined;
    const id = setTimeout(() => setSecs((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [gate, phase, secs]);

  const goNext = (cur) => { const k = steps.indexOf(cur); setPhase(k + 1 < steps.length ? steps[k + 1] : "done"); };
  const finish = (sc) => {
    markDone(); logActivity("lessons");
    if (words) completeUnit(words.unit, sc / SESSION_QUESTIONS);
    onChange?.();
  };
  const total = steps.length;
  const num = (p) => steps.indexOf(p) + 1;

  if (phase === "dhikr") return <DhikrStep gate={gate} n={num("dhikr")} total={total} onDone={() => goNext("dhikr")} />;
  if (phase === "words") return <WordsStep gate={gate} n={num("words")} total={total} data={words} onDone={() => goNext("words")} />;
  if (phase === "read") return <ReadStep gate={gate} n={num("read")} total={total} passage={passage} onDone={() => { commitReading(passage); goNext("read"); }} />;
  if (phase === "quiz") {
    return (
      <QuizRound title="Quiz des mots" make={() => makeRdvQuestions(words?.words)} passScore={PASS_SCORE}
        onPass={(sc) => { if (!passed.current) { passed.current = true; setScore(sc); finish(sc); } }}
        onClose={() => setPhase(passed.current ? "done" : "quiz-retry")} />
    );
  }
  if (phase === "quiz-retry") {
    return (
      <Shell gate={gate} title="Rendez-vous" onClose={onClose}>
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <p className="mt-2 font-display text-xl font-extrabold">Encore un essai</p>
          <p className="mt-1 text-sm text-slate-500">Relis les mots, puis refais le quiz.</p>
          <button onClick={() => setPhase(words ? "words" : "quiz")} className="mt-5 w-full max-w-xs rounded-2xl bg-bleu py-3.5 font-display font-bold text-white">Revoir les mots</button>
          <button onClick={() => setPhase("quiz")} className="mt-2 w-full max-w-xs rounded-2xl bg-vert py-3.5 font-display font-bold text-white">Refaire le quiz</button>
        </div>
      </Shell>
    );
  }

  if (phase === "done") {
    const i = streakInfo();
    return (
      <Shell gate={gate} title="Rendez-vous validé" onClose={onClose}>
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <Flame streak={i.streak} size={72} />
          <h2 className="mt-3 font-display text-3xl font-extrabold">Masha'Allah</h2>
          <p className="mt-1 text-lg font-bold text-vert">{i.streak} jour{i.streak > 1 ? "s" : ""} de suite</p>
          <p className="mt-2 max-w-xs text-sm text-slate-500">Dhikr, mots et lecture : c'est fait pour aujourd'hui. On se retrouve demain à {r.time}.</p>
          {r.friend.phone || r.friend.name ? (
            <a href={waLink(r.friend.phone, doneMessage(r, i.streak))} target="_blank" rel="noreferrer"
              className="mt-5 flex w-full max-w-xs items-center justify-center gap-2 rounded-2xl bg-[#25D366] py-3.5 font-display font-bold text-white">
              <MessageCircle className="h-5 w-5" /> Prévenir {r.friend.name || "mon proche"}
            </a>
          ) : null}
          {isAndroid() && <a href={androidAlarmLink(r.time, "Dhikr + Coran (10 min)")} className="mt-3 block w-full max-w-xs rounded-2xl border border-rouge/30 bg-rouge/10 py-3 text-center text-sm font-bold text-rouge">Programmer l'alarme de demain ({r.time})</a>}
          <button onClick={onClose} className="mt-3 w-full max-w-xs rounded-2xl bg-bleu py-3.5 font-display font-bold text-white">{gate ? "Entrer dans l'app" : "Fermer"}</button>
        </div>
      </Shell>
    );
  }

  const owed = pledgeOwed();
  const label = { dhikr: "Mes dhikr du matin", words: "Mes 5 mots du jour", read: `Lecture : ${passage.name} ${passage.from}-${passage.to}`, quiz: "Quiz sur les mots (4/5)" };
  return (
    <Shell gate={gate} title="Mon rendez-vous" onClose={onClose}>
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <p dir="rtl" className="text-4xl leading-[1.6]" style={AR}>بِسْمِ اللَّهِ</p>
        <h2 className="mt-2 font-display text-2xl font-extrabold">C'est l'heure de ton rendez-vous</h2>
        <p className="mt-1 max-w-xs text-sm text-slate-500">Tout est guidé : tu lis, tu écoutes, tu apprends. {gate ? "L'app s'ouvre ensuite." : ""}</p>
        <ol className="mt-4 w-full max-w-xs space-y-1.5 text-left">
          {steps.map((p, k) => (
            <li key={p} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-vert/10 text-xs text-vert">{k + 1}</span>{label[p]}</li>
          ))}
        </ol>
        <div className="mt-4 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-2.5">
          <Flame streak={info.streak} size={36} />
          <div className="text-left">
            <p className="font-display text-lg font-extrabold leading-tight">{info.streak} jour{info.streak > 1 ? "s" : ""}</p>
            <p className="text-[11px] text-slate-500">{info.atRisk ? "Hier manqué : ne rate pas 2 jours de suite" : "Ta série"}</p>
          </div>
        </div>
        {owed > 0 && <p className="mt-2 text-xs font-semibold text-rouge">Gage à donner en sadaqa : {owed} €</p>}
        <button onClick={() => setPhase(steps[0])} className="mt-5 w-full max-w-xs rounded-2xl bg-vert py-4 font-display text-lg font-extrabold text-white shadow-lg">Commencer</button>
        {gate && (
          <div className="mt-4 flex w-full max-w-xs flex-col gap-2">
            {canSnooze() && <button onClick={() => { snooze(); onChange?.(); onClose?.(); }} className="rounded-2xl border border-slate-200 bg-white py-3 text-sm font-bold text-slate-600">Dans 30 minutes (une seule fois)</button>}
            <button disabled={secs > 0} onClick={() => { skipToday(); onChange?.(); onClose?.(); }}
              className="rounded-2xl py-2 text-xs font-bold text-slate-400 disabled:opacity-40">
              {secs > 0 ? `Je saute aujourd'hui… (${secs})` : "Je saute aujourd'hui (la série risque de casser)"}
            </button>
          </div>
        )}
      </div>
    </Shell>
  );
}

/** Réglage de l'engagement : moment, heure, proche, gage, rappel calendrier. */
export function RdvSetup({ onClose, onChange }) {
  const cur = getRdv();
  const [anchor, setAnchor] = useState(cur.anchor);
  const [time, setTime] = useState(cur.time);
  const [name, setName] = useState(cur.friend.name);
  const [phone, setPhone] = useState(cur.friend.phone);
  const [pledge, setPledge] = useState(cur.pledge || 0);
  const [withDhikr, setWithDhikr] = useState(cur.withDhikr);
  const [saved, setSaved] = useState(cur.enabled);
  const [notif, setNotif] = useState(typeof Notification !== "undefined" ? Notification.permission : "denied");

  const pick = (a) => { setAnchor(a.id); setTime(a.time); };
  const save = () => { commit({ anchor, time, withDhikr, friend: { name: name.trim(), phone: phone.trim() }, pledge }); setSaved(true); onChange?.(); };
  const downloadIcs = () => {
    const blob = new Blob([buildIcs(getRdv(), new Date(), typeof location !== "undefined" ? location.origin : "")], { type: "text/calendar" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "rendez-vous-coran.ics"; document.body.appendChild(a); a.click(); a.remove();
  };
  const r = getRdv();

  return (
    <FullScreen title="Mon engagement" onClose={onClose}>
      <div className="space-y-5 px-5 pb-10 pt-3">
        <div className="rounded-2xl bg-gradient-to-br from-vert to-bleu p-4 text-white">
          <p className="font-display text-lg font-extrabold">Tes dhikr + 5 minutes de Coran, chaque jour à la même heure</p>
          <p className="mt-1 text-xs leading-relaxed text-white/90">On ne compte pas sur la motivation : on s'accroche à un moment qui existe déjà (une prière), on rend le minimum minuscule, et l'app se verrouille jusqu'à ce que ce soit fait.</p>
        </div>

        <section>
          <h3 className="mb-2 text-sm font-extrabold">1. Après quel moment ?</h3>
          <div className="grid grid-cols-2 gap-2">
            {ANCHORS.map((a) => (
              <button key={a.id} onClick={() => pick(a)} className={`rounded-2xl border-2 p-3 text-left text-sm font-bold ${anchor === a.id ? "border-vert bg-vert/10 text-vert" : "border-slate-200 bg-white"}`}>
                <span className="mr-1">{a.icon}</span>{a.label}
              </button>
            ))}
          </div>
          <label className="mt-3 flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold">
            Heure du rendez-vous
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="rounded-lg border border-slate-200 px-2 py-1 font-display text-lg" />
          </label>
          <label className="mt-2 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold">
            <input type="checkbox" checked={withDhikr} onChange={(e) => setWithDhikr(e.target.checked)} className="h-5 w-5" />
            <span>Commencer par mes dhikr (5 min) <span className="block text-[11px] font-normal text-slate-400">Je les fais déjà chaque jour : le Coran s'y accroche.</span></span>
          </label>
          <p className="mt-1 text-[11px] text-slate-400">Tu peux changer l'heure quand tu veux ici.</p>
        </section>

        <section>
          <h3 className="mb-2 text-sm font-extrabold">2. Un proche qui sait (facultatif, très efficace)</h3>
          <div className="grid grid-cols-2 gap-2">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Prénom" className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm" />
            <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="+213…" className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm" />
          </div>
          <p className="mt-1 text-[11px] text-slate-400">Après chaque rendez-vous, un bouton l'avertit sur WhatsApp. Rien n'est envoyé sans ton clic.</p>
        </section>

        <section>
          <h3 className="mb-2 text-sm font-extrabold">3. Un gage en cas de jour manqué (facultatif)</h3>
          <label className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold">
            Sadaqa par jour manqué (€)
            <input type="number" min="0" step="1" value={pledge} onChange={(e) => setPledge(e.target.value)} className="w-20 rounded-lg border border-slate-200 px-2 py-1 text-right font-display text-lg" />
          </label>
          <p className="mt-1 text-[11px] text-slate-400">L'app compte ce que tu dois donner. Une intention personnelle pour te responsabiliser, tu restes libre.</p>
        </section>

        <button onClick={save} className="w-full rounded-2xl bg-vert py-4 font-display text-lg font-extrabold text-white shadow-lg">{saved ? "Enregistrer les changements" : "Je m'engage"}</button>

        {saved && (
          <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
            <h3 className="text-sm font-extrabold">Pour que ça tienne</h3>
            {isAndroid() && (
              <a href={androidAlarmLink(time, r.withDhikr ? "Dhikr + Coran (10 min)" : "Rendez-vous Coran")} className="flex w-full items-center gap-2 rounded-xl bg-rouge/10 px-3 py-3 text-left text-sm font-bold text-rouge">Créer l'alarme sonore dans l'horloge ({time})</a>
            )}
            <button onClick={downloadIcs} className="flex w-full items-center gap-2 rounded-xl bg-bleu/10 px-3 py-3 text-left text-sm font-bold text-bleu"><CalendarPlus className="h-5 w-5 shrink-0" />Ajouter au calendrier (rappel chaque jour)</button>
            {typeof Notification !== "undefined" && notif !== "granted" && (
              <button onClick={async () => setNotif(await Notification.requestPermission())} className="flex w-full items-center gap-2 rounded-xl bg-orange/10 px-3 py-3 text-left text-sm font-bold text-orange"><Bell className="h-5 w-5 shrink-0" />Autoriser les notifications</button>
            )}
            <a href={waLink(phone, askMessage({ ...r, friend: { name, phone }, time }))} target="_blank" rel="noreferrer" className="flex w-full items-center gap-2 rounded-xl bg-[#25D366]/15 px-3 py-3 text-sm font-bold text-[#128C7E]"><MessageCircle className="h-5 w-5 shrink-0" />Demander à {name || "un proche"} de me suivre</a>
            {pledgeOwed() > 0 && <button onClick={() => { payPledge(pledgeOwed()); onChange?.(); setSaved(true); }} className="w-full rounded-xl bg-vert/10 px-3 py-3 text-sm font-bold text-vert">J'ai donné {pledgeOwed()} € en sadaqa </button>}
            <p className="text-center text-[11px] text-slate-400">{missedDays()} jour{missedDays() > 1 ? "s" : ""} manqué{missedDays() > 1 ? "s" : ""} depuis le début</p>
            <button onClick={() => { disable(); setSaved(false); onChange?.(); }} className="w-full py-2 text-xs font-bold text-slate-400">Désactiver l'engagement</button>
          </section>
        )}
      </div>
    </FullScreen>
  );
}

/** Carte de l'accueil. */
export function RdvCard({ tick, onSetup, onStart }) {
  const r = getRdv();
  const info = streakInfo();
  const done = doneToday();
  void tick;
  if (!r.enabled) {
    return (
      <button onClick={onSetup} className="block w-full rounded-3xl bg-gradient-to-br from-vert to-bleu p-4 text-left text-white shadow-lg">
        <p className="text-[10px] font-extrabold uppercase tracking-wider text-white/80">Pour enfin être régulier</p>
        <p className="mt-0.5 font-display text-xl font-extrabold leading-tight">Mon rendez-vous quotidien</p>
        <p className="mt-1 text-xs text-white/90">Une heure fixe, l'app qui se verrouille, un proche au courant. Je m'engage →</p>
      </button>
    );
  }
  const anchor = ANCHORS.find((a) => a.id === r.anchor);
  return (
    <section className={`rounded-3xl border-2 p-4 ${done ? "border-vert bg-vert/5" : "border-rouge bg-white"}`}>
      <div className="flex items-center gap-3">
        <Flame streak={info.streak} size={44} />
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">{anchor?.icon} {anchor?.label} · {r.time}</p>
          <p className="font-display text-lg font-extrabold leading-tight">{done ? "Rendez-vous fait " : "Dhikr + Coran du jour"}</p>
          <p className="text-xs text-slate-500">{info.streak} jour{info.streak > 1 ? "s" : ""} de suite{info.atRisk && !done ? " · ne rate pas 2 jours" : ""}</p>
        </div>
        <button onClick={onSetup} className="text-[11px] font-bold text-slate-400">Régler</button>
      </div>
      {!done && <button onClick={onStart} className="mt-3 w-full rounded-2xl bg-vert py-3 font-display font-bold text-white">Faire mon rendez-vous</button>}
    </section>
  );
}


/** Rendez-vous du soir : les dhikr de l'après-midi/soir, à lire et à compter. */
export function SoirFlow({ gate = false, onClose, onChange }) {
  const list = useRef(dhikrSoir()).current;
  const words = useRef(reviewWords(5)).current;
  const passage = useRef(eveningPassage()).current;
  const steps = useRef(["dhikr", "read", ...(words.length ? ["revoir", "quiz"] : [])]).current;
  const [phase, setPhase] = useState("intro");
  const [secs, setSecs] = useState(10);
  const passed = useRef(false);
  useEffect(() => {
    if (!gate || phase !== "intro" || secs <= 0) return undefined;
    const id = setTimeout(() => setSecs((x) => x - 1), 1000);
    return () => clearTimeout(id);
  }, [gate, phase, secs]);
  const goNext = (cur) => { const k = steps.indexOf(cur); setPhase(k + 1 < steps.length ? steps[k + 1] : "done"); };
  const finish = () => { markSoirDone(); logActivity("adhkar"); onChange?.(); };
  const total = steps.length;
  if (phase === "dhikr") {
    return <DhikrStep gate={gate} n={1} total={total} list={list} title="Mes dhikr du soir" onItemDone={markRecited}
      onDone={() => { if (steps.length === 1) { finish(); setPhase("done"); } else goNext("dhikr"); }} />;
  }
  if (phase === "read") return <ReadStep gate={gate} n={2} total={total} passage={passage} onDone={() => goNext("read")} />;
  if (phase === "revoir") return <WordsStep gate={gate} n={steps.indexOf("revoir") + 1} total={total} data={{ unit: -1, words }} title="Je revois mes mots du Coran" button="J'ai relu mes mots, au quiz →" onDone={() => goNext("revoir")} />;
  if (phase === "quiz") {
    return (
      <QuizRound title="Quiz de révision" make={() => makeRdvQuestions(words)} passScore={Math.min(PASS_SCORE, words.length)}
        onPass={() => { if (!passed.current) { passed.current = true; finish(); } }}
        onClose={() => setPhase(passed.current ? "done" : "retry")} />
    );
  }
  if (phase === "retry") {
    return (
      <Shell gate={gate} title="Dhikr du soir" onClose={onClose}>
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <p className="font-display text-xl font-extrabold">Encore un essai</p>
          <p className="mt-1 text-sm text-slate-500">Relis les mots, puis refais le quiz.</p>
          <button onClick={() => setPhase("revoir")} className="mt-5 w-full max-w-xs rounded-2xl bg-bleu py-3.5 font-display font-bold text-white">Revoir les mots</button>
          <button onClick={() => setPhase("quiz")} className="mt-2 w-full max-w-xs rounded-2xl bg-vert py-3.5 font-display font-bold text-white">Refaire le quiz</button>
        </div>
      </Shell>
    );
  }
  if (phase === "done") {
    return (
      <Shell gate={gate} title="Dhikr du soir" onClose={onClose}>
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <SunsetArt />
          <h2 className="mt-3 font-display text-3xl font-extrabold">Masha'Allah</h2>
          <p className="mt-2 max-w-xs text-sm text-slate-500">Dhikr, Coran et révision des mots : c'est fait pour ce soir. On se retrouve demain à {getSoir().time}.</p>
          <button onClick={onClose} className="mt-6 w-full max-w-xs rounded-2xl bg-bleu py-3.5 font-display font-bold text-white">{gate ? "Entrer dans l'app" : "Fermer"}</button>
        </div>
      </Shell>
    );
  }
  const label = { dhikr: "Mes dhikr du soir", read: `Je relis : ${passage.name} ${passage.from}-${passage.to}`, revoir: "Je relis mes mots du Coran", quiz: "Quiz de révision" };
  return (
    <Shell gate={gate} title="Dhikr du soir" onClose={onClose}>
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <SunsetArt />
        <h2 className="mt-2 font-display text-2xl font-extrabold">C'est l'heure de ton rendez-vous du soir</h2>
        <p className="mt-1 max-w-xs text-sm text-slate-500">Tout est guidé, pas besoin de savoir par cœur.</p>
        <ol className="mt-4 w-full max-w-xs space-y-1.5 text-left">
          {steps.map((p, k) => (
            <li key={p} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-vert/10 text-xs text-vert">{k + 1}</span>{label[p]}</li>
          ))}
        </ol>
        <button onClick={() => setPhase("dhikr")} className="mt-6 w-full max-w-xs rounded-2xl bg-vert py-4 font-display text-lg font-extrabold text-white shadow-lg">Commencer</button>
        {gate && (
          <div className="mt-4 flex w-full max-w-xs flex-col gap-2">
            {canSnoozeSoir() && <button onClick={() => { snoozeSoir(); onChange?.(); onClose?.(); }} className="rounded-2xl border border-slate-200 bg-white py-3 text-sm font-bold text-slate-600">Dans 30 minutes (une seule fois)</button>}
            <button disabled={secs > 0} onClick={() => { skipSoir(); onChange?.(); onClose?.(); }} className="rounded-2xl py-2 text-xs font-bold text-slate-400 disabled:opacity-40">
              {secs > 0 ? `Je saute ce soir… (${secs})` : "Je saute ce soir"}
            </button>
          </div>
        )}
      </div>
    </Shell>
  );
}

/** Illustration : coucher de soleil sur une mosquée. */
function SunsetArt({ size = 96 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="34" r="22" fill="#FFD100" opacity=".35"/><circle cx="32" cy="34" r="14" fill="#F58220"/>
      <path d="M6 58 V44 h8 v-6 q4 -8 8 0 v6 h6 v-10 q4 -12 8 0 v10 h6 v-6 q4 -8 8 0 v6 h8 v14z" fill="#0F4C9B"/>
      <rect x="10" y="26" width="3" height="18" fill="#0F4C9B"/><rect x="51" y="26" width="3" height="18" fill="#0F4C9B"/>
    </svg>
  );
}

/** Carte d'accueil du rendez-vous du soir (heure modifiable). */
export function SoirCard({ tick, onStart }) {
  const r = getSoir();
  const done = soirDoneToday();
  void tick;
  const [time, setTime] = useState(r.time);
  return (
    <section className={`rounded-3xl border-2 p-4 ${done ? "border-vert bg-vert/5" : "border-orange bg-white"}`}>
      <div className="flex items-center gap-3">
        <SunsetArt size={44}/>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Dhikr du soir · {r.enabled ? r.time : "désactivé"}</p>
          <p className="font-display text-lg font-extrabold leading-tight">{done ? "Dhikr du soir faits" : "Mes dhikr du soir"}</p>
        </div>
        <input type="time" value={time} aria-label="Heure des dhikr du soir"
          onChange={(e) => { setTime(e.target.value); if (e.target.value) saveSoir({ time: e.target.value, enabled: true }); }}
          className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold" />
      </div>
      {!done && <button onClick={onStart} className="mt-3 w-full rounded-2xl bg-vert py-3 font-display font-bold text-white">Faire mon rendez-vous du soir</button>}
    </section>
  );
}
