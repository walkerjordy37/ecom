"use client";

import { forwardRef } from "react";

/**
 * Couche d'atmosphère : grain cinématique, halos de lumière, vignettage.
 * Animée en parallaxe par GSAP (ref exposée à l'orchestrateur du Hero).
 */
const Atmosphere = forwardRef<HTMLDivElement>(function Atmosphere(_, ref) {
  return (
    <div ref={ref} className="pointer-events-none absolute inset-0" aria-hidden="true">
      {/* Grain */}
      <div className="film-grain absolute inset-0 opacity-[0.08] mix-blend-overlay" />

      {/* Halo chaud (départ) — discret */}
      <div className="absolute -left-1/4 top-1/4 h-[70vh] w-[70vw] rounded-full bg-terracotta/5 blur-[140px]" />

      {/* Halo doré (transformation) — discret */}
      <div className="absolute -right-1/4 bottom-0 h-[60vh] w-[60vw] rounded-full bg-gold-400/5 blur-[140px]" />

      {/* Vignettage */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 55%, rgba(7,15,26,0.85) 100%)",
        }}
      />
    </div>
  );
});

Atmosphere.displayName = "Atmosphere";

export default Atmosphere;
