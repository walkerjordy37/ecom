/**
 * Service Layer — Newsletter (vitrine)
 * --------------------------------------------------------------------------
 * Frontière entre les composants et la couche API : un composant n'appelle
 * jamais `lib/api` directement (séparation stricte composants → services →
 * API). La vitrine utilise ce service pour l'inscription à la newsletter.
 */

import { catalogueApi } from "@/lib/api/catalogue";

/** Inscription d'un email à la newsletter d'une boutique */
export async function newsletterSubscribe(
  slug: string,
  email: string,
): Promise<{ success: boolean }> {
  return catalogueApi.newsletterSubscribe(slug, email);
}
