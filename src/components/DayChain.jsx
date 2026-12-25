import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check, ChevronDown, ChevronRight, Pencil, X, Bell } from "lucide-react";
import { BLOCKS, PRAYERS, OFFSETS, getDay, saveDay, setBlock, starts, fmt, currentBlock, refreshPrayers, dismissBlock, isDismissed, blockOf } from "../lib/day";
import { doneToday } from "../lib/rdv";
import { soirDoneToday } from "../lib/rdvSoir";

const INPUT = "rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm";

/** Réglage d'un temps : heure fixe, ou prière + décalage. */
function BlockEditor({ id, onChange }) {
  const b = getDay().blocks[id];
  const up = (p) => { setBlock(id, p); onChange(); };
  return (
    <div className="mt-2 space-y-2 rounded-xl bg-slate-50 p-3">
      <div className="flex gap-1.5">
        {[["fixed", "Heure fixe"], ["prayer", "Selon la prière"]].map(([m, l]) => (
          <button key={m} onClick={() => up({ mode: m })} className={`flex-1 rounded-lg py-1.5 text-xs font-bold ${b.mode === m ? "bg-bleu text-white" : "bg-white text-slate-600 border border-slate-200"}`}>{l}</button>
        ))}
      </div>
      {b.mode === "fixed" ? (
        <label className="flex items-center justify-between text-xs font-semibold text-slate-600">Heure
          <input type="time" value={b.time} onChange={(e) => e.target.value && up({ time: e.target.value })} className={INPUT} />
        </label>
      ) : (
        <div className="flex gap-2">
          <select value={b.offset} onChange={(e) => up({ offset: Number(e.target.value) })} className={`${INPUT} flex-1`} aria-label="Décalage">
            {OFFSETS.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
          </select>
          <select value={b.prayer} onChange={(e) => up({ prayer: e.target.value })} className={`${INPUT} flex-1`} aria-label="Prière">
            {PRAYERS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
        </div>
      )}
    </div>
  );
}

function CitySetup({ onChange }) {
  const d = getDay();
  const [city, setCity] = useState(d.city);
  const [country, setCountry] = useState(d.country);
  const [msg, setMsg] = useState("");
  const save = async () => {
    saveDay({ city, country, prayers: null }); setMsg("Calcul des heures…");
    const r = await refreshPrayers();
    setMsg(r.ok ? "Heures de prière mises à jour." : r.reason === "city" ? "Écris ta ville." : r.reason === "notfound" ? "Ville introuvable. Essaie sans accent ou une grande ville proche. Les heures fixes restent utilisées." : `Pas de connexion : les heures fixes restent utilisées.${r.detail ? " (" + r.detail + ")" : ""}`);
    onChange();
  };
  const t = getDay().prayers?.t;
  return (
    <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3">
      <p className="text-xs font-bold text-slate-500">Ma ville (pour les heures de prière)</p>
      <div className="flex gap-2">
        <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Ville" className={`${INPUT} min-w-0 flex-1`} aria-label="Ville" />
        <input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Pays" className={`${INPUT} min-w-0 flex-1`} aria-label="Pays" />
      </div>
      <button onClick={save} className="w-full rounded-xl bg-bleu py-2 text-sm font-bold text-white">Calculer</button>
      {msg && <p className="text-xs text-slate-500" role="status">{msg}</p>}
      {t && <p className="text-[11px] text-slate-500">{PRAYERS.map((p) => `${p.label} ${t[p.id]}`).join(" · ")}</p>}
      <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
        <input type="checkbox" defaultChecked={getDay().remind} onChange={(e) => { saveDay({ remind: e.target.checked }); if (e.target.checked && "Notification" in window && Notification.permission === "default") Notification.requestPermission(); onChange(); }} />
        Rappels doux (une notification, sans insister)
      </label>
    </div>
  );
}

/**
 * « Ma journée » : 4 temps (matin, midi, après-midi, soir). Un seul est ouvert à la fois.
 * rows : lignes du programme du jour ; onStartMatin / onStartSoir : parcours guidés.
 */
export default function DayChain({ rows, onRun, onToggle, onStartMatin, onStartSoir, onEditProgram, tick }) {
  const [, force] = useState(0);
  const refresh = () => force((n) => n + 1);
  void tick;
  const [now, setNow] = useState(() => new Date());
  const [open, setOpen] = useState(null);
  const [edit, setEdit] = useState(null);
  const [setup, setSetup] = useState(false);
  useEffect(() => { refreshPrayers().then(refresh); const id = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(id); }, []);

  const d = getDay();
  const cur = currentBlock(now, d);
  const st = starts(d);
  const groups = Object.fromEntries(BLOCKS.map((b) => [b.id, rows.filter((r) => blockOf(r.item) === b.id)]));
  const guided = { matin: doneToday(now), soir: soirDoneToday(now) };
  const complete = (id) => (groups[id].length > 0 && groups[id].every((r) => r.done)) || !!guided[id];
  const frac = (id) => (complete(id) ? 1 : groups[id].length ? groups[id].filter((r) => r.done).length / groups[id].length : 0);
  const shown = open ?? cur.id;
  const gentle = cur.started && !complete(cur.id) && !isDismissed(cur.id, now);

  // rappel doux : une seule notification au moment du temps, si l'app est ouverte
  useEffect(() => {
    if (!d.remind || !("Notification" in window) || Notification.permission !== "granted") return undefined;
    const timers = BLOCKS.map((b) => {
      const delay = st[b.id] * 60000 - (new Date().getHours() * 60 + new Date().getMinutes()) * 60000;
      return delay > 0 ? setTimeout(() => new Notification(`Ton temps du ${b.label.toLowerCase()}`, { body: "Quand tu es prêt, sans pression.", icon: "/icons/icon-192.png" }), delay) : null;
    });
    return () => timers.forEach((t) => t && clearTimeout(t));
  }, [d.remind, JSON.stringify(st)]); // eslint-disable-line react-hooks/exhaustive-deps

  const label = BLOCKS.find((b) => b.id === cur.id).label;
  return (
    <section aria-label="Ma journée" className="space-y-2.5">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Ma journée</p>
          <p className="font-display text-lg font-extrabold">{cur.started ? `Temps du ${label.toLowerCase()}` : `Prochain : ${label.toLowerCase()} à ${fmt(st.matin)}`}</p>
        </div>
        <button onClick={() => setSetup((s) => !s)} className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-500">{setup ? "Fermer" : "Régler"}</button>
      </div>

      <div className="flex gap-1">
        {BLOCKS.map((b) => (
          <button key={b.id} onClick={() => setOpen(b.id)} className="flex-1 text-center" aria-label={`${b.label} ${fmt(st[b.id])}`}>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-vert transition-all" style={{ width: `${frac(b.id) * 100}%` }} /></div>
            <p className={`mt-0.5 text-[10px] font-bold ${b.id === shown ? "text-bleu" : "text-slate-400"}`}>{b.label}</p>
          </button>
        ))}
      </div>

      {setup && <CitySetup onChange={refresh} />}

      {gentle && (
        <div className="flex items-center gap-2 rounded-2xl bg-bleu/10 px-3 py-2.5">
          <Bell className="h-4 w-4 shrink-0 text-bleu" aria-hidden="true" />
          <p className="flex-1 text-xs font-semibold text-bleu">Ton temps du {label.toLowerCase()} est ouvert. Quand tu veux.</p>
          <button onClick={() => { dismissBlock(cur.id); refresh(); }} aria-label="Plus tard" className="rounded-full p-1 text-bleu"><X className="h-4 w-4" /></button>
        </div>
      )}

      {BLOCKS.map((b) => {
        const g = groups[b.id]; const isOpen = shown === b.id; const ok = complete(b.id);
        const n = g.filter((r) => r.done).length;
        return (
          <div key={b.id} className={`rounded-2xl border bg-white ${isOpen ? "border-bleu" : "border-slate-200"}`}>
            <div className="flex items-center gap-2 px-3 py-2.5">
              <button onClick={() => setOpen(isOpen ? "none" : b.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-expanded={isOpen}>
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${ok ? "bg-vert text-white" : "bg-slate-100 text-slate-500"}`}>{ok ? <Check className="h-4 w-4" strokeWidth={3} /> : BLOCKS.indexOf(b) + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-extrabold text-encre">{b.label}</span>
                  <span className="block text-[11px] text-slate-500">{g.length ? `${n}/${g.length} fait${n > 1 ? "s" : ""}` : "Rien de prévu"}</span>
                </span>
              </button>
              <button onClick={() => setEdit(edit === b.id ? null : b.id)} className="flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-600" aria-label={`Changer l'heure du ${b.label}`}>
                {fmt(st[b.id])} <Pencil className="h-3 w-3" />
              </button>
              <ChevronDown className={`h-4 w-4 text-slate-300 transition-transform ${isOpen ? "rotate-180" : ""}`} aria-hidden="true" />
            </div>
            {edit === b.id && <div className="px-3 pb-3"><BlockEditor id={b.id} onChange={refresh} /></div>}
            {isOpen && (
              <div className="border-t border-slate-100 px-2 pb-2 pt-1">
                {(b.id === "matin" || b.id === "soir") && (
                  <button onClick={b.id === "matin" ? onStartMatin : onStartSoir} className="mx-1 mb-1 mt-1 flex w-[calc(100%-0.5rem)] items-center justify-between rounded-xl bg-vert px-3 py-3 text-left text-white">
                    <span><span className="block text-sm font-extrabold">{b.id === "matin" ? "Mon matin guidé" : "Mon soir guidé"}</span>
                      <span className="block text-[11px] opacity-90">{b.id === "matin" ? "Dhikr, mots, Coran, quiz" : "Dhikr, Coran, révision des mots"}</span></span>
                    {guided[b.id] ? <Check className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
                  </button>
                )}
                {g.map(({ item, done, sub }) => (
                  <div key={item.id} className="flex items-center gap-2">
                    <button onClick={() => onRun(item)} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-2 py-2 text-left active:bg-slate-50">
                      <span className="min-w-0 flex-1">
                        <span className={`block truncate text-sm font-bold ${done ? "text-slate-400 line-through" : "text-encre"}`}>{item.label}</span>
                        {sub && <span className="block truncate text-[11px] text-slate-500">{sub}</span>}
                      </span>
                      {!done && item.type !== "custom" && <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" aria-hidden="true" />}
                    </button>
                    <motion.button whileTap={{ scale: 0.85 }} onClick={() => onToggle(item, !done)} role="checkbox" aria-checked={done} aria-label={`${done ? "Décocher" : "Cocher"} : ${item.label}`}
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 ${done ? "border-vert bg-vert text-white" : "border-slate-300 bg-white text-transparent"}`}>
                      <Check className="h-4 w-4" strokeWidth={3} />
                    </motion.button>
                  </div>
                ))}
                {g.length === 0 && !(b.id === "matin" || b.id === "soir") && <p className="px-2 py-2 text-xs text-slate-400">Ajoute des actions avec « Modifier mon programme ».</p>}
              </div>
            )}
          </div>
        );
      })}
      <button onClick={onEditProgram} className="w-full py-1 text-center text-[11px] font-bold text-slate-400">Modifier mon programme</button>
    </section>
  );
}
