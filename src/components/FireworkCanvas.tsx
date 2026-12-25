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
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  color: string;
  size: number;
  gravity: number;
  drag: number;
  twinkle?: boolean;
  trail: Array<{ x: number; y: number }>;
}

interface Flash {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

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
  const baseSpeed = 3.6 * scale;

  const pushParticle = (
    vx: number,
    vy: number,
    opts?: Partial<Omit<Particle, "x" | "y" | "vx" | "vy" | "trail">>
  ) => {
    particles.push({
      x: cx,
      y: cy,
      vx,
      vy,
      alpha: 1,
      decay: opts?.decay ?? 0.012 + Math.random() * 0.008,
      color: opts?.color ?? (Math.random() < 0.35 ? palette.secondary : palette.primary),
      size: opts?.size ?? 1.8 + Math.random() * 1.4,
      gravity: opts?.gravity ?? 0.048,
      drag: opts?.drag ?? 0.968,
      twinkle: opts?.twinkle,
      trail: [],
    });
  };

  if (shape === "peony") {
    const count = 58;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.09;
      const speed = baseSpeed * (0.62 + Math.random() * 0.55);
      pushParticle(Math.cos(angle) * speed, Math.sin(angle) * speed);
    }
    // Soft inner core sparks
    for (let i = 0; i < 16; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = baseSpeed * (0.2 + Math.random() * 0.25);
      pushParticle(Math.cos(angle) * speed, Math.sin(angle) * speed, {
        color: palette.secondary,
        size: 1.5,
        decay: 0.022,
      });
    }
  } else if (shape === "starburst") {
    const points = 6;
    const rays = points * 2;
    for (let i = 0; i < rays; i += 1) {
      const angle = (Math.PI * 2 * i) / rays - Math.PI / 2;
      const isPeak = i % 2 === 0;
      const maxRay = isPeak ? baseSpeed * 1.38 : baseSpeed * 0.65;
      const steps = isPeak ? 8 : 5;
      for (let s = 1; s <= steps; s += 1) {
        const speed = (maxRay * s) / steps;
        pushParticle(
          Math.cos(angle) * speed + (Math.random() - 0.5) * 0.14,
          Math.sin(angle) * speed + (Math.random() - 0.5) * 0.14,
          {
            color: s === steps ? palette.secondary : palette.primary,
            size: s === steps ? 2.6 : 1.7,
            twinkle: s >= steps - 1,
            gravity: 0.028,
            decay: 0.011 + Math.random() * 0.006,
          }
        );
      }
    }
  } else if (shape === "willow") {
    const count = 46;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.12;
      const speed = baseSpeed * (0.45 + Math.random() * 0.72);
      pushParticle(Math.cos(angle) * speed, Math.sin(angle) * speed - 0.6, {
        gravity: 0.082,
        drag: 0.96,
        decay: 0.0085 + Math.random() * 0.005,
        size: 1.9,
        color: Math.random() < 0.55 ? palette.primary : "#FBE5A4",
        twinkle: true,
      });
    }
  } else if (shape === "ring") {
    const count = 42;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count;
      const speed = baseSpeed * 0.95;
      pushParticle(Math.cos(angle) * speed, Math.sin(angle) * speed * 0.88, {
        gravity: 0.022,
        drag: 0.962,
        decay: 0.012,
        size: 2.3,
        color: i % 2 === 0 ? palette.primary : palette.secondary,
      });
    }
    for (let i = 0; i < 12; i += 1) {
      const angle = (Math.PI * 2 * i) / 12;
      pushParticle(Math.cos(angle) * baseSpeed * 0.36, Math.sin(angle) * baseSpeed * 0.32, {
        color: palette.secondary,
        size: 1.6,
        decay: 0.02,
      });
    }
  } else if (shape === "heart") {
    const count = 52;
    for (let i = 0; i < count; i += 1) {
      const t = (Math.PI * 2 * i) / count;
      // Parametric heart curve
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
        drag: 0.962,
        decay: 0.011 + Math.random() * 0.004,
        size: 2.4,
        color: i % 3 === 0 ? palette.secondary : palette.primary,
        twinkle: i % 4 === 0,
      });
    }
  } else {
    // chrysanthemum — crisp double-layered bloom
    const outer = 40;
    const inner = 24;
    for (let i = 0; i < outer; i += 1) {
      const angle = (Math.PI * 2 * i) / outer;
      const speed = baseSpeed * (1.06 + Math.random() * 0.14);
      pushParticle(Math.cos(angle) * speed, Math.sin(angle) * speed, {
        gravity: 0.042,
        drag: 0.972,
        decay: 0.0105,
        size: 2.2,
        color: palette.primary,
        twinkle: i % 3 === 0,
      });
    }
    for (let i = 0; i < inner; i += 1) {
      const angle = (Math.PI * 2 * i) / inner + 0.13;
      const speed = baseSpeed * 0.56;
      pushParticle(Math.cos(angle) * speed, Math.sin(angle) * speed, {
        gravity: 0.036,
        drag: 0.965,
        decay: 0.014,
        size: 1.9,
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
}

export const FireworkCanvas = forwardRef<FireworkCanvasHandle, FireworkCanvasProps>(
  function FireworkCanvas({ className = "", ambient = false }, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const particlesRef = useRef<Particle[]>([]);
    const flashesRef = useRef<Flash[]>([]);
    const rafRef = useRef<number | null>(null);
    const sizeRef = useRef({ width: 0, height: 0 });
    const reducedMotion = usePrefersReducedMotion();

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

        // Draw expanding radial core flashes
        const nextFlashes: Flash[] = [];
        for (const f of flashesRef.current) {
          f.radius += (f.maxRadius - f.radius) * 0.22;
          f.alpha -= 0.045;
          if (f.alpha > 0.02) {
            const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius);
            grad.addColorStop(0, f.color);
            grad.addColorStop(1, "rgba(0,0,0,0)");
            ctx.save();
            ctx.globalAlpha = f.alpha;
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            nextFlashes.push(f);
          }
        }
        flashesRef.current = nextFlashes;

        // Draw particles with glowing tails
        const nextParticles: Particle[] = [];
        for (const p of particlesRef.current) {
          p.trail.push({ x: p.x, y: p.y });
          if (p.trail.length > 5) p.trail.shift();

          p.vx *= p.drag;
          p.vy = p.vy * p.drag + p.gravity;
          p.x += p.vx;
          p.y += p.vy;
          p.alpha -= p.decay;

          if (p.alpha <= 0.02) continue;

          const flicker = p.twinkle ? 0.65 + Math.random() * 0.35 : 1;
          ctx.save();
          if (p.trail.length > 1) {
            ctx.beginPath();
            ctx.moveTo(p.trail[0].x, p.trail[0].y);
            for (let i = 1; i < p.trail.length; i += 1) {
              ctx.lineTo(p.trail[i].x, p.trail[i].y);
            }
            ctx.strokeStyle = p.color;
            ctx.lineWidth = Math.max(0.8, p.size * 0.72);
            ctx.lineCap = "round";
            ctx.globalAlpha = Math.max(0, p.alpha * 0.48 * flicker);
            ctx.stroke();
          }

          ctx.globalAlpha = Math.max(0, p.alpha * flicker);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          nextParticles.push(p);
        }
        particlesRef.current = nextParticles;

        if (particlesRef.current.length > 0 || flashesRef.current.length > 0) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          ctx.clearRect(0, 0, width, height);
          rafRef.current = null;
        }
      };

      rafRef.current = requestAnimationFrame(tick);
    }, []);

    const launchBurst = useCallback(
      ({ x, y, color, shape, scale = 1 }: BurstOptions) => {
        if (reducedMotion) return;
        const { width, height } = sizeRef.current;
        if (width === 0 || height === 0) return;

        const cx = x * width;
        const cy = y * height;
        const palette = COLOR_MAP[color];

        flashesRef.current.push({
          x: cx,
          y: cy,
          radius: 6 * scale,
          maxRadius: 96 * scale,
          alpha: 0.7,
          color: palette.secondary,
        });

        const next = buildParticlesForShape(cx, cy, color, shape, scale);
        particlesRef.current.push(...next);
        startLoop();
      },
      [reducedMotion, startLoop]
    );

    const clear = useCallback(() => {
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
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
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
        { color: "gold", shape: "chrysanthemum" },
        { color: "cyan", shape: "starburst" },
        { color: "crimson", shape: "heart" },
        { color: "violet", shape: "ring" },
        { color: "amber", shape: "willow" },
        { color: "rose", shape: "peony" },
      ];
      let step = 0;

      const fire = () => {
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
      const timer = window.setInterval(fire, 2800);
      return () => {
        window.clearTimeout(initial);
        window.clearInterval(timer);
      };
    }, [ambient, reducedMotion, launchBurst]);

    return (
      <canvas
        ref={canvasRef}
        className={`pointer-events-none block h-full w-full ${className}`}
        aria-hidden="true"
      />
    );
  }
);
