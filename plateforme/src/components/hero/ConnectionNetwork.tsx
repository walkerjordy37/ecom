"use client";

import { forwardRef } from "react";

const CITIES = [
  { name: "Cotonou", x: 33, y: 50 },
  { name: "Lagos", x: 38, y: 60 },
  { name: "Accra", x: 24, y: 56 },
  { name: "Abidjan", x: 18, y: 52 },
  { name: "Dakar", x: 6, y: 42 },
  { name: "Douala", x: 47, y: 56 },
  { name: "Kinshasa", x: 54, y: 74 },
  { name: "Nairobi", x: 72, y: 60 },
  { name: "Johannesburg", x: 62, y: 92 },
];

const LINKS: Array<[number, number]> = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 6],
  [6, 7],
  [6, 8],
  [7, 8],
  [2, 4],
  [1, 5],
];

/**
 * Couche « le commerce connecté » : un réseau de points lumineux reliés
 * à travers l'Afrique. SVG abstrait — pas de carte politique, pas de clichés.
 */
const ConnectionNetwork = forwardRef<HTMLDivElement>(function ConnectionNetwork(_, ref) {
  return (
    <div ref={ref} className="pointer-events-none absolute inset-0 opacity-0" aria-hidden="true">
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <radialGradient id="city-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#D8CDB8" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#D8CDB8" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Liens — lignes qui se dessinent (animation GSAP strokeDashoffset) */}
        {LINKS.map(([a, b], i) => (
          <line
            key={i}
            x1={CITIES[a].x}
            y1={CITIES[a].y}
            x2={CITIES[b].x}
            y2={CITIES[b].y}
            stroke="#C4B697"
            strokeOpacity="0.45"
            strokeWidth="0.16"
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset={1}
            className="network-line"
          />
        ))}

        {/* Points lumineux — villes qui s'allument une à une */}
        {CITIES.map((city) => (
          <circle
            key={city.name}
            cx={city.x}
            cy={city.y}
            r="0.55"
            fill="url(#city-glow)"
            className="city-node"
          />
        ))}
      </svg>

      {/* Étiquettes — villes qui apparaissent avec leur point, décalées pour éviter les chevauchements */}
      {CITIES.map((city, i) => (
        <span
          key={city.name}
          className="city-node absolute font-mono text-[9px] uppercase tracking-[0.2em] text-gold-300/80"
          style={{
            left: `${city.x}%`,
            top: `${city.y}%`,
            // Alternance haut/bas pour séparer les étiquettes du cluster ouest-africain
            transform: i % 2 === 0 ? "translateY(-120%)" : "translateY(20%)",
          }}
        >
          {city.name}
        </span>
      ))}
    </div>
  );
});

ConnectionNetwork.displayName = "ConnectionNetwork";

export default ConnectionNetwork;
