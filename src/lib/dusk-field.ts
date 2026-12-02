/**
 * Lamplight dust: the seeded generative field behind Leo's welcome
 * view. Thin lines traced along a flow field, like dust drifting in
 * lamplight. Pure functions only, so the same seed always draws the
 * same evening and the result can be tested without a canvas.
 */

/** Small seeded random generator (mulberry32). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A tiny value-noise field, seeded so the same seed draws the same field. */
export function makeNoise2D(seed: number): (x: number, y: number) => number {
  const rand = mulberry32(seed);
  const perm = new Uint8Array(512);
  const base = new Uint8Array(256);
  for (let i = 0; i < 256; i++) base[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = base[i];
    base[i] = base[j];
    base[j] = tmp;
  }
  for (let i = 0; i < 512; i++) perm[i] = base[i & 255];

  const fade = (t: number) => t * t * (3 - 2 * t);
  const grad = (h: number, x: number, y: number) => {
    switch (h & 3) {
      case 0:
        return x + y;
      case 1:
        return -x + y;
      case 2:
        return x - y;
      default:
        return -x - y;
    }
  };

  return (x: number, y: number) => {
    const xi = Math.floor(x) & 255;
    const yi = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = fade(xf);
    const v = fade(yf);
    const aa = grad(perm[perm[xi] + yi], xf, yf);
    const ba = grad(perm[perm[xi + 1] + yi], xf - 1, yf);
    const ab = grad(perm[perm[xi] + yi + 1], xf, yf - 1);
    const bb = grad(perm[perm[xi + 1] + yi + 1], xf - 1, yf - 1);
    const x1 = aa + (ba - aa) * u;
    const x2 = ab + (bb - ab) * u;
    return (x1 + (x2 - x1) * v) / 2;
  };
}

export interface DuskLine {
  /** Points along the line, in canvas pixels. */
  points: Array<{ x: number; y: number }>;
  /** Warmth 0 to 1: 1 is close to the lamp side, drawn warmer. */
  warmth: number;
}

export interface DuskFieldOptions {
  seed: number;
  /** How many lines to trace. */
  lines: number;
  width: number;
  height: number;
  /** Steps per line. */
  steps?: number;
  /** Pixels per step. */
  stepSize?: number;
  /** How sharply the field turns, in radians of noise range. */
  twist?: number;
  /** Noise scale: smaller means broader, slower turns. */
  scale?: number;
}

/**
 * Trace the lines for one evening. Deterministic: the same options
 * always return the same lines, in the same order.
 */
export function generateDuskLines(options: DuskFieldOptions): DuskLine[] {
  const { seed, lines, width, height } = options;
  const steps = options.steps ?? 42;
  const stepSize = options.stepSize ?? 7;
  const twist = options.twist ?? Math.PI * 1.6;
  const scale = options.scale ?? 0.0032;
  if (lines <= 0 || width <= 0 || height <= 0) return [];
  const rand = mulberry32(seed);
  const noise = makeNoise2D(seed ^ 0x9e3779b9);
  // The lamp hangs on the left of the welcome view, so warmth fades
  // from left to right across the canvas.
  const lampX = width * 0.18;
  const lampY = height * 0.42;
  const maxDist = Math.hypot(width, height);
  const out: DuskLine[] = [];
  for (let i = 0; i < lines; i++) {
    let x = rand() * width;
    let y = rand() * height;
    const points: Array<{ x: number; y: number }> = [{ x, y }];
    for (let s = 0; s < steps; s++) {
      const angle = noise(x * scale, y * scale) * twist + Math.PI * 0.08;
      x += Math.cos(angle) * stepSize;
      y += Math.sin(angle) * stepSize * 0.6;
      if (x < -20 || x > width + 20 || y < -20 || y > height + 20) break;
      points.push({ x, y });
    }
    if (points.length < 4) continue;
    const dist = Math.hypot(points[0].x - lampX, points[0].y - lampY);
    out.push({ points, warmth: Math.max(0, 1 - dist / maxDist) });
  }
  return out;
}

/** The evening on the welcome view. Chosen after looking at seeds. */
export const LEO_DUSK_SEED = 20261202;

/** Line counts: fewer on small screens so phones stay smooth. */
export const DUSK_LINES_DESKTOP = 130;
export const DUSK_LINES_MOBILE = 48;
