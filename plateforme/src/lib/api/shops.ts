/**
 * Couche API — Boutiques
 */

import { apiFetch } from "./http";
import type { ApiPublicShop, ApiShop } from "./types";

/** Champs de mise à jour acceptés par PATCH /boutiques/:id (CreateBoutiqueDto) */
export interface UpdateShopInput {
  name?: string;
  tagline?: string;
  description?: string;
  city?: string;
  country?: string;
  email?: string;
  phone?: string;
  whatsappNumber?: string;
  coverImage?: string;
  logoImage?: string;
  deliveryShortLabel?: string;
  deliveryNote?: string;
  warrantyNote?: string;
  paymentNote?: string;
  socialLinks?: ApiShop["socialLinks"];
  deliveryPacks?: ApiShop["deliveryPacks"];
  promotions?: ApiShop["promotions"];
  notifications?: ApiShop["notifications"];
}

export const shopsApi = {
  /** Profil public complet (vitrine) : config + catégories + produits actifs */
  publicBySlug(slug: string) {
    return apiFetch<ApiPublicShop>(
      `/boutiques/public/${encodeURIComponent(slug)}`,
    );
  },

  /** Boutiques de l'utilisateur connecté */
  mine() {
    return apiFetch<ApiShop[]>("/boutiques/my");
  },

  /** Détail d'une boutique pour son propriétaire (paramètres) */
  owner(id: string) {
    return apiFetch<ApiShop>(`/boutiques/${encodeURIComponent(id)}`);
  },

  /** Mise à jour par le propriétaire */
  update(id: string, input: UpdateShopInput) {
    return apiFetch<ApiShop>(`/boutiques/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  },
};
