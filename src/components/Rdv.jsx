import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { CalendarPlus, MessageCircle, Bell } from "lucide-react";
import { FullScreen, AR, Flame } from "./play/shared";
import { QuizRound, makeSounds, makeSyllables } from "./MethodGames";
import { ABC, getPlay } from "../lib/play";
import { logActivity } from "../lib/progress";
import {
  ANCHORS, PASS_SCORE, getRdv, commit, disable, doneToday, markDone, skipToday, snooze, canSnooze, streakInfo,
  missedDays, pledgeOwed, payPledge, buildIcs, androidAlarmLink, isAndroid, waLink, doneMessage, askMessage,
} from "../lib/rdv";

/** 5 questions : 3 « son → lettre » sur les lettres les moins sues, 2 syllabes. */
export function makeRdvQuestions() {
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

/**
 * Le rendez-vous : intro → 5 questions (il faut 4/5) → bravo.
 * En mode « porte » (gate) l'app reste bloquée tant que ce n'est pas validé.
 */
export function RdvFlow({ gate = false, onClose, onChange }) {
  const [phase, setPhase] = useState("intro");
  const [secs, setSecs] = useState(12);
  const [dhikrOk, setDhikrOk] = useState(false);
  const passed = useRef(false);
  const r = getRdv();
  const info = streakInfo();

  useEffect(() => {
    if (!gate || phase !== "intro" || secs <= 0) return undefined;
    const id = setTimeout(() => setSecs((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [gate, phase, secs]);

  const finish = () => { markDone(); logActivity("lessons"); onChange?.(); };

  if (phase === "session") {
    return (
      <QuizRound title="📖 Mon rendez-vous" make={makeRdvQuestions} passScore={PASS_SCORE}
        onPass={() => { if (!passed.current) { passed.current = true; finish(); } }}
        onClose={() => setPhase(passed.current ? "done" : "intro")} />
    );
  }

  if (phase === "done") {
    const i = streakInfo();
    return (
      <Shell gate={gate} title="Rendez-vous validé" onClose={onClose}>
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <Flame streak={i.streak} size={72} />
          <h2 className="mt-3 font-display text-3xl font-extrabold">Masha'Allah ✅</h2>
          <p className="mt-1 text-lg font-bold text-vert">{i.streak} jour{i.streak > 1 ? "s" : ""} de suite</p>
          <p className="mt-2 max-w-xs text-sm text-slate-500">C'est fait pour aujourd'hui. Le plus dur, c'est de revenir demain : on se retrouve à {r.time}.</p>
          {r.friend.phone || r.friend.name ? (
            <a href={waLink(r.friend.phone, doneMessage(r, i.streak))} target="_blank" rel="noreferrer"
              className="mt-5 flex w-full max-w-xs items-center justify-center gap-2 rounded-2xl bg-[#25D366] py-3.5 font-display font-bold text-white">
              <MessageCircle className="h-5 w-5" /> Prévenir {r.friend.name || "mon proche"}
            </a>
          ) : null}
          {isAndroid() && <a href={androidAlarmLink(r.time, "Dhikr + Coran (10 min)")} className="mt-3 block w-full max-w-xs rounded-2xl border border-rouge/30 bg-rouge/10 py-3 text-center text-sm font-bold text-rouge">⏰ Programmer l'alarme de demain ({r.time})</a>}
          <button onClick={onClose} className="mt-3 w-full max-w-xs rounded-2xl bg-bleu py-3.5 font-display font-bold text-white">{gate ? "Entrer dans l'app" : "Fermer"}</button>
        </div>
      </Shell>
    );
  }

  const owed = pledgeOwed();
  return (
    <Shell gate={gate} title="Mon rendez-vous" onClose={onClose}>
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <p dir="rtl" className="text-4xl leading-[1.6]" style={AR}>بِسْمِ اللَّهِ</p>
        <h2 className="mt-2 font-display text-2xl font-extrabold">C'est l'heure de ton rendez-vous</h2>
        <p className="mt-1 max-w-xs text-sm text-slate-500">{r.withDhikr ? "10 minutes : tes dhikr, puis 5 questions de Coran (il faut 4 bonnes réponses)." : `${r.minutes} minutes seulement : 5 questions, il faut 4 bonnes réponses.`} {gate ? "L'app s'ouvre ensuite." : ""}</p>
        {r.withDhikr && (
          <button onClick={() => setDhikrOk((v) => !v)} className={`mt-4 flex w-full max-w-xs items-center gap-3 rounded-2xl border-2 p-3 text-left ${dhikrOk ? "border-vert bg-vert/10" : "border-slate-200 bg-white"}`}>
            <span className="text-2xl">{dhikrOk ? "✅" : "📿"}</span>
            <span><span className="block text-sm font-extrabold">1. Mes dhikr (5 min)</span><span className="block text-xs text-slate-500">{dhikrOk ? "Fait, qu'Allah l'accepte" : "Fais-les, puis touche ici pour valider"}</span></span>
          </button>
        )}
        <div className="mt-4 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-2.5">
          <Flame streak={info.streak} size={36} />
          <div className="text-left">
            <p className="font-display text-lg font-extrabold leading-tight">{info.streak} jour{info.streak > 1 ? "s" : ""}</p>
            <p className="text-[11px] text-slate-500">{info.atRisk ? "⚠️ Hier manqué : ne rate pas 2 jours de suite" : "Ta série"}</p>
          </div>
        </div>
        {owed > 0 && <p className="mt-2 text-xs font-semibold text-rouge">Gage à donner en sadaqa : {owed} €</p>}
        <button disabled={r.withDhikr && !dhikrOk} onClick={() => setPhase("session")} className="mt-4 w-full max-w-xs rounded-2xl bg-vert py-4 font-display text-lg font-extrabold text-white shadow-lg disabled:opacity-40">{r.withDhikr ? "2. Les 5 questions de Coran" : "Commencer (5 min)"}</button>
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
            <span>📿 Commencer par mes dhikr (5 min) <span className="block text-[11px] font-normal text-slate-400">Je les fais déjà chaque jour : le Coran s'y accroche.</span></span>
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
              <a href={androidAlarmLink(time, r.withDhikr ? "Dhikr + Coran (10 min)" : "Rendez-vous Coran")} className="flex w-full items-center gap-2 rounded-xl bg-rouge/10 px-3 py-3 text-left text-sm font-bold text-rouge">⏰ Créer l'alarme sonore dans l'horloge ({time})</a>
            )}
            <button onClick={downloadIcs} className="flex w-full items-center gap-2 rounded-xl bg-bleu/10 px-3 py-3 text-left text-sm font-bold text-bleu"><CalendarPlus className="h-5 w-5 shrink-0" />Ajouter au calendrier (rappel chaque jour)</button>
            {typeof Notification !== "undefined" && notif !== "granted" && (
              <button onClick={async () => setNotif(await Notification.requestPermission())} className="flex w-full items-center gap-2 rounded-xl bg-orange/10 px-3 py-3 text-left text-sm font-bold text-orange"><Bell className="h-5 w-5 shrink-0" />Autoriser les notifications</button>
            )}
            <a href={waLink(phone, askMessage({ ...r, friend: { name, phone }, time }))} target="_blank" rel="noreferrer" className="flex w-full items-center gap-2 rounded-xl bg-[#25D366]/15 px-3 py-3 text-sm font-bold text-[#128C7E]"><MessageCircle className="h-5 w-5 shrink-0" />Demander à {name || "un proche"} de me suivre</a>
            {pledgeOwed() > 0 && <button onClick={() => { payPledge(pledgeOwed()); onChange?.(); setSaved(true); }} className="w-full rounded-xl bg-vert/10 px-3 py-3 text-sm font-bold text-vert">J'ai donné {pledgeOwed()} € en sadaqa ✅</button>}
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
          <p className="font-display text-lg font-extrabold leading-tight">{done ? "Rendez-vous fait ✅" : "Dhikr + Coran du jour"}</p>
          <p className="text-xs text-slate-500">{info.streak} jour{info.streak > 1 ? "s" : ""} de suite{info.atRisk && !done ? " · ⚠️ ne rate pas 2 jours" : ""}</p>
        </div>
        <button onClick={onSetup} className="text-[11px] font-bold text-slate-400">Régler</button>
      </div>
      {!done && <button onClick={onStart} className="mt-3 w-full rounded-2xl bg-vert py-3 font-display font-bold text-white">Faire mon rendez-vous</button>}
    </section>
  );
}
