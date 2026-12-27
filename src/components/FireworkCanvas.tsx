"use client";

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { COLOR_MAP } from "@/lib/constants";
import type { FireworkColor, FireworkShape } from "@/lib/types";

export interface BurstOptions {
  /** Normalized 0..1 coordinates inside the canvas. */
  x: number;
  y: number;
  color: FireworkColor;
  shape: FireworkShape;
  scale?: number;
}

export interface FireworkCanvasHandle {
  launchBurst: (opts: BurstOptions) => void;
  clear: () => void;
}

interface Particle {
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  color: string;
  size: number;
  gravity: number;
  drag: number;
}

interface RisingRocket {
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  targetY: number;
  color: FireworkColor;
  shape: FireworkShape;
  scale: number;
}

interface Flash {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

const MAX_PARTICLES = 150;

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, []);

  return reduced;
}

function buildParticlesForShape(
  cx: number,
  cy: number,
  color: FireworkColor,
  shape: FireworkShape,
  scale = 1
): Particle[] {
  const palette = COLOR_MAP[color];
  const particles: Particle[] = [];
  const baseSpeed = 3.5 * scale;

  const pushParticle = (
    vx: number,
    vy: number,
    opts?: Partial<Omit<Particle, "x" | "y" | "px" | "py" | "vx" | "vy">>
  ) => {
    particles.push({
      x: cx,
      y: cy,
      px: cx,
      py: cy,
      vx,
      vy,
      alpha: 1,
      decay: opts?.decay ?? 0.014 + Math.random() * 0.008,
      color: opts?.color ?? (Math.random() < 0.38 ? palette.secondary : palette.primary),
      size: opts?.size ?? 1.8 + Math.random() * 1.1,
      gravity: opts?.gravity ?? 0.044,
      drag: opts?.drag ?? 0.966,
    });
  };

  if (shape === "peony") {
    const count = 28;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.1;
      const speed = baseSpeed * (0.62 + Math.random() * 0.5);
      pushParticle(Math.cos(angle) * speed, Math.sin(angle) * speed);
    }
    for (let i = 0; i < 8; i += 1) {
      const angle = (Math.PI * 2 * i) / 8;
      pushParticle(Math.cos(angle) * baseSpeed * 0.32, Math.sin(angle) * baseSpeed * 0.32, {
        color: palette.secondary,
        size: 1.5,
        decay: 0.022,
      });
    }
  } else if (shape === "starburst") {
    const rays = 10;
    for (let i = 0; i < rays; i += 1) {
      const angle = (Math.PI * 2 * i) / rays - Math.PI / 2;
      const isPeak = i % 2 === 0;
      const maxRay = isPeak ? baseSpeed * 1.38 : baseSpeed * 0.65;
      const steps = isPeak ? 4 : 3;
      for (let s = 1; s <= steps; s += 1) {
        const speed = (maxRay * s) / steps;
        pushParticle(Math.cos(angle) * speed, Math.sin(angle) * speed, {
          color: s === steps ? palette.secondary : palette.primary,
          size: s === steps ? 2.4 : 1.7,
          gravity: 0.026,
          decay: 0.014 + Math.random() * 0.005,
        });
      }
    }
  } else if (shape === "willow") {
    const count = 28;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.12;
      const speed = baseSpeed * (0.45 + Math.random() * 0.72);
      pushParticle(Math.cos(angle) * speed, Math.sin(angle) * speed - 0.55, {
        gravity: 0.068,
        drag: 0.962,
        decay: 0.0105 + Math.random() * 0.004,
        size: 1.9,
        color: i % 2 === 0 ? palette.primary : "#FBE5A4",
      });
    }
  } else if (shape === "ring") {
    const count = 24;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count;
      const speed = baseSpeed * 0.95;
      pushParticle(Math.cos(angle) * speed, Math.sin(angle) * speed * 0.88, {
        gravity: 0.022,
        drag: 0.964,
        decay: 0.014,
        size: 2.2,
        color: i % 2 === 0 ? palette.primary : palette.secondary,
      });
    }
  } else if (shape === "heart") {
    const count = 28;
    for (let i = 0; i < count; i += 1) {
      const t = (Math.PI * 2 * i) / count;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(
        13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t)
      );
      const norm = 0.068 * baseSpeed;
      pushParticle(hx * norm, hy * norm, {
        gravity: 0.018,
        drag: 0.964,
        decay: 0.014 + Math.random() * 0.004,
        size: 2.3,
        color: i % 3 === 0 ? palette.secondary : palette.primary,
      });
    }
  } else {
    // chrysanthemum — crisp double-layered bloom
    const outer = 24;
    const inner = 12;
    for (let i = 0; i < outer; i += 1) {
      const angle = (Math.PI * 2 * i) / outer;
      const speed = baseSpeed * (1.04 + Math.random() * 0.14);
      pushParticle(Math.cos(angle) * speed, Math.sin(angle) * speed, {
        gravity: 0.038,
        drag: 0.97,
        decay: 0.0125,
        size: 2.1,
        color: palette.primary,
      });
    }
    for (let i = 0; i < inner; i += 1) {
      const angle = (Math.PI * 2 * i) / inner + 0.15;
      pushParticle(Math.cos(angle) * baseSpeed * 0.56, Math.sin(angle) * baseSpeed * 0.56, {
        gravity: 0.034,
        drag: 0.965,
        decay: 0.016,
        size: 1.85,
        color: palette.secondary,
      });
    }
  }

  return particles;
}

interface FireworkCanvasProps {
  className?: string;
  /** Automatically triggers gentle ambient bursts (e.g. on landing hero). */
  ambient?: boolean;
  /**
   * "ambient" bursts gently across the canvas;
   * "flanks" launches lightweight rising rockets alternating on the left and right sides.
   */
  showMode?: "ambient" | "flanks";
}

export const FireworkCanvas = forwardRef<FireworkCanvasHandle, FireworkCanvasProps>(
  function FireworkCanvas({ className = "", ambient = false, showMode = "ambient" }, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const particlesRef = useRef<Particle[]>([]);
    const rocketsRef = useRef<RisingRocket[]>([]);
    const flashesRef = useRef<Flash[]>([]);
    const rafRef = useRef<number | null>(null);
    const sizeRef = useRef({ width: 0, height: 0 });
    const reducedMotion = usePrefersReducedMotion();

    const triggerInternalBurst = useCallback(
      (cx: number, cy: number, color: FireworkColor, shape: FireworkShape, scale = 1) => {
        const palette = COLOR_MAP[color];
        if (flashesRef.current.length >= 3) {
          flashesRef.current.shift();
        }
        flashesRef.current.push({
          x: cx,
          y: cy,
          radius: 10 * scale,
          maxRadius: 88 * scale,
          alpha: 0.45,
          color: palette.secondary,
        });
        const next = buildParticlesForShape(cx, cy, color, shape, scale);
        const combined = particlesRef.current;
        if (combined.length + next.length > MAX_PARTICLES) {
          combined.splice(0, combined.length + next.length - MAX_PARTICLES);
        }
        combined.push(...next);
      },
      []
    );

    const startLoop = useCallback(() => {
      if (rafRef.current !== null) return;

      const tick = () => {
        const canvas = canvasRef.current;
        if (!canvas) {
          rafRef.current = null;
          return;
        }
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          rafRef.current = null;
          return;
        }

        const { width, height } = sizeRef.current;
        ctx.clearRect(0, 0, width, height);

        // Rising shooting rockets (lightweight single-segment comet streak)
        const rockets = rocketsRef.current;
        let writeR = 0;
        ctx.lineCap = "round";
        for (let i = 0; i < rockets.length; i += 1) {
          const r = rockets[i];
          r.px = r.x;
          r.py = r.y;
          r.x += r.vx;
          r.y += r.vy;
          r.vy += 0.1;

          if (r.y <= r.targetY || r.vy >= -0.6) {
            triggerInternalBurst(r.x, r.y, r.color, r.shape, r.scale);
            continue;
          }

          const palette = COLOR_MAP[r.color];
          ctx.globalAlpha = 0.72;
          ctx.strokeStyle = palette.primary;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(r.px - r.vx * 3.5, r.py - r.vy * 3.5);
          ctx.lineTo(r.x, r.y);
          ctx.stroke();

          ctx.globalAlpha = 1;
          ctx.fillStyle = "#FFFBEB";
          ctx.beginPath();
          ctx.arc(r.x, r.y, 2, 0, Math.PI * 2);
          ctx.fill();

          rockets[writeR] = r;
          writeR += 1;
        }
        rockets.length = writeR;

        // Lightweight soft burst flashes (simple translucent circle, no gradient allocation per frame)
        const flashes = flashesRef.current;
        let writeF = 0;
        for (let i = 0; i < flashes.length; i += 1) {
          const f = flashes[i];
          f.radius += (f.maxRadius - f.radius) * 0.22;
          f.alpha -= 0.05;
          if (f.alpha > 0.02) {
            ctx.globalAlpha = f.alpha * 0.35;
            ctx.fillStyle = f.color;
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
            ctx.fill();
            flashes[writeF] = f;
            writeF += 1;
          }
        }
        flashes.length = writeF;

        // Fast zero-save/restore particle loop with short streak tails
        const particles = particlesRef.current;
        let writeP = 0;
        for (let i = 0; i < particles.length; i += 1) {
          const p = particles[i];
          p.px = p.x;
          p.py = p.y;
          p.vx *= p.drag;
          p.vy = p.vy * p.drag + p.gravity;
          p.x += p.vx;
          p.y += p.vy;
          p.alpha -= p.decay;

          if (p.alpha <= 0.02) continue;

          ctx.globalAlpha = p.alpha * 0.45;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size * 0.8;
          ctx.beginPath();
          ctx.moveTo(p.px - p.vx * 1.4, p.py - p.vy * 1.4);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();

          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();

          particles[writeP] = p;
          writeP += 1;
        }
        particles.length = writeP;
        ctx.globalAlpha = 1;

        if (rockets.length > 0 || particles.length > 0 || flashes.length > 0) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          ctx.clearRect(0, 0, width, height);
          rafRef.current = null;
        }
      };

      rafRef.current = requestAnimationFrame(tick);
    }, [triggerInternalBurst]);

    const launchBurst = useCallback(
      ({ x, y, color, shape, scale = 1 }: BurstOptions) => {
        if (reducedMotion) return;
        const { width, height } = sizeRef.current;
        if (width === 0 || height === 0) return;
        triggerInternalBurst(x * width, y * height, color, shape, scale);
        startLoop();
      },
      [reducedMotion, startLoop, triggerInternalBurst]
    );

    const launchRocket = useCallback(
      (side: "left" | "right", color: FireworkColor, shape: FireworkShape, scale = 1) => {
        if (reducedMotion || document.visibilityState === "hidden") return;
        const { width, height } = sizeRef.current;
        if (width === 0 || height === 0) return;

        // Avoid stacking too many simultaneous rockets
        if (rocketsRef.current.length >= 2) return;

        const isMobile = width < 640;
        const minX = side === "left" ? (isMobile ? 0.09 : 0.08) : (isMobile ? 0.72 : 0.76);
        const maxX = side === "left" ? (isMobile ? 0.27 : 0.24) : (isMobile ? 0.91 : 0.92);
        const targetXRatio = minX + Math.random() * (maxX - minX);
        const startX = targetXRatio * width + (side === "left" ? 14 : -14);
        const startY = height * 0.85;
        const targetY = height * (0.22 + Math.random() * 0.22);
        const dist = Math.max(120, startY - targetY);
        const vy = -Math.sqrt(2 * 0.1 * dist) * 1.02;
        const vx = (targetXRatio * width - startX) / Math.max(16, Math.abs(vy) / 0.1);

        rocketsRef.current.push({
          x: startX,
          y: startY,
          px: startX,
          py: startY,
          vx,
          vy,
          targetY,
          color,
          shape,
          scale: isMobile ? scale * 0.72 : scale,
        });
        startLoop();
      },
      [reducedMotion, startLoop]
    );

    const clear = useCallback(() => {
      rocketsRef.current = [];
      particlesRef.current = [];
      flashesRef.current = [];
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        ctx?.clearRect(0, 0, sizeRef.current.width, sizeRef.current.height);
      }
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    }, []);

    useImperativeHandle(ref, () => ({ launchBurst, clear }), [launchBurst, clear]);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const resize = () => {
        const parent = canvas.parentElement;
        if (!parent) return;
        const rect = parent.getBoundingClientRect();
        const prev = sizeRef.current;
        // Skip tiny vertical resizes triggered by mobile browser URL bars collapsing/expanding
        // so the canvas bitmap does not clear or flicker mid-scroll.
        if (
          prev.width > 0 &&
          Math.abs(rect.width - prev.width) < 2 &&
          Math.abs(rect.height - prev.height) < 100
        ) {
          return;
        }
        // Cap DPR at 1.5 for crisp visuals with much lower GPU fill cost
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        sizeRef.current = { width: rect.width, height: rect.height };
        canvas.width = Math.max(1, Math.floor(rect.width * dpr));
        canvas.height = Math.max(1, Math.floor(rect.height * dpr));
        const ctx = canvas.getContext("2d");
        ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      };

      resize();
      const ro = new ResizeObserver(resize);
      if (canvas.parentElement) ro.observe(canvas.parentElement);

      return () => {
        ro.disconnect();
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      };
    }, []);

    useEffect(() => {
      if (!ambient || reducedMotion) return;

      const palette: Array<{ color: FireworkColor; shape: FireworkShape }> = [
        { color: "cyan", shape: "chrysanthemum" },
        { color: "gold", shape: "willow" },
        { color: "violet", shape: "peony" },
        { color: "silver", shape: "starburst" },
        { color: "rose", shape: "ring" },
        { color: "cyan", shape: "starburst" },
      ];

      if (showMode === "flanks") {
        // Lightweight alternating rhythm: 1 rocket at a time, smooth & lag-free
        let step = 0;
        const fireNext = () => {
          const side: "left" | "right" = step % 2 === 0 ? "left" : "right";
          const pick = palette[step % palette.length];
          step += 1;
          launchRocket(side, pick.color, pick.shape, 0.92);
        };

        const t1 = window.setTimeout(fireNext, 250);
        const timer = window.setInterval(fireNext, 2900);
        return () => {
          window.clearTimeout(t1);
          window.clearInterval(timer);
        };
      }

      let step = 0;
      const fire = () => {
        if (document.visibilityState === "hidden") return;
        const pick = palette[step % palette.length];
        step += 1;
        launchBurst({
          x: 0.2 + ((step * 0.27) % 0.6),
          y: 0.16 + ((step * 0.13) % 0.26),
          color: pick.color,
          shape: pick.shape,
          scale: 0.78,
        });
      };

      const initial = window.setTimeout(fire, 450);
      const timer = window.setInterval(fire, 3000);
      return () => {
        window.clearTimeout(initial);
        window.clearInterval(timer);
      };
    }, [ambient, showMode, reducedMotion, launchBurst, launchRocket]);

    return (
      <canvas
        ref={canvasRef}
        className={`pointer-events-none block h-full w-full ${className}`}
        aria-hidden="true"
      />
    );
  }
);
