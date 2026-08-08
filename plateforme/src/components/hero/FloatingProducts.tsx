"use client";

import { forwardRef } from "react";
import { assetPaths } from "@/constants/theme";
import { ProductCardVisual } from "@/components/store/ProductCardVisual";
import { IconCart } from "@/components/store/icons";

const PRODUCTS = [
  {
    name: "Wax Premium",
    category: "Mode",
    price: 12000,
    rating: 4.8,
    reviewCount: 24,
    stock: 12,
    description:
      "Un wax authentique, aux motifs qui racontent une histoire et un savoir-faire.",
    image: assetPaths.products.wax,
    label: "Wax Premium",
    className: "left-[6%] top-[13%] floaty hidden md:block",
    delay: "0s",
  },
  {
    name: "Smartphone Pro",
    category: "Électronique",
    price: 185000,
    rating: 4.6,
    reviewCount: 31,
    stock: 8,
    description:
      "Puissance, grand écran et autonomie : l'essentiel de la tech, bien choisi.",
    image: assetPaths.products.smartphone,
    label: "Smartphone Pro",
    className: "right-[8%] top-[16%] floaty hidden lg:block",
    delay: "-2.5s",
  },
  {
    name: "Beurre de karité naturel",
    category: "Beauté",
    price: 4500,
    rating: 4.9,
    reviewCount: 17,
    stock: 20,
    description:
      "Le trésor de l'Afrique de l'Ouest, pur et 100 % naturel, au cœur de la beauté.",
    image: assetPaths.products.karite,
    label: "Beurre de karité naturel",
    className: "bottom-[13%] left-[12%] floaty hidden md:block",
    delay: "-4.5s",
  },
];

/**
 * Couche « la gravité se perd » : les MÊMES cartes produits que la boutique
 * (design 100 % identique via `ProductCardVisual`), posées puis flottantes.
 * Animées par l'orchestrateur GSAP — puis dissoutes en particules.
 * Décoratives : pas d'interaction (le film les fait disparaître), d'où des
 * `span` plutôt que des `button`, et `aria-hidden` sur la couche.
 */
const FloatingProducts = forwardRef<HTMLDivElement>(function FloatingProducts(_, ref) {
  return (
    <div ref={ref} className="pointer-events-none absolute inset-0 opacity-0" aria-hidden="true">
      {PRODUCTS.map((product) => (
        <div
          key={product.name}
          className={`absolute ${product.className}`}
          style={{ animationDelay: product.delay }}
        >
          <ProductCardVisual
            name={product.name}
            category={product.category}
            price={product.price}
            rating={product.rating}
            reviewCount={product.reviewCount}
            stock={product.stock}
            description={product.description}
            image={product.image}
            imageLabel={product.label}
            className="w-64 shadow-2xl shadow-black/40 sm:w-80"
            imageWrapper={(image) => (
              <div className="relative aspect-square overflow-hidden bg-ivory-50">{image}</div>
            )}
            actions={
              <>
                {/* Boutons visuels identiques à ProductCard (décoratifs) */}
                <span className="flex h-10 w-12 shrink-0 items-center justify-center rounded-full bg-midnight-950 text-gold-300">
                  <IconCart className="h-4 w-4" />
                </span>
                <span className="flex flex-1 items-center justify-center rounded-full bg-midnight-950 px-2 py-2 text-sm font-bold text-white whitespace-nowrap">
                  Commander
                </span>
              </>
            }
          />
        </div>
      ))}
    </div>
  );
});

FloatingProducts.displayName = "FloatingProducts";

export default FloatingProducts;
