"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  DUSK_LINES_DESKTOP,
  DUSK_LINES_MOBILE,
  LEO_DUSK_SEED,
  generateDuskLines,
  type DuskLine,
} from "@/lib/dusk-field";

type DuskColor = "amber" | "ink" | "soft";

const DUSK_COLORS: Record<DuskColor, { light: string; dark: string; label: string }> = {
  amber: { light: "#A85B12", dark: "#E0A458", label: "Lamplight amber" },
  ink: { light: "#23211D", dark: "#F2EBDF", label: "Desk ink" },
  soft: { light: "#E0A458", dark: "#E5B160", label: "Soft lamplight" },
};

function readInitialSeed(): number {
  if (typeof window === "undefined") return LEO_DUSK_SEED;
  const fromUrl = new URLSearchParams(window.location.search).get("dusk");
  const parsed = fromUrl ? Number.parseInt(fromUrl, 10) : Number.NaN;
  if (Number.isFinite(parsed)) return parsed;
  try {
    const stored = window.localStorage.getItem("leo-dusk-seed");
    const saved = stored ? Number.parseInt(stored, 10) : Number.NaN;
    if (Number.isFinite(saved)) return saved;
  } catch {
    // A stored seed is a nice extra, never a blocker.
  }
  return LEO_DUSK_SEED;
}

function isDark(): boolean {
  return typeof document !== "undefined" && document.documentElement.classList.contains("dark");
}

/**
 * Lamplight dust: the seeded generative field behind the welcome
 * view. Thin amber lines drift like dust in lamplight. The same seed
 * always draws the same evening. The canvas is decorative only, so it
 * carries no text and is hidden from assistive tech.
 */
export default function DuskField({ controls = true }: { controls?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [seed, setSeed] = useState<number>(readInitialSeed);
  const [speed, setSpeed] = useState(1);
  const [lines, setLines] = useState<number | null>(null);
  const [color, setColor] = useState<DuskColor>("amber");
  const [jump, setJump] = useState("");
  const stateRef = useRef({ seed, speed, lines, color });
  useEffect(() => {
    stateRef.current = { seed, speed, lines, color };
  }, [seed, speed, lines, color]);

  const draw = useCallback((field: DuskLine[], drift: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);
    const { light, dark } = DUSK_COLORS[stateRef.current.color];
    const base = isDark() ? dark : light;
    ctx.lineWidth = 1;
    for (let i = 0; i < field.length; i++) {
      const line = field[i];
      const alpha = 0.05 + line.warmth * 0.09;
      ctx.strokeStyle = base;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      // The whole evening drifts a few pixels side to side, slowly,
      // so the dust feels alive without ever catching the eye.
      const dx = Math.sin(drift + i * 0.35) * 2.5;
      ctx.moveTo(line.points[0].x + dx, line.points[0].y);
      for (let p = 1; p < line.points.length; p++) {
        ctx.lineTo(line.points[p].x + dx, line.points[p].y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;
    let field: DuskLine[] = [];
    let raf = 0;
    let running = false;
    let visible = true;
    let last = 0;
    let drift = 0;

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const resize = () => {
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count =
        stateRef.current.lines ?? (w < 640 ? DUSK_LINES_MOBILE : DUSK_LINES_DESKTOP);
      field = generateDuskLines({ seed: stateRef.current.seed, lines: count, width: w, height: h });
      draw(field, drift);
    };

    const tick = (now: number) => {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      drift += dt * 0.12 * stateRef.current.speed;
      draw(field, drift);
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (running || reduceMotion || !visible || document.hidden) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
        if (visible) start();
        else stop();
      },
      { threshold: 0 },
    );
    observer.observe(canvas);

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const ro = new ResizeObserver(resize);
    ro.observe(parent);
    resize();
    start();

    return () => {
      stop();
      observer.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [draw]);

  // A new seed, speed or line count redraws the evening at once.
  useEffect(() => {
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;
    const rect = parent.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));
    const count = lines ?? (w < 640 ? DUSK_LINES_MOBILE : DUSK_LINES_DESKTOP);
    const field = generateDuskLines({ seed, lines: count, width: w, height: h });
    draw(field, 0);
    try {
      window.localStorage.setItem("leo-dusk-seed", String(seed));
    } catch {
      // The seed still works for this visit.
    }
  }, [seed, speed, lines, color, draw]);

  const jumpToSeed = () => {
    const parsed = Number.parseInt(jump, 10);
    if (Number.isFinite(parsed)) setSeed(parsed);
  };

  return (
    <>
      <canvas ref={canvasRef} aria-hidden="true" className="dusk-canvas" />
      {controls && (
      <details className="dusk-controls">
        <summary>Change the light</summary>
        <div className="dusk-controls-body">
          <p className="dusk-seed-line">
            Evening{" "}
            <span className="dusk-seed-number" suppressHydrationWarning>
              {seed}
            </span>
          </p>
          <div className="dusk-row">
            <button type="button" className="dusk-button" onClick={() => setSeed((s) => s - 1)}>
              Previous evening
            </button>
            <button type="button" className="dusk-button" onClick={() => setSeed((s) => s + 1)}>
              Next evening
            </button>
            <button
              type="button"
              className="dusk-button"
              onClick={() => setSeed(Math.floor(Math.random() * 100000))}
            >
              Surprise me
            </button>
          </div>
          <label className="dusk-field">
            <span>Go to evening</span>
            <span className="dusk-jump">
              <input
                type="number"
                inputMode="numeric"
                value={jump}
                onChange={(e) => setJump(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") jumpToSeed();
                }}
                aria-label="Evening number"
              />
              <button type="button" className="dusk-button" onClick={jumpToSeed}>
                Go
              </button>
            </span>
          </label>
          <label className="dusk-field">
            <span>
              Drift speed <span className="dusk-value">{speed.toFixed(1)}</span>
            </span>
            <input
              type="range"
              min={0}
              max={2}
              step={0.1}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              aria-label="Drift speed"
            />
          </label>
          <label className="dusk-field">
            <span>
              Lines{" "}
              <span className="dusk-value">
                {lines ?? "as fits the screen"}
              </span>
            </span>
            <input
              type="range"
              min={24}
              max={240}
              step={12}
              value={lines ?? DUSK_LINES_DESKTOP}
              onChange={(e) => setLines(Number(e.target.value))}
              aria-label="Line count"
            />
          </label>
          <label className="dusk-field">
            <span>Color</span>
            <select
              value={color}
              onChange={(e) => setColor(e.target.value as DuskColor)}
              aria-label="Line color"
            >
              {(Object.keys(DUSK_COLORS) as DuskColor[]).map((key) => (
                <option key={key} value={key}>
                  {DUSK_COLORS[key].label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="dusk-button"
            onClick={() => {
              setSeed(LEO_DUSK_SEED);
              setSpeed(1);
              setLines(null);
              setColor("amber");
              setJump("");
            }}
          >
            Back to the usual evening
          </button>
        </div>
      </details>
      )}
    </>
  );
}
