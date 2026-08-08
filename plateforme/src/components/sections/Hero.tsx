"use client";

import { useCallback, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { gsap } from "@/lib/gsap";
import Button from "@/components/ui/Button";
import { brandSignature, heroFrames } from "@/constants/theme";
import FrameSequence from "@/components/hero/FrameSequence";
import Atmosphere from "@/components/hero/Atmosphere";
import FloatingProducts from "@/components/hero/FloatingProducts";
import PhotoAssembly from "@/components/hero/PhotoAssembly";
import ParticleField from "@/components/hero/ParticleField";
import InterfaceMockup from "@/components/hero/InterfaceMockup";
import ConnectionNetwork from "@/components/hero/ConnectionNetwork";

/**
 * Battements narratifs du film (positions de progression 0 → 1).
 * Le film se joue tout seul, en boucle — le scroll n'est plus nécessaire.
 */
const SCENES = {
  badge: { in: 0.06, out: 0.16 },
  headline: { in: 0.28, out: 0.72 },
  subline: { in: 0.4, out: 0.72 },
  products: { in: 0.2, dissolve: 0.4 },
  photos: { in: 0.28, out: 0.68 },
  interface: { in: 0.56 },
  network: { in: 0.72 },
  cta: { in: 0.92 },
  grade: { warmOut: 0.55 },
  camera: { dollyIn: 0.3, pullBack: 0.85 },
} as const;

// Durées du cycle du film (secondes)
const FILM = {
  play: 18, // la transformation
  breathe: 2, // respiration sur la scène finale
  fadeOut: 0.6,
  fadeIn: 0.7,
} as const;

// MediaQueryList mémorisée au niveau module : pas de re-création à chaque rendu.
const reducedMotionQuery = () => window.matchMedia("(prefers-reduced-motion: reduce)");

function subscribeReducedMotion(onStoreChange: () => void) {
  const mq = reducedMotionQuery();
  mq.addEventListener("change", onStoreChange);
  return () => mq.removeEventListener("change", onStoreChange);
}

function getReducedMotionSnapshot() {
  return reducedMotionQuery().matches;
}

export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const atmosRef = useRef<HTMLDivElement>(null);
  const productsRef = useRef<HTMLDivElement>(null);
  const photosRef = useRef<HTMLDivElement>(null);
  const interfaceRef = useRef<HTMLDivElement>(null);
  const networkRef = useRef<HTMLDivElement>(null);
  const gradeWarmRef = useRef<HTMLDivElement>(null);
  const gradePremiumRef = useRef<HTMLDivElement>(null);
  const badgeRef = useRef<HTMLDivElement>(null);
  const badgeGlowRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLDivElement>(null);
  const headlineGlowRef = useRef<HTMLDivElement>(null);
  const sublineRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const textWrapRef = useRef<HTMLDivElement>(null);
  const veilRef = useRef<HTMLDivElement>(null);
  const cursorLightRef = useRef<HTMLDivElement>(null);

  const [activeFrame, setActiveFrame] = useState(0);
  const progressRefValue = useRef(0);
  const headlineWords = brandSignature.headline.split(" ");
  // Le Hero est visible ou non (mis à jour par l'IntersectionObserver) :
  // évite de traiter la parallaxe du curseur quand le film est hors écran.
  const visibleRef = useRef(true);

  // Progression partagée avec le canvas de particules (référence stable).
  const getProgress = useCallback(() => progressRefValue.current, []);

  // Détection prefers-reduced-motion (sans setState synchrone dans un effet)
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  );

  useLayoutEffect(() => {
    if (reducedMotion || !sectionRef.current) return;

    let cleanupPointer: (() => void) | undefined;
    let io: IntersectionObserver | undefined;

    const ctx = gsap.context(() => {
      const photos = photosRef.current;
      const interfaceEl = interfaceRef.current;
      const headline = headlineRef.current;
      const network = networkRef.current;
      if (!photos || !interfaceEl || !headline || !network) return;

      // ——— Timeline scénique (mêmes battements, mais jouée par le temps) ———
      const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });

      // Lumière : le grade voyage (chaud → premium), sobrement.
      tl.fromTo(
        gradeWarmRef.current,
        { opacity: 0.3 },
        { opacity: 0, duration: SCENES.grade.warmOut },
        0
      ).fromTo(
        gradePremiumRef.current,
        { opacity: 0 },
        { opacity: 0.25, duration: 1 - SCENES.grade.warmOut },
        SCENES.grade.warmOut
      );

      // Caméra : travelling avant, puis recul final.
      tl.fromTo(
        sceneRef.current,
        { scale: 1.16 },
        { scale: 1, duration: SCENES.camera.dollyIn },
        0
      ).to(
        sceneRef.current,
        { scale: 0.94, duration: 1 - SCENES.camera.pullBack },
        SCENES.camera.pullBack
      );

      // Le texte suit la caméra : léger parallaxe vertical.
      tl.fromTo(textWrapRef.current, { yPercent: 3 }, { yPercent: -3, duration: 1 }, 0);

      // Atmosphère en parallaxe.
      tl.fromTo(atmosRef.current, { yPercent: 8 }, { yPercent: -8, duration: 1 }, 0);

      // Les photos s'assemblent pièce par pièce.
      tl.fromTo(
        photos,
        { opacity: 0 },
        { opacity: 1, duration: 0.02 },
        SCENES.photos.in
      ).fromTo(
        photos.querySelectorAll(".photo-piece"),
        { yPercent: 130, opacity: 0, rotate: 3 },
        {
          yPercent: 0,
          opacity: 1,
          rotate: 0,
          duration: 0.11,
          stagger: 0.07,
          ease: "power3.out",
        },
        SCENES.photos.in + 0.01
      ).to(
        photos,
        { opacity: 0, duration: 0.06 },
        SCENES.photos.out
      );

      // La gravité se perd (produits posés → flottants) puis dissolution en particules.
      tl.fromTo(
        productsRef.current,
        { yPercent: 18, opacity: 0 },
        { yPercent: -10, opacity: 1, duration: 0.12, ease: "power2.out" },
        SCENES.products.in
      ).to(
        productsRef.current,
        { yPercent: -22, opacity: 0, scale: 1.06, duration: 0.08, ease: "power2.in" },
        SCENES.products.dissolve
      );

      // L'interface se construit depuis les particules.
      tl.fromTo(
        interfaceEl,
        { opacity: 0 },
        { opacity: 1, duration: 0.02 },
        SCENES.interface.in
      ).fromTo(
        interfaceEl.querySelectorAll(".interface-piece"),
        { y: 26, opacity: 0, scale: 0.94 },
        { y: 0, opacity: 1, scale: 1, duration: 0.07, stagger: 0.035, ease: "power3.out" },
        SCENES.interface.in + 0.02
      );

      // Le réseau se connecte à travers l'Afrique : les villes s'allument
      // une à une, leurs lignes se dessinent entre elles.
      tl.fromTo(
        network,
        { opacity: 0, scale: 0.97 },
        { opacity: 1, scale: 1, duration: 0.14, ease: "power2.out" },
        SCENES.network.in
      )
        .fromTo(
          network.querySelectorAll(".city-node"),
          { opacity: 0 },
          { opacity: 1, duration: 0.04, stagger: 0.02, ease: "power2.out" },
          SCENES.network.in + 0.02
        )
        .fromTo(
          network.querySelectorAll(".network-line"),
          { strokeDashoffset: 1 },
          { strokeDashoffset: 0, duration: 0.06, stagger: 0.015, ease: "power2.inOut" },
          SCENES.network.in + 0.05
        );

      // Badge : monte hors de la lumière (masque + halo).
      tl.fromTo(
        badgeRef.current,
        { yPercent: 130, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.06, ease: "power3.out" },
        SCENES.badge.in
      )
        .fromTo(
          badgeGlowRef.current,
          { opacity: 0, scale: 0.7 },
          { opacity: 1, scale: 1, duration: 0.09, ease: "power2.out" },
          SCENES.badge.in - 0.01
        )
        .to(badgeRef.current, { yPercent: -130, opacity: 0, duration: 0.05, ease: "power2.in" }, SCENES.badge.out)
        .to(badgeGlowRef.current, { opacity: 0, duration: 0.04 }, SCENES.badge.out);

      // Headline : révélation mot à mot.
      tl.fromTo(
        headline,
        { opacity: 0 },
        { opacity: 1, duration: 0.02 },
        SCENES.headline.in
      )
        .fromTo(
          headline.querySelectorAll(".word-inner"),
          { yPercent: 125 },
          { yPercent: 0, duration: 0.09, stagger: 0.03, ease: "power3.out" },
          SCENES.headline.in
        )
        .fromTo(
          headlineGlowRef.current,
          { opacity: 0, scale: 0.8 },
          { opacity: 1, scale: 1, duration: 0.1, ease: "power2.out" },
          SCENES.headline.in - 0.01
        )
        .to(
          headline.querySelectorAll(".word-inner"),
          { yPercent: -125, duration: 0.05, stagger: 0.01, ease: "power2.in" },
          SCENES.headline.out
        )
        .to(headline, { opacity: 0, duration: 0.03 }, SCENES.headline.out)
        .to(headlineGlowRef.current, { opacity: 0, duration: 0.04 }, SCENES.headline.out);

      // Subline : révélée par un masque vertical.
      tl.fromTo(
        sublineRef.current,
        { clipPath: "inset(0 0 100% 0)", y: 18, opacity: 0 },
        { clipPath: "inset(0 0 0% 0)", y: 0, opacity: 1, duration: 0.07, ease: "power2.out" },
        SCENES.subline.in
      ).to(
        sublineRef.current,
        { clipPath: "inset(100% 0 0 0)", y: -18, opacity: 0, duration: 0.05, ease: "power2.in" },
        SCENES.subline.out
      );

      // CTA : émerge à l'apogée.
      tl.fromTo(
        ctaRef.current,
        { y: 26, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.09, ease: "power3.out" },
        SCENES.cta.in
      );

      tl.totalDuration(1);
      // Bake l'état initial (grade, caméra, opacités) avant le premier tick du master
      // pour éviter tout flash au premier rendu de la timeline paused.
      tl.progress(0);

      // ——— Le film se joue en boucle ———
      const proxy = { p: 0 };
      let lastFrame = -1;
      const sync = () => {
        const p = proxy.p;
        progressRefValue.current = p;
        tl.progress(p);
        const idx = Math.round(p * (heroFrames.length - 1));
        if (idx !== lastFrame) {
          lastFrame = idx;
          setActiveFrame(idx);
        }
      };

      const veil = veilRef.current;
      const master = gsap.timeline({ repeat: -1, onUpdate: sync });
      master
        .to(proxy, { p: 1, duration: FILM.play, ease: "none" })
        .to({}, { duration: FILM.breathe })
        .to(veil, { opacity: 1, duration: FILM.fadeOut, ease: "power2.in" })
        .set(proxy, { p: 0 })
        .call(sync)
        .to(veil, { opacity: 0, duration: FILM.fadeIn, ease: "power2.out" });

      // ——— Le curseur fait vivre la profondeur ———
      const fine = window.matchMedia("(pointer: fine)").matches;
      if (fine) {
        const layers = [
          { el: sceneRef.current, f: 10 },
          { el: atmosRef.current, f: 18 },
          { el: productsRef.current, f: 32 },
          { el: photosRef.current, f: 26 },
          { el: interfaceRef.current, f: 24 },
          { el: networkRef.current, f: 14 },
          { el: textWrapRef.current, f: 12 },
        ].filter((l): l is { el: HTMLDivElement; f: number } => Boolean(l.el));

        const quicks = layers.map((l) => ({
          x: gsap.quickTo(l.el, "x", { duration: 0.9, ease: "power3.out" }),
          y: gsap.quickTo(l.el, "y", { duration: 0.9, ease: "power3.out" }),
          f: l.f,
        }));

        const lightX = gsap.quickTo(cursorLightRef.current, "x", { duration: 0.7, ease: "power2.out" });
        const lightY = gsap.quickTo(cursorLightRef.current, "y", { duration: 0.7, ease: "power2.out" });
        let lightInside = false;

        const onMove = (e: PointerEvent) => {
          if (!visibleRef.current) return;
          const nx = e.clientX / window.innerWidth - 0.5;
          const ny = e.clientY / window.innerHeight - 0.5;
          for (const q of quicks) {
            q.x(nx * q.f);
            q.y(ny * q.f * 0.7);
          }
          if (lightInside && cursorLightRef.current) {
            lightX(e.clientX - 300);
            lightY(e.clientY - 300);
          }
        };

        const section = sectionRef.current;
        const onEnter = () => {
          lightInside = true;
          if (cursorLightRef.current) cursorLightRef.current.style.opacity = "1";
        };
        const onLeave = () => {
          lightInside = false;
          if (cursorLightRef.current) cursorLightRef.current.style.opacity = "0";
        };

        window.addEventListener("pointermove", onMove, { passive: true });
        section?.addEventListener("pointerenter", onEnter);
        section?.addEventListener("pointerleave", onLeave);
        cleanupPointer = () => {
          window.removeEventListener("pointermove", onMove);
          section?.removeEventListener("pointerenter", onEnter);
          section?.removeEventListener("pointerleave", onLeave);
        };
      }

      // ——— Pause quand le film sort de l'écran (économie CPU) ———
      io = new IntersectionObserver(
        ([entry]) => {
          visibleRef.current = entry.isIntersecting;
          master.paused(!entry.isIntersecting);
        },
        { threshold: 0.1 }
      );
      if (sectionRef.current) io.observe(sectionRef.current);
    }, sectionRef);

    return () => {
      cleanupPointer?.();
      io?.disconnect();
      ctx.revert();
    };
  }, [reducedMotion]);

  // ——— Fallback prefers-reduced-motion : composition statique élégante ———
  if (reducedMotion) {
    return (
      <section className="hero-min-viewport relative flex items-center bg-midnight-950">
        <FrameSequence activeFrame={heroFrames.length - 1} />
        <div className="hero-text relative z-10 mx-auto w-full max-w-6xl px-5 py-32 sm:px-8">
          <div className="hero-badge mb-6 font-mono text-sm uppercase tracking-[0.25em] text-gold-300">
            {brandSignature.badge}
          </div>
          <h1 className="max-w-3xl font-display text-5xl font-semibold leading-[1.08] tracking-tight text-ivory-50 sm:text-7xl">
            {brandSignature.headline}
          </h1>
          <p className="hero-subline mt-6 max-w-xl text-lg leading-relaxed text-ivory-50/75 sm:text-xl">
            {brandSignature.subline}
          </p>
          <div className="hero-cta mt-10">
            <Button href="#comment-ca-marche" variant="primary" size="lg">
              {brandSignature.cta}
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section ref={sectionRef} id="hero" className="relative bg-midnight-950">
      {/* L'écran du film (auto-lu) — hauteur réelle du viewport, aucune coupure sur mobile */}
      <div className="hero-viewport relative overflow-hidden">
        {/* L1 — Scène narrative de base (frames : la fondation, pas une vidéo) */}
        <div ref={sceneRef} className="absolute inset-0 will-change-transform">
          <FrameSequence activeFrame={activeFrame} />
        </div>

        {/* L0 — Atmosphère */}
        <Atmosphere ref={atmosRef} />

        {/* L2 — Photos qui s'assemblent */}
        <PhotoAssembly ref={photosRef} />

        {/* L3 — Produits flottants (dissous en particules) */}
        <FloatingProducts ref={productsRef} />

        {/* L3.5 — Particules : produits → interface */}
        <ParticleField getProgress={getProgress} />

        {/* L4 — Interface émergente (construite depuis les particules) */}
        <div className="hidden md:block">
          <InterfaceMockup ref={interfaceRef} />
        </div>

        {/* L5 — Réseau de connexions à travers l'Afrique */}
        <ConnectionNetwork ref={networkRef} />

        {/* Couche de grade : la lumière qui voyage */}
        <div
          ref={gradeWarmRef}
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
          style={{
            background:
              "linear-gradient(160deg, rgba(200,122,90,0.12) 0%, rgba(200,122,90,0.03) 45%, rgba(7,15,26,0) 100%)",
            mixBlendMode: "screen",
          }}
        />
        <div
          ref={gradePremiumRef}
          className="pointer-events-none absolute inset-0 opacity-0"
          aria-hidden="true"
          style={{
            background:
              "linear-gradient(200deg, rgba(216,205,184,0.08) 0%, rgba(164,147,111,0.02) 50%, rgba(7,15,26,0.4) 100%)",
            mixBlendMode: "screen",
          }}
        />

        {/* Lumière qui suit le curseur (desktop) */}
        <div
          ref={cursorLightRef}
          className="pointer-events-none absolute left-0 top-0 z-[8] h-[600px] w-[600px] rounded-full opacity-0 transition-opacity duration-500"
          aria-hidden="true"
          style={{
            background:
              "radial-gradient(circle, rgba(216,205,184,0.12) 0%, rgba(216,205,184,0.03) 40%, transparent 70%)",
            mixBlendMode: "screen",
          }}
        />

        {/* Voiles de lisibilité */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-midnight-950 via-transparent to-midnight-950/40" />

        {/* ——— Textes vivants : chaque mot émerge de la lumière ——— */}
        <div ref={textWrapRef} className="hero-text relative z-10 flex h-full flex-col justify-center">
          <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
            {/* Badge */}
            <div className="hero-badge relative mb-6 inline-block overflow-hidden">
              <div ref={badgeGlowRef} className="glow-gold pointer-events-none absolute -inset-3 opacity-0" aria-hidden="true" />
              <div ref={badgeRef} className="opacity-0">
                <span className="font-mono text-sm uppercase tracking-[0.3em] text-gold-300">
                  {brandSignature.badge}
                </span>
              </div>
            </div>

            {/* Headline : un mot par ligne de lumière */}
            <h1
              ref={headlineRef}
              className="relative max-w-3xl font-display text-5xl font-semibold leading-[1.06] tracking-tight text-ivory-50 opacity-0 sm:text-7xl lg:text-8xl"
            >
              <span
                ref={headlineGlowRef}
                className="glow-gold pointer-events-none absolute -inset-x-10 -inset-y-6 opacity-0"
                aria-hidden="true"
              />
              {headlineWords.map((word, i) => (
                <span key={`${word}-${i}`} className="word-mask inline-block align-bottom pb-[0.14em] -mb-[0.14em]">
                  <span className="word-inner">
                    {word}
                    {i < headlineWords.length - 1 ? "\u00A0" : ""}
                  </span>
                </span>
              ))}
            </h1>

            {/* Subline */}
            <p
              ref={sublineRef}
              className="hero-subline mt-7 max-w-xl text-lg leading-relaxed text-ivory-50/80 opacity-0 sm:text-xl"
              style={{ clipPath: "inset(0 0 100% 0)" }}
            >
              {brandSignature.subline}
            </p>

            {/* CTA */}
            <div ref={ctaRef} className="hero-cta mt-10 opacity-0">
              <Button href="#comment-ca-marche" variant="primary" size="lg">
                {brandSignature.cta}
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path
                    d="M3 8h10m0 0l-4-4m4 4l-4 4"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </Button>
            </div>
          </div>
        </div>

        {/* Voile de fin de cycle (fondu du film en boucle) */}
        <div
          ref={veilRef}
          className="pointer-events-none absolute inset-0 z-30 bg-midnight-950 opacity-0"
          aria-hidden="true"
        />
      </div>
    </section>
  );
}
