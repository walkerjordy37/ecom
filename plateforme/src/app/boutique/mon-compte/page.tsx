import type { Metadata } from "next";
import CartProvider from "@/components/store/CartProvider";
import StoreHeader from "@/components/store/StoreHeader";
import StoreFooter from "@/components/store/StoreFooter";
import CartDrawer from "@/components/store/CartDrawer";
import { PublicShopLoader } from "@/components/store/PublicShopLoader";
import MonCompte from "@/components/store/MonCompte";
import { store } from "@/constants/store";

export const metadata: Metadata = {
  title: `Mon compte — ${store.name} | Afrique Commerce OS`,
  description:
    "Retrouvez vos commandes passées chez " +
    `${store.name} en indiquant votre numéro de téléphone.`,
};

/**
 * Espace client — historique des commandes RÉELLES par téléphone
 * (`GET /orders/boutique/:id/customer/:phone`). La coquille reprend celle de
 * la vitrine (header + panier + footer) pour une navigation sans rupture.
 */
export default function MonComptePage() {
  return (
    <CartProvider>
      <PublicShopLoader slug="aziz-tech" />
      <StoreHeader />
      <main className="min-h-screen bg-white">
        <MonCompte />
      </main>
      <StoreFooter />
      <CartDrawer />
    </CartProvider>
  );
}
