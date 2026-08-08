"use client";

import { useEffect, useRef } from "react";

/**
 * Animation de curseur / doigt, hors du Hero :
 * - Desktop : un halo doré suit la souris (interpolation fluide en rAF).
 * - Mobile  : une onde de lumière naît à chaque point de contact du doigt.
 * Le tout ne s'active qu'une fois le Hero (épinglé) dépassé, et respecte
 * prefers-reduced-motion.
 *
 * Performance : la boucle rAF ne tourne QUE pendant un mouvement actif après
 * le Hero. Elle s'arrête dès que la souris est au repos (IDLE_MS) ou quand le
 * Hero est de nouveau visible — plus aucun coût CPU permanent sur la page.
 */
export default function PointerGlow() {
  const glowRef = useRef<HTMLDivElement>(null);
  const ripplesRef = useRef<HTMLDivElement>(null);
  const posRef = useRef({ x: -200, y: -200 });
  const targetRef = useRef({ x: -200, y: -200 });
  const lastRippleRef = useRef({ x: -9999, y: -9999 });
  const RIPPLE_DISTANCE = 44; // seuil : pas d'onde à chaque mouvement, juste un impact
  const IDLE_MS = 150; // arrêt de la boucle après 150 ms sans mouvement

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const isFine = window.matchMedia("(pointer: fine)").matches;
    if (mq.matches) return;

    const hero = document.getElementById("hero");

    // Le Hero est « dépassé » dès que sa sortie basse sort du viewport.
    let heroPassed = false;
    let raf = 0;
    let lastMove = 0;
    let running = false;

    const stopLoop = () => {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    const startLoop = () => {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(loop);
    };

    const loop = () => {
      raf = 0;
      const glow = glowRef.current;
      if (!heroPassed || !isFine || !glow) {
        running = false;
        return;
      }
      // Souris au repos → on coupe la boucle (le halo reste là où il est).
      if (performance.now() - lastMove > IDLE_MS) {
        running = false;
        return;
      }
      posRef.current.x += (targetRef.current.x - posRef.current.x) * 0.18;
      posRef.current.y += (targetRef.current.y - posRef.current.y) * 0.18;
      glow.style.opacity = "1";
      glow.style.transform = `translate3d(${posRef.current.x - 80}px, ${posRef.current.y - 80}px, 0)`;
      raf = requestAnimationFrame(loop);
    };

    // Détection du passage du Hero via IntersectionObserver (zéro layout read
    // à chaque frame, contrairement à un getBoundingClientRect en boucle).
    const io = new IntersectionObserver(
      ([entry]) => {
        heroPassed = entry.boundingClientRect.bottom <= 0;
        if (glowRef.current) {
          // Le halo reste réservé au desktop (pointer: fine), et se masque
          // dès que le Hero redevient visible (sinon il resterait figé au-
          // dessus du film, opacité 1).
          glowRef.current.style.opacity = heroPassed && isFine ? "1" : "0";
        }
        if (!heroPassed) stopLoop();
      },
      { threshold: 0 }
    );
    if (hero) io.observe(hero);

    const spawnRipple = (x: number, y: number) => {
      if (!ripplesRef.current) return;
      const dx = x - lastRippleRef.current.x;
      const dy = y - lastRippleRef.current.y;
      // Sur touchmove : une onde seulement tous les 44px (pas de trail de feu d'artifice).
      if (Math.hypot(dx, dy) < RIPPLE_DISTANCE) return;
      lastRippleRef.current = { x, y };
      const ripple = document.createElement("span");
      ripple.className = "pointer-ripple";
      ripple.style.left = `${x}px`;
      ripple.style.top = `${y}px`;
      ripplesRef.current.appendChild(ripple);
      ripple.addEventListener("animationend", () => ripple.remove());
    };

    const onMove = (e: PointerEvent) => {
      if (!isFine || !heroPassed) return;
      targetRef.current = { x: e.clientX, y: e.clientY };
      lastMove = performance.now();
      startLoop();
    };

    const onTouchStart = (e: TouchEvent) => {
      if (isFine || !heroPassed) return;
      const t = e.changedTouches[0];
      if (!t) return;
      // Impact : position remise à zéro pour forcer l'onde au premier contact.
      lastRippleRef.current = { x: -9999, y: -9999 };
      spawnRipple(t.clientX, t.clientY);
    };

    const onTouchMove = (e: TouchEvent) => {
      if (isFine || !heroPassed) return;
      const t = e.changedTouches[0];
      if (t) spawnRipple(t.clientX, t.clientY);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });

    return () => {
      stopLoop();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
    };
  }, []);

  return (
    <>
      <div ref={glowRef} className="pointer-glow" aria-hidden="true" />
      <div ref={ripplesRef} className="pointer-ripples" aria-hidden="true" />
    </>
  );
}
