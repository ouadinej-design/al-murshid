import { describe, it, expect } from "vitest";
import { G, normalizeMask, rasterStrokes, score, judge } from "../handwriting";

// Formes de référence simples (sans police) : trait vertical « alif » et cercle.
const W = 100;
const rect = (x0, y0, x1, y1) => { const a = new Uint8Array(W * W); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) a[y * W + x] = 1; return a; };
const ring = () => { const a = new Uint8Array(W * W); for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const d = Math.hypot(x - 50, y - 50); if (d > 30 && d < 40) a[y * W + x] = 1; } return a; };
const refs = { ا: normalizeMask(rect(46, 5, 54, 95), W, W), و: normalizeMask(ring(), W, W) };
const line = (a, b, n = 20) => Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);

describe("handwriting", () => {
  it("accepte un trait vertical pour alif, quelle que soit la taille", () => {
    expect(judge([line([300, 20], [303, 260])], "ا", refs).ok).toBe(true);
    expect(judge([line([10, 10], [11, 60])], "ا", refs).ok).toBe(true);
  });
  it("refuse un trait horizontal et un cercle pour alif", () => {
    expect(judge([line([10, 100], [200, 100])], "ا", refs).ok).toBe(false);
    const circle = Array.from({ length: 40 }, (_, i) => [100 + 60 * Math.cos((i / 40) * 6.283), 100 + 60 * Math.sin((i / 40) * 6.283)]);
    expect(judge([circle], "ا", refs).ok).toBe(false);
  });
  it("demande d'écrire quand le tracé est vide ou trop court", () => {
    expect(judge([], "ا", refs).reason).toBe("short");
    expect(judge([[[5, 5], [6, 6]]], "ا", refs).reason).toBe("short");
  });
  it("score un tracé identique à 1", () => {
    expect(rasterStrokes([line([0, 0], [0, 100])]).length).toBe(G * G);
    expect(score(refs["ا"], refs["ا"])).toBeCloseTo(1, 5);
  });
});
