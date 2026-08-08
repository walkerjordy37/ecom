"use client";

import { forwardRef } from "react";
import AssetImage from "@/components/ui/AssetImage";
import { assetPaths } from "@/constants/theme";

const PHOTOS = [
  { src: assetPaths.portraits.boutique, label: "Boutique", mode: 1 as const },
  { src: assetPaths.scenes.matiere, label: "Matière", mode: 2 as const },
  { src: assetPaths.scenes.digital, label: "Digital", mode: 1 as const },
  { src: assetPaths.portraits.vitrine, label: "Vitrine", mode: 2 as const },
];

/**
 * Couche « les photos s'assemblent » : une mosaïque de vraies photos qui se
 * construit pièce par pièce pendant la transformation (révélation verticale,
 * jamais horizontale). Chaque pièce est animée par l'orchestrateur du Hero.
 */
const PhotoAssembly = forwardRef<HTMLDivElement>(function PhotoAssembly(_, ref) {
  return (
    <div ref={ref} className="pointer-events-none absolute inset-0 opacity-0" aria-hidden="true">
      <div className="absolute bottom-[8%] left-[4%] hidden w-[min(480px,38vw)] grid-cols-2 gap-6 md:grid">
        {PHOTOS.map((photo) => (
          <figure
            key={photo.label}
            className="photo-piece relative aspect-[4/5] overflow-hidden rounded-2xl border border-white/10 bg-midnight-900/80 shadow-2xl shadow-black/50 backdrop-blur-md"
          >
            <AssetImage src={photo.src} alt={photo.label} sizes="220px" label={photo.label} mode={photo.mode} />
            <div className="absolute inset-0 bg-gradient-to-t from-midnight-950/85 via-transparent to-transparent" />
          </figure>
        ))}
      </div>
    </div>
  );
});

PhotoAssembly.displayName = "PhotoAssembly";

export default PhotoAssembly;
