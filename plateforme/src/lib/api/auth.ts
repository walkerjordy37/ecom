/**
 * Couche API — Auth & Users
 */

import { apiFetch } from "./http";
import type {
  ApiAuthResponse,
  ApiMerchantProfile,
  ApiRegisterResponse,
} from "./types";

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role?: "CLIENT" | "VENDEUR";
  shopName?: string;
  phone?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export const authApi = {
  /** Inscription — VENDEUR (défaut : crée la boutique PENDING) ou CLIENT */
  register(input: RegisterInput) {
    return apiFetch<ApiRegisterResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  /** Connexion — accessToken + refresh en cookie httpOnly */
  login(input: LoginInput) {
    return apiFetch<ApiAuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  /** Renouvellement de session via le cookie (utilisé par http.ts) */
  refresh() {
    return apiFetch<ApiAuthResponse>("/auth/refresh", { method: "POST" });
  },

  /** Déconnexion — révoque le refresh côté serveur */
  logout() {
    return apiFetch<{ success: boolean }>("/auth/logout", { method: "POST" });
  },

  /** Profil complet du vendeur connecté (MerchantProfile) */
  me() {
    return apiFetch<ApiMerchantProfile>("/users/me");
  },
};
