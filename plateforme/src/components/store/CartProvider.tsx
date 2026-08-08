"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { defaultVariant, type CartLine, type Product, type ProductVariant } from "@/constants/store";
import { productPrice, type DeliveryPack } from "@/lib/shopConfig";
import { useShopConfig } from "@/lib/useShopConfig";

interface CartContextValue {
  lines: CartLine[];
  isOpen: boolean;
  /** Ajoute un produit (avec sa variante, par défaut la première).
   *  N'ouvre pas le panier : c'est l'appelant qui décide (icône panier, Commander…). */
  add: (product: Product, variant?: ProductVariant) => void;
  /** Retire une ligne par sa clé unique (produit + variante) */
  remove: (lineKey: string) => void;
  setQty: (lineKey: string, qty: number) => void;
  clear: () => void;
  openCart: () => void;
  closeCart: () => void;
  count: number;
  /** Sous-total des produits (prix remisés appliqués) */
  subtotal: number;
  /** Packs de livraison proposés (configurés par l'admin « Ma boutique ») */
  deliveryPacks: DeliveryPack[];
  /** Pack sélectionné — null tant que non choisi (obligatoire à la commande) */
  deliveryPack: DeliveryPack | null;
  /** Sélectionne un pack (null = aucune sélection) */
  setDeliveryPackId: (id: string | null) => void;
  /** Frais de livraison du pack sélectionné (0 si aucun) */
  deliveryFee: number;
  /** Total commande = sous-total + frais de livraison */
  total: number;
}

const CartContext = createContext<CartContextValue | null>(null);

function lineKey(productId: string, variant: ProductVariant): string {
  return `${productId}::${variant.id}`;
}

export default function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [deliveryPackId, setDeliveryPackId] = useState<string | null>(null);
  const config = useShopConfig();

  const add = useCallback((product: Product, variant?: ProductVariant) => {
    const chosen = variant ?? defaultVariant(product);
    setLines((prev) => {
      const key = lineKey(product.id, chosen);
      const existing = prev.find((l) => l.key === key);
      if (existing) {
        return prev.map((l) =>
          l.key === key ? { ...l, qty: l.qty + 1 } : l
        );
      }
      return [...prev, { key, product, variant: chosen, qty: 1 }];
    });
  }, []);

  const remove = useCallback((key: string) => {
    setLines((prev) => prev.filter((l) => l.key !== key));
  }, []);

  const setQty = useCallback((key: string, qty: number) => {
    if (qty < 1) return;
    setLines((prev) =>
      prev.map((l) => (l.key === key ? { ...l, qty } : l))
    );
  }, []);

  const clear = useCallback(() => {
    setLines([]);
    setDeliveryPackId(null);
  }, []);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const { count, subtotal } = useMemo(
    () => ({
      count: lines.reduce((sum, l) => sum + l.qty, 0),
      // Prix remisés : une ligne est calculée avec la promotion active du produit
      subtotal: lines.reduce(
        (sum, l) => sum + productPrice(config, l.product).current * l.qty,
        0
      ),
    }),
    [lines, config]
  );

  const deliveryPack = useMemo(
    () => config.deliveryPacks.find((p) => p.id === deliveryPackId) ?? null,
    [config, deliveryPackId]
  );
  const deliveryFee = deliveryPack?.price ?? 0;
  const total = subtotal + deliveryFee;

  const value = useMemo(
    () => ({
      lines,
      isOpen,
      add,
      remove,
      setQty,
      clear,
      openCart,
      closeCart,
      count,
      subtotal,
      deliveryPacks: config.deliveryPacks,
      deliveryPack,
      setDeliveryPackId,
      deliveryFee,
      total,
    }),
    [lines, isOpen, add, remove, setQty, clear, openCart, closeCart, count, subtotal, config, deliveryPack, deliveryFee, total]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart doit être utilisé dans <CartProvider>");
  return ctx;
}
