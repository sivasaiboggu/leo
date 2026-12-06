"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { LAMP_CHAPTERS, lampChapterAt, lampStateAt, type LampState } from "@/lib/lamp-morph";

gsap.registerPlugin(ScrollTrigger);

/**
 * How Leo works, told while scrolling. One chalk orb lives in a sticky
 * frame and changes shape for each step: round for Ask, a flat quiet
 * disc that does not spin for Remember, faceted for Look up, then
 * still again for the closing line. The text moves in step with the
 * scroll. The orb is decorative; the words carry the meaning, so the
 * story reads fully even when WebGL is missing.
 */
export default function LampStory({
  scrollerRef,
}: {
  scrollerRef: RefObject<HTMLDivElement | null>;
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const routePathRef = useRef<SVGPathElement | null>(null);
  const [activeChapter, setActiveChapter] = useState(0);
  const [webglFailed, setWebglFailed] = useState(false);
  const [reduceMotion] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    const scroller = scrollerRef.current;
    if (!section || !canvas || !scroller) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let raf = 0;
    let running = false;
    let visible = true;
    let disposed = false;
    let state: LampState = lampStateAt(0);
    let rotation = 0;
    let time = 0;
    let last = performance.now();

    // One orb, morphed by scroll. Base positions are kept so every
    // frame rebuilds the shape from the same sphere.
    let mesh: THREE.Mesh | null = null;
    let geometry: THREE.IcosahedronGeometry | null = null;
    let material: THREE.MeshStandardMaterial | null = null;

    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      // The fallback disc takes the orb's place; the words still
      // carry the story. Deferred so the effect does not set state
      // while it runs.
      queueMicrotask(() => setWebglFailed(true));
      return () => {};
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0, 4.8);

    scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const key = new THREE.DirectionalLight(0xf2efe3, 1.1);
    key.position.set(2, 3, 4);
    scene.add(key);
    const lamp = new THREE.PointLight(0xd9a441, 12, 12);
    lamp.position.set(-1.6, 1.2, 2);
    scene.add(lamp);

    geometry = new THREE.IcosahedronGeometry(1, 4);
    const base = (geometry.attributes.position.array as Float32Array).slice();
    // Smooth bumps, not spikes: a low frequency function of the
    // vertex direction, so the faceted step reads as broad facets
    // rather than a pile of shards.
    const bumps = new Float32Array(base.length / 3);
    for (let i = 0; i < bumps.length; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const bz = base[i * 3 + 2];
      bumps[i] =
        Math.sin(bx * 2.1 + 1.7) * Math.sin(by * 1.9 + 0.6) * Math.sin(bz * 2.3 + 2.9);
    }
    material = new THREE.MeshStandardMaterial({
      color: 0xd9a441,
      emissive: 0x8a6210,
      emissiveIntensity: 0.45,
      roughness: 0.55,
      metalness: 0.05,
      flatShading: true,
    });
    mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const resize = () => {
      if (!renderer || !canvas) return;
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, w < 640 ? 1.5 : 2);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };

    const renderFrame = (dt: number) => {
      if (!renderer || !mesh || !geometry || !material) return;
      time += dt;
      // The orb breathes slowly, whatever shape it holds. The camera
      // moves with the story: close on Ask, pulled back on Remember,
      // closest on Look up, at rest on Yours.
      const breathe = 1 + Math.sin(time * 0.6) * 0.025;
      rotation += state.spin * dt * Math.PI * 2;
      mesh.rotation.y = rotation;
      mesh.rotation.x = 0.25;
      camera.position.z = state.camera;
      const positions = geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < bumps.length; i++) {
        const bx = base[i * 3];
        const by = base[i * 3 + 1];
        const bz = base[i * 3 + 2];
        const k = 1 + state.rough * bumps[i] * 0.16;
        positions.setXYZ(i, bx * k, by * k, bz * k);
      }
      positions.needsUpdate = true;
      geometry.computeVertexNormals();
      mesh.scale.set(breathe, breathe * state.squash, breathe);
      material.emissiveIntensity = 0.2 + state.warmth * 0.35;
      renderer.render(scene, camera);
    };

    const tick = (now: number) => {
      if (!running || disposed) return;
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      renderFrame(dt);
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

    // Reduced motion: one still frame, no loop, no scroll animation.
    // Every chapter stays readable, in order, at full opacity. The
    // route is fully drawn and the board panel stays lit.
    if (reduceMotion) {
      resize();
      renderFrame(0);
      const path = routePathRef.current;
      if (path) {
        const length = path.getTotalLength();
        path.style.strokeDasharray = String(length);
        path.style.strokeDashoffset = "0";
      }
      document.documentElement.style.setProperty("--dusk-clear", "1");
    } else {
      resize();
      start();
      // The route draws itself as the story scrolls, and the board
      // panel clears as the story comes in: the chalk parts and the
      // orb takes over. Scrolling back up draws the route back and
      // brings the board back.
      const path = routePathRef.current;
      let routeLength = 0;
      if (path) {
        routeLength = path.getTotalLength();
        path.style.strokeDasharray = String(routeLength);
        path.style.strokeDashoffset = String(routeLength);
      }
      document.documentElement.style.setProperty("--dusk-clear", "1");
      const trigger = ScrollTrigger.create({
        trigger: section,
        scroller,
        start: "top bottom",
        end: "bottom top",
        scrub: 0.6,
        onUpdate: (self) => {
          state = lampStateAt(self.progress);
          const chapter = lampChapterAt(self.progress);
          setActiveChapter((current) => (current === chapter ? current : chapter));
          if (path && routeLength > 0) {
            path.style.strokeDashoffset = String(routeLength * (1 - self.progress));
          }
          document.documentElement.style.setProperty(
            "--dusk-clear",
            String(1 - Math.min(1, self.progress * 5)),
          );
        },
      });
      const refresh = () => ScrollTrigger.refresh();
      window.addEventListener("load", refresh);
      if (document.fonts) {
        void document.fonts.ready.then(refresh);
      }
      const observer = new IntersectionObserver(
        (entries) => {
          visible = entries[0]?.isIntersecting ?? true;
          if (visible) start();
          else stop();
        },
        { threshold: 0 },
      );
      observer.observe(section);
      const onVisibility = () => {
        if (document.hidden) stop();
        else start();
      };
      document.addEventListener("visibilitychange", onVisibility);
      const ro = new ResizeObserver(resize);
      ro.observe(section);

      return () => {
        disposed = true;
        stop();
        trigger.kill();
        window.removeEventListener("load", refresh);
        observer.disconnect();
        ro.disconnect();
        document.removeEventListener("visibilitychange", onVisibility);
        document.documentElement.style.removeProperty("--dusk-clear");
        geometry?.dispose();
        material?.dispose();
        renderer?.dispose();
      };
    }

    return () => {
      disposed = true;
      stop();
      document.documentElement.style.removeProperty("--dusk-clear");
      geometry?.dispose();
      material?.dispose();
      renderer?.dispose();
    };
    // The story is built once per mount; the scroll container lives
    // for the whole welcome view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section ref={sectionRef} className="lamp-story">
      <h2 className="lamp-story-heading">How Leo works</h2>
      <div className="lamp-orb-wrap">
        {webglFailed ? (
          <div className="lamp-fallback" aria-hidden="true" />
        ) : (
          <canvas ref={canvasRef} aria-hidden="true" className="lamp-orb" />
        )}
      </div>
      <div className="lamp-chapters">
        <svg className="lamp-route" viewBox="0 0 16 100" preserveAspectRatio="none" aria-hidden="true">
          <path ref={routePathRef} className="lamp-route-path" d="M8 0 V100" />
        </svg>
        {LAMP_CHAPTERS.map((chapter, i) => (
          <span
            key={`dot-${chapter.id}`}
            aria-hidden="true"
            className={`lamp-route-dot${reduceMotion || i <= activeChapter ? " lit" : ""}`}
            style={{ top: `${(i + 0.5) * 25}%` }}
          />
        ))}
        {LAMP_CHAPTERS.map((chapter, i) => (
          <article
            key={chapter.id}
            className={`lamp-chapter${i === activeChapter || reduceMotion ? " active" : ""}`}
            aria-current={i === activeChapter ? "step" : undefined}
          >
            <div className="lamp-chapter-panel">
              <p className="lamp-chapter-number">Step {i + 1} of 4</p>
              <h3>{chapter.title}</h3>
              <p>{chapter.body}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
