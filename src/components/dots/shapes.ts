/**
 * The dot shapes. Each one is the same number of points in a box of roughly
 * -1.3..1.3, so any shape can turn into any other by moving every dot.
 */
export type ShapeId = "rack" | "helm" | "core" | "tower" | "at" | "chat" | "pad";

type P3 = [number, number, number];
const TAU = Math.PI * 2;

/** small seeded random, so a shape looks the same on every visit */
const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const make = (n: number, f: (i: number, R: () => number) => P3, seed: number) => {
  const R = rng(seed);
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) out.set(f(i, R), i * 3);
  return out;
};

/** seven servers in a rack: clean edges, a front of vents and lights, gaps between them */
const rack = (n: number) =>
  make(n, (_, R) => {
    const W = 0.8, D = 0.52, h = 0.23;
    const y0 = -1.18 + Math.floor(R() * 7) * 0.345;
    const s = R();
    const snap = (v: number, steps: number) => Math.round(v * steps) / steps;
    if (s < 0.42) {
      // the twelve edges of the box
      const side = R() < 0.5 ? -1 : 1;
      const e = R();
      if (e < 0.5) return [(snap(R(), 34) * 2 - 1) * W, y0 + (R() < 0.5 ? 0 : h), side * D];
      if (e < 0.8) return [side * W, y0 + (R() < 0.5 ? 0 : h), (snap(R(), 22) * 2 - 1) * D];
      return [side * W, y0 + snap(R(), 5) * h, (R() < 0.5 ? -1 : 1) * D];
    }
    if (s < 0.86) {
      // front and back panels: rows of vents, stopping short of the lights
      const x = -W + 0.12 + snap(R(), 20) * 1.08;
      return [x, y0 + 0.06 + Math.floor(R() * 3) * 0.055, R() < 0.7 ? D : -D];
    }
    if (s < 0.93) return [W - 0.2 + Math.floor(R() * 2) * 0.09, y0 + h / 2 + (R() - 0.5) * 0.03, D + 0.02];
    return [(snap(R(), 20) * 2 - 1) * W, y0 + h, (snap(R(), 12) * 2 - 1) * D];
  }, 1);

/** the Kubernetes wheel */
const helm = (n: number) =>
  make(n, (_, R) => {
    const s = R();
    if (s < 0.45) {
      const a = R() * TAU, b = R() * TAU, r = 0.9 + 0.11 * Math.cos(b);
      return [r * Math.cos(a), r * Math.sin(a), 0.11 * Math.sin(b)];
    }
    if (s < 0.88) {
      const a = (Math.floor(R() * 7) / 7) * TAU + Math.PI / 2;
      const r = 0.1 + R() * 1.18;
      const w = (R() - 0.5) * (r > 1 ? 0.17 : 0.09);
      return [r * Math.cos(a) - w * Math.sin(a), r * Math.sin(a) + w * Math.cos(a), (R() - 0.5) * 0.12];
    }
    const a = R() * TAU, r = 0.22 * Math.sqrt(R());
    return [r * Math.cos(a), r * Math.sin(a), (R() - 0.5) * 0.24];
  }, 2);

/** a core inside a folded shell: the AI chapter */
const core = (n: number) =>
  make(n, (i) => {
    const y = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.39996;
    const q = i % 4 === 0 ? 0.42 : 1.02 + 0.13 * Math.sin(((5 * a) % TAU) + y * 9) * Math.cos(y * 7);
    return [r * Math.cos(a) * q, y * q, r * Math.sin(a) * q];
  }, 3);

/** a tall stepped tower with three wings: Dubai */
const tower = (n: number) =>
  make(n, (_, R) => {
    const y = Math.pow(R(), 1.25);
    const step = Math.floor(y * 11) / 11;
    const w = y > 0.86 ? 0.022 : 0.5 * (1 - step) * (1 - step) + 0.05;
    const l = (Math.floor(R() * 3) / 3) * TAU;
    const d = R() * w, e = (R() - 0.5) * w * 0.42;
    return [d * Math.cos(l) - e * Math.sin(l), -1.25 + y * 2.6, d * Math.sin(l) + e * Math.cos(l)];
  }, 4);

/** fill a flat drawing with dots, a little thick */
const drawn = (n: number, seed: number, draw: (c: CanvasRenderingContext2D) => void) => {
  const S = 200;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#000";
  draw(c);
  const d = c.getImageData(0, 0, S, S).data;
  const on: number[] = [];
  for (let i = 0; i < S * S; i++) if (d[i * 4 + 3] > 120) on.push(i);
  if (!on.length) return core(n);
  return make(n, (_, R) => {
    const i = on[Math.floor(R() * on.length)];
    return [((i % S) + R() - 100) / 84, -(Math.floor(i / S) + R() - 100) / 84, (R() - 0.5) * 0.24];
  }, seed);
};

const at = (n: number) =>
  drawn(n, 5, (c) => {
    c.font = "700 190px Arial, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("@", 100, 100);
  });

/** two speech bubbles: office hours */
const chat = (n: number) =>
  drawn(n, 6, (c) => {
    c.beginPath();
    c.roundRect(8, 22, 128, 86, 24);
    c.moveTo(34, 96); c.lineTo(30, 136); c.lineTo(72, 104);
    c.fill();
    c.beginPath();
    c.roundRect(76, 118, 116, 58, 20);
    c.moveTo(150, 170); c.lineTo(172, 198); c.lineTo(174, 160);
    c.fill();
    c.globalCompositeOperation = "destination-out";
    [44, 72, 100].forEach((x) => { c.beginPath(); c.arc(x, 65, 8, 0, TAU); c.fill(); });
  });

/** a game controller */
const pad = (n: number) =>
  drawn(n, 7, (c) => {
    c.beginPath();
    c.roundRect(12, 58, 176, 78, 38);
    c.fill();
    c.beginPath(); c.ellipse(40, 124, 27, 42, 0.35, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(160, 124, 27, 42, -0.35, 0, TAU); c.fill();
    c.globalCompositeOperation = "destination-out";
    c.fillRect(38, 86, 38, 11); c.fillRect(51.5, 72.5, 11, 38);
    [[142, 78], [142, 106], [128, 92], [156, 92]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 7, 0, TAU); c.fill(); });
  });

const MAKERS: Record<ShapeId, (n: number) => Float32Array> = { rack, helm, core, tower, at, chat, pad };
const cache = new Map<string, Float32Array>();

export const shape = (id: ShapeId, n: number) => {
  const key = `${id}:${n}`;
  if (!cache.has(key)) cache.set(key, MAKERS[id](n));
  return cache.get(key)!;
};
