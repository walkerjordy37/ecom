"use client";

import { useEffect, useRef } from "react";

interface ParticleFieldProps {
  /** Renvoie la progression 0→1 du Hero (mise à jour par GSAP à chaque scroll). */
  getProgress: () => number;
}

interface Particle {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  r: number;
  size: number;
  phase: number;
  speed: number;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function easeInOut(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Points cibles : silhouette de l'interface (contour + grille de produits). */
function buildGlyph(count: number, rand: () => number): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  const cx = 0.7;
  const cy = 0.5;
  const w = 0.26;
  const h = 0.5;
  const outline = Math.floor(count * 0.6);
  const perimeter = 2 * (w + h);

  for (let i = 0; i < outline; i++) {
    const d = (i / outline) * perimeter;
    if (d < w) {
      pts.push({ x: cx - w / 2 + d, y: cy - h / 2 });
    } else if (d < w + h) {
      pts.push({ x: cx + w / 2, y: cy - h / 2 + (d - w) });
    } else if (d < 2 * w + h) {
      pts.push({ x: cx + w / 2 - (d - w - h), y: cy + h / 2 });
    } else {
      pts.push({ x: cx - w / 2, y: cy + h / 2 - (d - 2 * w - h) });
    }
  }

  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      pts.push({ x: cx - w / 2 + (w * (col + 0.5)) / 3, y: cy - h / 2 + (h * (row + 0.6)) / 2 });
    }
  }

  while (pts.length < count) {
    pts.push({ x: cx + (rand() - 0.5) * w * 0.7, y: cy + (rand() - 0.5) * h * 0.7 });
  }
  return pts;
}

/**
 * Couche « la matière devient pixels » :
 * 1) Dissolution — les produits se dispersent en particules dorées (0.24 → 0.42).
 * 2) Assemblage — les particules convergent et forment l'interface (0.42 → 0.66).
 * 3) Réseau — les liens se tissent entre particules avant l'arrivée du réseau.
 * Canvas GPU-friendly : composition additive, DPR plafonné, pause hors écran.
 */
export default function ParticleField({ getProgress }: ParticleFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;
    let running = true;

    const rand = mulberry32(20260731);
    const count = window.innerWidth < 768 ? 60 : 130;
    const glyph = buildGlyph(count, rand);
    const particles: Particle[] = Array.from({ length: count }, (_, i) => ({
      sx: rand(),
      sy: rand(),
      tx: glyph[i].x,
      ty: glyph[i].y,
      r: rand() * Math.PI * 2,
      size: 1 + rand() * 1.8,
      phase: rand() * Math.PI * 2,
      speed: 0.6 + rand() * 0.8,
    }));

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      width = parent.clientWidth;
      height = parent.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    let raf = 0;
    const draw = (time: number) => {
      // La boucle s'arrête vraiment hors écran : aucun gâchis de CPU.
      if (!running || width === 0 || height === 0) {
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(draw);
      const p = getProgress();

      ctx.clearRect(0, 0, width, height);

      // Rien à dessiner hors de la fenêtre d'activité (avant la dissolution ou
      // après la fin du cycle) : on évite le coût de la boucle de particules.
      if (p < 0.22 || p > 0.98) return;

      const dissolve = smoothstep(0.24, 0.42, p);
      const assemble = smoothstep(0.42, 0.66, p);
      const solidify = smoothstep(0.66, 0.8, p);
      const end = smoothstep(0.82, 0.97, p);
      const t = time * 0.001;

      ctx.globalCompositeOperation = "lighter";

      for (const pt of particles) {
        let x: number;
        let y: number;
        let alpha: number;

        if (assemble > 0) {
          const k = easeInOut(assemble);
          x = pt.sx + (pt.tx - pt.sx) * k;
          y = pt.sy + (pt.ty - pt.sy) * k;
          alpha = 0.15 + 0.85 * k;
        } else if (dissolve > 0) {
          const k = dissolve;
          const ang = pt.phase + k * 7 * pt.speed + t * 0.4;
          const rad = k * (0.22 + pt.r * 0.12);
          x = pt.sx + Math.cos(ang) * rad;
          y = pt.sy + Math.sin(ang) * rad;
          alpha = 0.08 + k * 0.6;
        } else {
          x = pt.sx;
          y = pt.sy;
          alpha = 0;
        }

        alpha *= 1 - solidify * 0.85;
        alpha *= 1 - end;
        if (alpha <= 0.01) continue;

        // Couleur : chaud (terracotta) au départ → or premium à l'assemblage.
        const cr = Math.round(lerp(226, 216, assemble));
        const cg = Math.round(lerp(170, 205, assemble));
        const cb = Math.round(lerp(150, 184, assemble));
        const base = Math.min(width, height) * 0.009;
        const size = pt.size * base * (0.7 + 0.6 * assemble + 0.4 * dissolve);

        ctx.globalAlpha = alpha;
        ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
        ctx.beginPath();
        ctx.arc(x * width, y * height, size, 0, Math.PI * 2);
        ctx.fill();

        if (assemble > 0.2) {
          ctx.globalAlpha = alpha * 0.22;
          ctx.beginPath();
          ctx.arc(x * width, y * height, size * 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Liens de connexion pendant l'assemblage (réseau naissant).
      if (assemble > 0.5) {
        const linkA = (assemble - 0.5) / 0.5;
        ctx.strokeStyle = `rgba(216,205,184,${0.3 * linkA})`;
        ctx.lineWidth = 1;
        const n = Math.min(particles.length, 46);
        for (let i = 0; i < n; i++) {
          const a = particles[i];
          const ax = a.tx * width;
          const ay = a.ty * height;
          for (let j = i + 1; j < n; j++) {
            const b = particles[j];
            const dx = b.tx * width - ax;
            const dy = b.ty * height - ay;
            const dist = Math.hypot(dx, dy);
            if (dist < width * 0.09) {
              ctx.globalAlpha = 0.35 * (1 - dist / (width * 0.09)) * linkA;
              ctx.beginPath();
              ctx.moveTo(ax, ay);
              ctx.lineTo(ax + dx, ay + dy);
              ctx.stroke();
            }
          }
        }
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    };

    const io = new IntersectionObserver(([entry]) => {
      running = entry.isIntersecting;
      // Redémarre la boucle quand le canvas redevient visible.
      if (running && raf === 0) {
        raf = requestAnimationFrame(draw);
      }
    });
    io.observe(canvas);

    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [getProgress]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
}
