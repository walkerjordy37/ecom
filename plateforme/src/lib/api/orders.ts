/**
 * Couche API — Commandes
 * --------------------------------------------------------------------------
 * La création de commande est PUBLIQUE (le client n'a pas de compte) : le
 * backend recalcule le total et décrémente le stock dans la même transaction.
 */

import { apiFetch } from "./http";
import type { ApiCreateOrderInput, ApiOrder } from "./types";

/** Statuts côté API (EN MAJUSCULES — enum Prisma) */
export type ApiOrderStatus =
  | "PENDING"
  | "WHATSAPP_CONFIRMED"
  | "SHIPPING"
  | "DELIVERED"
  | "CANCELLED";

export const ordersApi = {
  /** Création depuis la vitrine (total recalculé serveur) */
  create(boutiqueId: string, input: ApiCreateOrderInput) {
    return apiFetch<ApiOrder>(`/orders/boutique/${encodeURIComponent(boutiqueId)}`, {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  /** Liste des commandes d'une boutique (vendeur) */
  seller(boutiqueId: string) {
    return apiFetch<ApiOrder[]>(`/orders/boutique/${encodeURIComponent(boutiqueId)}`);
  },

  /** Changement de statut par le vendeur */
  updateStatus(boutiqueId: string, orderId: string, status: ApiOrderStatus) {
    return apiFetch<ApiOrder>(
      `/orders/boutique/${encodeURIComponent(boutiqueId)}/${encodeURIComponent(orderId)}/status`,
      { method: "PATCH", body: JSON.stringify({ status }) },
    );
  },

  /** Historique d'un client par téléphone */
  customer(boutiqueId: string, phone: string) {
    return apiFetch<ApiOrder[]>(
      `/orders/boutique/${encodeURIComponent(boutiqueId)}/customer/${encodeURIComponent(phone)}`,
    );
  },

  /**
   * Suivi d'une commande par numéro (référence, ex. « #AC-8901 »).
   * `phone` optionnel : fourni, le backend vérifie que la commande appartient
   * bien à ce téléphone (404 sinon).
   */
  byReference(boutiqueId: string, reference: string, phone?: string) {
    const qs = phone ? `?phone=${encodeURIComponent(phone)}` : "";
    return apiFetch<ApiOrder>(
      `/orders/boutique/${encodeURIComponent(boutiqueId)}/reference/${encodeURIComponent(reference)}${qs}`,
    );
  },

  /**
   * Annulation d'une commande par le CLIENT (vitrine). Le téléphone est
   * obligatoire et doit correspondre à celui de la commande (404 sinon).
   * L'annulation n'est possible qu'avant expédition (PENDING/WHATSAPP_CONFIRMED).
   * `reason` optionnel : motif saisi par le client, visible par le vendeur.
   */
  cancel(boutiqueId: string, orderId: string, phone: string, reason?: string) {
    const trimmedReason = reason?.trim();
    return apiFetch<ApiOrder>(
      `/orders/boutique/${encodeURIComponent(boutiqueId)}/${encodeURIComponent(orderId)}/cancel`,
      {
        method: "PATCH",
        body: JSON.stringify(trimmedReason ? { phone, reason: trimmedReason } : { phone }),
      },
    );
  },
};
