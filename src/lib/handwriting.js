// Validation d'une lettre écrite au doigt : on compare le tracé à la forme de la lettre
// (indépendamment de la taille et de la position), sans reconnaissance externe.
export const G = 64;
const FILL = 0.76; // part de la grille occupée par la lettre
const THICK = 2.2; // demi-épaisseur du trait dessiné (en cases)
const R = 4;       // tolérance (en cases) entre le tracé et la forme

/** Trace (liste de traits, chacun une liste de [x,y]) → grille G×G de 0/1, normalisée. */
export function rasterStrokes(strokes) {
  const pts = strokes.flat();
  if (!pts.length) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const size = Math.max(x1 - x0, y1 - y0);
  if (size < 8) return null;
  const s = (G * FILL) / size, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const m = new Uint8Array(G * G);
  const stamp = (gx, gy) => {
    for (let dy = -Math.ceil(THICK); dy <= Math.ceil(THICK); dy++) for (let dx = -Math.ceil(THICK); dx <= Math.ceil(THICK); dx++) {
      if (dx * dx + dy * dy > THICK * THICK) continue;
      const x = Math.round(gx + dx), y = Math.round(gy + dy);
      if (x >= 0 && y >= 0 && x < G && y < G) m[y * G + x] = 1;
    }
  };
  for (const st of strokes) {
    for (let i = 0; i < st.length; i++) {
      const a = st[i], b = st[i + 1] || st[i];
      const ax = (a[0] - cx) * s + G / 2, ay = (a[1] - cy) * s + G / 2, bx = (b[0] - cx) * s + G / 2, by = (b[1] - cy) * s + G / 2;
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay)));
      for (let k = 0; k <= n; k++) stamp(ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n);
    }
  }
  return m;
}

/** Masque (alpha > 0) d'une image w×h → grille G×G normalisée sur la boîte englobante. */
export function normalizeMask(src, w, h) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (src[y * w + x]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  if (x1 < 0) return null;
  const size = Math.max(x1 - x0 + 1, y1 - y0 + 1), s = size / (G * FILL), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const m = new Uint8Array(G * G);
  for (let gy = 0; gy < G; gy++) for (let gx = 0; gx < G; gx++) {
    const sx = Math.round((gx - G / 2) * s + cx), sy = Math.round((gy - G / 2) * s + cy);
    // petit échantillonnage 2×2 pour ne pas perdre les points fins
    let hit = 0;
    for (let oy = 0; oy <= 1; oy++) for (let ox = 0; ox <= 1; ox++) { const X = sx + ox - 0, Y = sy + oy - 0; if (X >= 0 && Y >= 0 && X < w && Y < h && src[Y * w + X]) hit = 1; }
    m[gy * G + gx] = hit;
  }
  return m;
}

function dilate(m, r) {
  const out = new Uint8Array(G * G);
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
    if (!m[y * G + x]) continue;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy > r * r) continue;
      const X = x + dx, Y = y + dy;
      if (X >= 0 && Y >= 0 && X < G && Y < G) out[Y * G + X] = 1;
    }
  }
  return out;
}
const count = (m) => { let n = 0; for (const v of m) n += v; return n; };

/** Score 0..1 : précision (mon tracé est sur la lettre) et rappel (la lettre est couverte). */
export function score(draw, ref) {
  const dRef = dilate(ref, R), dDraw = dilate(draw, R);
  let p = 0, r = 0;
  for (let i = 0; i < G * G; i++) { if (draw[i] && dRef[i]) p++; if (ref[i] && dDraw[i]) r++; }
  const P = p / Math.max(1, count(draw)), Rc = r / Math.max(1, count(ref));
  return P + Rc === 0 ? 0 : (2 * P * Rc) / (P + Rc);
}

/** refs : { lettre: masque }. Valide si la lettre demandée est la meilleure (à peu près) et assez proche. */
export function judge(strokes, target, refs) {
  const draw = rasterStrokes(strokes);
  if (!draw) return { ok: false, reason: "short", score: 0 };
  const mine = score(draw, refs[target]);
  let best = 0, bestAr = target;
  for (const [ar, m] of Object.entries(refs)) { if (ar === target) continue; const s = score(draw, m); if (s > best) { best = s; bestAr = ar; } }
  const ok = mine >= 0.5 && mine >= best - 0.03;
  return { ok, score: mine, confusedWith: ok ? null : best > mine ? bestAr : null };
}

// ── Partie navigateur : rendu de la forme de référence avec la police du Coran
let cache = null;
export async function loadRefs(letters) {
  if (cache) return cache;
  try { await Promise.race([document.fonts.load('100px "Amiri Quran"', letters.join("")), new Promise((r) => setTimeout(r, 2500))]); } catch { /* police système */ }
  const W = 200, c = document.createElement("canvas"); c.width = c.height = W;
  const ctx = c.getContext("2d", { willReadFrequently: true }), refs = {};
  for (const ar of letters) {
    ctx.clearRect(0, 0, W, W); ctx.fillStyle = "#000"; ctx.font = '130px "Amiri Quran","Scheherazade New",serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(ar, W / 2, W / 2);
    const d = ctx.getImageData(0, 0, W, W).data, a = new Uint8Array(W * W);
    for (let i = 0; i < W * W; i++) a[i] = d[i * 4 + 3] > 100 ? 1 : 0;
    refs[ar] = normalizeMask(a, W, W);
  }
  cache = refs; return refs;
}
