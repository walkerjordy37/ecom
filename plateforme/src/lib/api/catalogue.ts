/**
 * Couche API — Catalogue public (vitrine)
 */

import { apiFetch } from "./http";
import type {
  ApiCategory,
  ApiCataloguePage,
  ApiPublicProduct,
} from "./types";

export interface CatalogueQuery {
  category?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: "newest" | "price_asc" | "price_desc" | "popular";
  page?: number;
  limit?: number;
}

function toQueryString(query: CatalogueQuery): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export const catalogueApi = {
  /** Catalogue public paginé (filtres, tri) */
  products(slug: string, query: CatalogueQuery = {}) {
    return apiFetch<ApiCataloguePage>(
      `/products/public/boutique/${encodeURIComponent(slug)}${toQueryString(query)}`,
    );
  },

  /** Détail public d'un produit (variantes + avis complets) */
  product(slug: string, productId: string) {
    return apiFetch<ApiPublicProduct>(
      `/products/public/boutique/${encodeURIComponent(slug)}/${encodeURIComponent(productId)}`,
    );
  },

  /** Lien WhatsApp « commander » */
  whatsappLink(boutiqueSlug: string, productId: string) {
    return apiFetch<{ url: string; productName: string; price: number | string }>(
      `/products/public/whatsapp-link?boutiqueSlug=${encodeURIComponent(boutiqueSlug)}&productId=${encodeURIComponent(productId)}`,
    );
  },

  /** Catégories publiques d'une boutique */
  categories(slug: string) {
    return apiFetch<ApiCategory[]>(`/categories/public/${encodeURIComponent(slug)}`);
  },

  /** Inscription newsletter */
  newsletterSubscribe(slug: string, email: string) {
    return apiFetch<{ success: boolean }>(
      `/newsletter/subscribe/${encodeURIComponent(slug)}`,
      { method: "POST", body: JSON.stringify({ email }) },
    );
  },
};
