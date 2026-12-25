import { useEffect, useRef, useState } from "react";
import { Eraser, Check } from "lucide-react";
import { judge, loadRefs } from "../lib/handwriting";
import { ABC } from "../lib/play";
import { AR, vibrate } from "./play/shared";

const LETTERS = ABC.map((l) => l.ar);

/** Zone pour écrire la lettre au doigt ; l'app valide la forme. */
export default function WriteBox({ ar, color = "#0F4C9B", onPass, onGiveUp }) {
  const cv = useRef(null), strokes = useRef([]), cur = useRef(null);
  const [status, setStatus] = useState("draw"); // draw | ok | ko | short
  const [info, setInfo] = useState(null);

  const paint = () => {
    const c = cv.current; if (!c) return;
    const ctx = c.getContext("2d"); ctx.clearRect(0, 0, c.width, c.height);
    ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.lineWidth = 7 * (window.devicePixelRatio || 1); ctx.strokeStyle = color;
    for (const st of strokes.current) { ctx.beginPath(); st.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); if (st.length === 1) ctx.lineTo(st[0][0] + 0.1, st[0][1]); ctx.stroke(); }
  };
  useEffect(() => {
    const c = cv.current, dpr = window.devicePixelRatio || 1, r = c.getBoundingClientRect();
    c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
    loadRefs(LETTERS).catch(() => {});
  }, []);

  const pt = (e) => { const r = cv.current.getBoundingClientRect(), k = cv.current.width / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
  const down = (e) => { if (status === "ok") return; e.preventDefault(); if (status !== "draw") { setStatus("draw"); setInfo(null); } cv.current.setPointerCapture?.(e.pointerId); cur.current = [pt(e)]; strokes.current.push(cur.current); paint(); };
  const move = (e) => { if (!cur.current) return; cur.current.push(pt(e)); paint(); };
  const up = () => { cur.current = null; };
  const clear = () => { strokes.current = []; cur.current = null; setStatus("draw"); setInfo(null); paint(); };

  const validate = async () => {
    const refs = await loadRefs(LETTERS);
    const j = judge(strokes.current, ar, refs);
    setInfo(j);
    if (j.reason === "short") { setStatus("short"); return; }
    setStatus(j.ok ? "ok" : "ko"); vibrate?.(j.ok ? [30, 40, 30] : 60);
  };

  return (
    <div className="mt-4">
      <div className="relative">
        <canvas ref={cv} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          className="h-56 w-full rounded-2xl border-2 border-dashed border-bleu/40 bg-white" style={{ touchAction: "none" }} aria-label="Zone pour écrire la lettre" />
        {status === "draw" && !strokes.current.length && <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm font-semibold text-slate-300">Écris la lettre ici, du doigt</p>}
        {(status === "ok" || status === "ko") && <p dir="rtl" className="pointer-events-none absolute inset-0 flex items-center justify-center text-[9rem] leading-none opacity-20" style={{ ...AR, color: status === "ok" ? "#16a34a" : "#dc2626" }}>{ar}</p>}
      </div>
      {status === "short" && <p className="mt-2 text-center text-xs font-bold text-orange">Écris d'abord la lettre, puis valide.</p>}
      {status === "ok" && <p className="mt-2 text-center font-display text-base font-extrabold text-vert">Bravo, c'est la bonne lettre !</p>}
      {status === "ko" && <p className="mt-2 text-center text-sm font-bold text-rouge">Pas tout à fait. La bonne lettre est affichée en pâle, essaie encore.</p>}
      <div className="mt-3 grid grid-cols-2 gap-3">
        {status === "ok" ? (
          <button onClick={onPass} className="col-span-2 rounded-2xl bg-vert py-4 font-display font-bold text-white"><Check className="mr-1 inline h-5 w-5" />Suivant →</button>
        ) : (
          <>
            <button onClick={clear} className="rounded-2xl bg-slate-100 py-3.5 font-display font-bold text-slate-600"><Eraser className="mr-1 inline h-4 w-4" />Effacer</button>
            <button onClick={validate} className="rounded-2xl bg-bleu py-3.5 font-display font-bold text-white">Valider</button>
          </>
        )}
      </div>
      {status !== "ok" && <button onClick={onGiveUp} className="mt-3 w-full text-center text-xs font-bold text-slate-400">Je sèche : voir la lettre</button>}
    </div>
  );
}
