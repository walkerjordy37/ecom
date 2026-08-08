"use client";

import Image from "next/image";
import { heroFrames } from "@/constants/theme";

interface FrameSequenceProps {
  activeFrame: number;
}

/**
 * Couche narrative de base du Hero — les frames ne sont pas une vidéo : elles
 * servent de fondation que les couches indépendantes (produits, particules,
 * interface, réseau) enrichissent pour créer la profondeur.
 * Fenêtre ±2 (97 frames → l'écart entre deux frames est minuscule) :
 * chargement progressif, zéro chargement initial lourd. Seules les 5 frames
 * visibles (±2) sont rendues à chaque changement — pas les 97.
 */
export default function FrameSequence({ activeFrame }: FrameSequenceProps) {
  const from = Math.max(0, activeFrame - 2);
  const to = Math.min(heroFrames.length, activeFrame + 3);

  return (
    <div className="absolute inset-0" aria-hidden="true">
      {heroFrames.slice(from, to).map((frame, offset) => {
        const i = from + offset;
        const opacity =
          i === activeFrame ? 1 : i === activeFrame + 1 ? 0.2 : i === activeFrame - 1 ? 0.45 : 0;

        return (
          <div
            key={frame.src}
            className="absolute inset-0"
            style={{ opacity, transition: "opacity 0.25s ease" }}
          >
            <Image
              src={frame.src}
              alt=""
              fill
              sizes="100vw"
              // q75 : les frames source sont déjà plafonnées (~q70 effectif),
              // servir en q80 produisait des fichiers plus gros que la source
              // sans gain visible (PSNR 42-45dB = perte imperceptible, −12%).
              quality={75}
              priority={i === 0}
              loading={i <= 2 ? "eager" : "lazy"}
              decoding="async"
              className="object-cover"
            />
          </div>
        );
      })}

      {/* Voiles de lisibilité */}
      <div className="absolute inset-0 bg-gradient-to-t from-midnight-950 via-midnight-950/50 to-midnight-950/25" />
      <div className="absolute inset-0 bg-gradient-to-r from-midnight-950/80 via-transparent to-transparent" />
    </div>
  );
}
