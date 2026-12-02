/**
 * The lamp orb's shape across the "How Leo works" scroll story. One
 * persistent orb, four states, interpolated by scroll progress. Pure
 * functions so the mapping can be tested without WebGL.
 */

export interface LampState {
  /** Vertex displacement 0 (smooth sphere) to 1 (faceted spikes). */
  rough: number;
  /** Vertical squash: 1 is round, lower is a flat disc. */
  squash: number;
  /** Turns per second. 0 means the orb sits still. */
  spin: number;
  /** Warmth 0 to 1: how strong the amber reads. */
  warmth: number;
  /** Camera distance: closer reads nearer, further reads quieter. */
  camera: number;
}

export const LAMP_CHAPTERS = [
  {
    id: "ask",
    title: "Ask",
    body: "Write what is on your mind. A short question works, and so does a long one.",
  },
  {
    id: "remember",
    title: "Remember",
    body: "Tell Leo a fact once, and it keeps it for later chats. You can see every saved fact and delete any of them.",
  },
  {
    id: "lookup",
    title: "Look up",
    body: "When a question needs current information, Leo searches the web and answers with the result in hand.",
  },
  {
    id: "yours",
    title: "Yours",
    body: "Your chats stay on your machine. Leo runs there, and the lamp stays on for you alone.",
  },
] as const;

/**
 * The orb's state at each chapter stop. Ask is a round lamp glow that
 * turns slowly, camera close. Remember is a flat quiet disc that does
 * not spin at all, camera pulled back so the step reads calm and easy
 * to read. Look up is faceted and turns slowly again, camera closest.
 * Yours settles back to a still round glow, camera at rest.
 */
export const LAMP_STOPS: LampState[] = [
  { rough: 0, squash: 1, spin: 0.05, warmth: 0.9, camera: 4.8 },
  { rough: 0.08, squash: 0.22, spin: 0, warmth: 0.55, camera: 6.4 },
  { rough: 0.85, squash: 1, spin: 0.06, warmth: 0.8, camera: 4.3 },
  { rough: 0, squash: 1, spin: 0, warmth: 0.7, camera: 5.6 },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Leo's one ease-out curve, cubic-bezier(0.22, 1, 0.36, 1), solved
 * for the progress value. Every motion in the product uses this
 * curve and no other.
 */
function cubicBezierEase(t: number): number {
  const x1 = 0.22;
  const y1 = 1;
  const x2 = 0.36;
  const y2 = 1;
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (u: number) => ((ax * u + bx) * u + cx) * u;
  const sampleY = (u: number) => ((ay * u + by) * u + cy) * u;
  const sampleDX = (u: number) => (3 * ax * u + 2 * bx) * u + cx;
  let u = t;
  for (let i = 0; i < 6; i++) {
    const err = sampleX(u) - t;
    if (Math.abs(err) < 0.0001) break;
    const d = sampleDX(u);
    if (Math.abs(d) < 0.0001) break;
    u -= err / d;
  }
  return sampleY(Math.min(1, Math.max(0, u)));
}

/**
 * Interpolate the orb state for scroll progress 0 to 1 across the
 * whole story. Progress is clamped, so scrolling past either end
 * holds the nearest state.
 */
export function lampStateAt(progress: number): LampState {
  const p = Math.min(1, Math.max(0, progress));
  const stops = LAMP_STOPS.length;
  const scaled = p * (stops - 1);
  const i = Math.min(stops - 2, Math.floor(scaled));
  const t = cubicBezierEase(scaled - i);
  const a = LAMP_STOPS[i];
  const b = LAMP_STOPS[i + 1];
  return {
    rough: lerp(a.rough, b.rough, t),
    squash: lerp(a.squash, b.squash, t),
    spin: lerp(a.spin, b.spin, t),
    warmth: lerp(a.warmth, b.warmth, t),
    camera: lerp(a.camera, b.camera, t),
  };
}

/** Which chapter the reader is in at this progress, for the text. */
export function lampChapterAt(progress: number): number {
  const p = Math.min(1, Math.max(0, progress));
  return Math.min(LAMP_CHAPTERS.length - 1, Math.floor(p * LAMP_CHAPTERS.length));
}
