"use client";

import { forwardRef } from "react";
import AssetImage from "@/components/ui/AssetImage";
import { assetPaths } from "@/constants/theme";
import {
  IconBox,
  IconCart,
  IconCheck,
  IconLock,
  IconSearch,
  IconStar,
  IconTruck,
} from "@/components/store/icons";

/**
 * Les boutiques du marché — chaque catégorie est une VRAIE boutique qui
 * regroupe beaucoup de produits (ex. « Mode » = 240 produits).
 */
const SHOPS = [
  { label: "Mode", image: assetPaths.products.mode, mode: 1 as const, products: 240, rating: 4.8, city: "Abidjan" },
  { label: "Beauté", image: assetPaths.products.beaute, mode: 2 as const, products: 150, rating: 4.9, city: "Dakar" },
  { label: "High-Tech", image: assetPaths.products.tech, mode: 2 as const, products: 320, rating: 4.6, city: "Lomé" },
  { label: "Bijoux", image: assetPaths.products.bijoux, mode: 1 as const, products: 90, rating: 4.7, city: "Ouagadougou" },
  { label: "Local", image: assetPaths.products.local, mode: 2 as const, products: 410, rating: 5.0, city: "Cotonou" },
  { label: "Import", image: assetPaths.products.import, mode: 1 as const, products: 200, rating: 4.5, city: "Accra" },
];

const TOTAL_SHOPS = SHOPS.length;
const TOTAL_PRODUCTS = SHOPS.reduce((sum, shop) => sum + shop.products, 0);

const WHATSAPP_ICON = (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm5.5 14.2c-.2.7-1.3 1.3-1.9 1.4-.5.1-1.1.2-3.4-.7-2.9-1.2-4.8-4.1-5-4.3-.1-.2-1.2-1.6-1.2-3s.7-2.1 1-2.4c.2-.3.5-.4.7-.4h.5c.2 0 .4 0 .6.4l.9 2.1c.1.2.1.4 0 .6l-.4.6-.5.5c-.1.1-.3.3-.1.6.1.3.7 1.1 1.4 1.8 1 1 1.8 1.3 2.1 1.4.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.7-.1l2.1 1c.3.1.5.2.5.4.1.1.1.9-.1 1.5z" />
  </svg>
);

/**
 * Couche « l'interface émergente » — le marché de boutiques premium qui se
 * construit dans la scène finale du film (boutiques.africa).
 * Chaque catégorie (Mode, Beauté, High-Tech…) est une boutique à part entière
 * qui regroupe de nombreux produits — l'étendue des boutiques du marché.
 * Décorative (aria-hidden, animée par GSAP via `.interface-piece`).
 */
const InterfaceMockup = forwardRef<HTMLDivElement>(function InterfaceMockup(_, ref) {
  return (
    <div ref={ref} className="pointer-events-none absolute inset-0 opacity-0" aria-hidden="true">
      <div className="absolute right-[4%] top-1/2 w-[min(560px,88vw)] -translate-y-1/2">
        {/* Halo premium derrière la carte */}
        <div className="absolute -inset-7 rounded-[2.5rem] bg-gold-400/10 blur-3xl" />

        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-midnight-900/90 shadow-2xl shadow-black/60 backdrop-blur-xl">
          {/* Liseré doré supérieur — la lumière passe sur le bord */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold-400/70 to-transparent" />
          {/* Voile dégradé doré très discret */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-gold-400/10 via-transparent to-gold-400/5" />

          {/* ——— Barre navigateur ——— */}
          <div className="relative flex items-center justify-between border-b border-white/10 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-terracotta" />
              <span className="h-2.5 w-2.5 rounded-full bg-gold-400/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-african-green" />
            </div>
            <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5">
              <IconLock className="h-3 w-3 text-emerald-400" />
              <span className="font-mono text-xs uppercase tracking-widest text-ivory-50/70">
                boutiques.africa
              </span>
            </div>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gold-400/20 font-display text-[10px] font-bold text-gold-300">
              A
            </span>
          </div>

          {/* ——— En-tête marché ——— */}
          <div className="relative flex items-center justify-between border-b border-white/10 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gold-400/15 text-gold-300">
                <IconBox className="h-4 w-4" />
              </span>
              <div className="leading-none">
                <p className="font-display text-sm font-semibold text-ivory-50">Boutiques d&apos;Afrique</p>
                <p className="mt-1 flex items-center gap-1 font-mono text-[9px] uppercase tracking-widest text-emerald-400">
                  <IconCheck className="h-2.5 w-2.5" />
                  Plateforme vérifiée
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3.5">
              <span className="hidden font-mono text-[10px] uppercase tracking-widest text-ivory-50/45 sm:block">
                Accueil
              </span>
              <span className="hidden font-mono text-[10px] uppercase tracking-widest text-gold-300 sm:block">
                Boutiques
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/5 text-ivory-50/60">
                <IconSearch className="h-3.5 w-3.5" />
              </span>
              <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-white/5 text-ivory-50/60">
                <IconCart className="h-3.5 w-3.5" />
                <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-gold-400 font-mono text-[8px] font-bold leading-none text-midnight-950">
                  3
                </span>
              </span>
            </div>
          </div>

          {/* ——— Bandeau « étendue des boutiques » ——— */}
          <div className="relative flex items-center justify-between border-b border-white/5 px-5 pb-2.5 pt-3.5">
            <p className="font-mono text-[10px] uppercase tracking-widest text-ivory-50/50">
              Boutiques à découvrir
            </p>
            <span className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-widest text-gold-300">
              <IconBox className="h-3 w-3" />
              {TOTAL_SHOPS} boutiques · {TOTAL_PRODUCTS.toLocaleString("fr-FR")} produits
            </span>
          </div>

          {/* ——— Grille des boutiques ——— */}
          <div className="grid grid-cols-3 gap-2.5 p-5">
            {SHOPS.map((shop, i) => (
              <div
                key={shop.label}
                className="interface-piece rounded-xl border border-white/8 bg-white/5 p-2"
                style={{ animationDelay: `${i * 0.12}s` }}
              >
                <div className="relative mb-1.5 h-20 overflow-hidden rounded-lg">
                  <AssetImage
                    src={shop.image}
                    alt={shop.label}
                    sizes="160px"
                    label={shop.label}
                    quality={75}
                    mode={shop.mode}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-midnight-950/45 to-transparent" />
                  <span className="absolute right-1 top-1 rounded-full bg-midnight-950/75 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-gold-300 backdrop-blur-sm">
                    {shop.products} produits
                  </span>
                </div>
                <div className="flex items-center gap-1.5 px-0.5">
                  <IconBox className="h-2.5 w-2.5 shrink-0 text-gold-300" />
                  <p className="truncate font-mono text-[10px] uppercase tracking-widest text-ivory-50/75">
                    {shop.label}
                  </p>
                </div>
                <div className="mt-1 flex items-center justify-between px-0.5">
                  <span className="flex items-center gap-0.5">
                    <IconStar className="h-3 w-3 text-amber-400" />
                    <span className="font-mono text-[9px] text-ivory-50/55">
                      {shop.rating.toFixed(1)}
                    </span>
                  </span>
                  <span className="font-mono text-[9px] uppercase tracking-widest text-ivory-50/45">
                    {shop.city}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* ——— Panier & commande ——— */}
          <div className="relative border-t border-white/10 px-5 py-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-ivory-50/50">
                  Panier · 3 articles
                </p>
                <p className="font-display text-base text-ivory-50">
                  Total : <span className="text-gold-300">204 500 FCFA</span>
                </p>
              </div>
              <span className="flex items-center gap-1.5 rounded-xl bg-[#25D366] px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-[#25D366]/25">
                {WHATSAPP_ICON}
                Commander
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-3">
              <span className="flex items-center gap-1 text-[10px] text-ivory-50/50">
                <IconTruck className="h-3 w-3 text-gold-300" />
                Livraison 24-48h
              </span>
              <span className="flex items-center gap-1 text-[10px] text-ivory-50/50">
                <IconCheck className="h-3 w-3 text-emerald-400" />
                Paiement à la livraison
              </span>
            </div>
          </div>
        </div>

        {/* Toast WhatsApp — nouvelle commande (flottant) */}
        <div
          className="floaty absolute -right-3 top-14 w-56 rounded-2xl border border-white/15 bg-midnight-950/95 p-3.5 shadow-xl shadow-black/50 backdrop-blur-md"
          style={{ animationDelay: "-2s" }}
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#25D366]/20 text-[#25D366]">
              {WHATSAPP_ICON}
            </span>
            <div className="min-w-0">
              <p className="font-mono text-[9px] uppercase tracking-widest text-ivory-50/50">
                Nouvelle commande · WhatsApp
              </p>
              <p className="truncate font-display text-xs font-medium text-ivory-50">
                Boutique Mode · Wax Premium
              </p>
              <p className="text-[10px] text-ivory-50/45">12 000 FCFA · il y a 2 min</p>
            </div>
          </div>
        </div>

        {/* Preuve sociale flottante */}
        <div
          className="floaty absolute -left-3 bottom-24 flex items-center gap-2 rounded-2xl border border-white/15 bg-midnight-950/95 px-3.5 py-2.5 shadow-xl shadow-black/50 backdrop-blur-md"
          style={{ animationDelay: "-4.5s" }}
        >
          <span className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <IconStar key={star} className="h-3.5 w-3.5 text-amber-400" />
            ))}
          </span>
          <span className="font-mono text-[10px] text-ivory-50/60">
            4.9 · <span className="text-ivory-50/80">2 300 avis</span>
          </span>
        </div>
      </div>
    </div>
  );
});

InterfaceMockup.displayName = "InterfaceMockup";

export default InterfaceMockup;
