"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ApiError } from "@/lib/api";
import { formatPrice } from "@/constants/store";
import { cn, initials } from "@/lib/utils";
import {
  cancelCustomerOrder,
  fetchCustomerOrders,
  fetchOrderByReference,
  normalizeOrderRef,
  saveCustomerProfile,
  type CustomerOrderView,
} from "@/lib/customerStore";
import { useCustomerStore } from "@/lib/useCustomerStore";
import { useCatalogueStore } from "@/lib/useCatalogueStore";
import { useShopConfig } from "@/lib/useShopConfig";
import {
  IconBox,
  IconChevronDown,
  IconChevronLeft,
  IconUser,
} from "./icons";

/** Couleur du badge selon le statut de la commande */
const STATUS_TONE: Record<CustomerOrderView["status"], string> = {
  pending: "bg-amber-100 text-amber-800",
  whatsapp_confirmed: "bg-blue-100 text-blue-800",
  shipping: "bg-violet-100 text-violet-800",
  delivered: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-red-100 text-red-700",
};

const inputCls =
  "w-full rounded-xl border border-midnight-950/15 bg-white px-3.5 py-2.5 text-sm text-midnight-950 placeholder:text-midnight-950/30 focus:border-gold-400 focus:outline-none focus:ring-2 focus:ring-gold-400/30";

/** Intervalle de polling (ms) — refetch silencieux des commandes toutes les 30s */
const POLL_INTERVAL = 30_000;

/**
 * Page « Mon compte » — historique des commandes RÉELLES du client, retrouvé
 * par numéro de téléphone (GET /orders/boutique/:id/customer/:phone, public).
 * Repli élégant sur l'historique local quand la boutique est hors ligne.
 */
export function MonCompte() {
  const customer = useCustomerStore();
  const catalogue = useCatalogueStore();
  const config = useShopConfig();

  // Pré-rempli depuis le profil local (lazy init — le profil est déjà en
  // localStorage au premier rendu client)
  const [name, setName] = useState(customer.profile?.name ?? "");
  const [phone, setPhone] = useState(customer.profile?.phone ?? "");
  const [orders, setOrders] = useState<CustomerOrderView[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  /** Mode de recherche : par téléphone ou par numéro de commande */
  const [searchMode, setSearchMode] = useState<"phone" | "reference">("phone");
  const [refInput, setRefInput] = useState("");
  /** Téléphone saisi lors de la recherche (mode téléphone) — utilisé pour l'annulation */
  const [searchedPhone, setSearchedPhone] = useState<string | null>(null);
  /** Dernier téléphone soumis (polling) */
  const lastPhoneRef = useRef<string | null>(null);
  /** Dernière référence soumise (polling) */
  const lastRefRef = useRef<string | null>(null);
  /** Id de la commande en attente de confirmation d'annulation */
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  /** Motif d'annulation saisi par le client (facultatif) */
  const [cancelReason, setCancelReason] = useState("");
  /** Id de la commande en cours d'annulation */
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null);
  /** Téléphone soumis avant le chargement de la boutique → à rejouer ensuite */
  const pendingPhoneRef = useRef<string | null>(null);
  /** Référence soumise avant le chargement de la boutique → à rejouer ensuite */
  const pendingRefRef = useRef<string | null>(null);

  const boutiqueId = catalogue.boutiqueId;
  // Profil local — constante locale (le narrowing TS survit aux closures)
  const profile = customer.profile;

  // Repli local : conversion de l'historique local en vue « commandes »
  const localOrders = useMemo<CustomerOrderView[]>(
    () =>
      customer.orders.map((o) => ({
        id: o.id,
        ref: o.ref,
        createdAt: o.createdAt,
        dateLabel: o.createdAt,
        status: "pending" as const,
        statusLabel: "En attente",
        paymentLabel: "Enregistrée localement",
        items: o.items,
        deliveryName: o.deliveryName,
        deliveryPrice: o.deliveryPrice,
        total: o.total,
      })),
    [customer.orders]
  );

  /** Recherche les commandes réelles par téléphone (ou repli local) */
  const searchOrders = async (phoneValue: string) => {
    const p = phoneValue.trim();
    if (!p) return;
    setSearchedPhone(p);
    lastPhoneRef.current = p;
    setError(null);
    setNotice(null);

    if (!boutiqueId) {
      // Boutique pas encore chargée ou hors ligne → historique local, puis
      // rejeu automatique dès que la boutique est disponible (pendingPhoneRef)
      pendingPhoneRef.current = p;
      setOrders(localOrders);
      setNotice(
        catalogue.loaded
          ? "Boutique hors ligne pour le moment — vos commandes locales s'affichent."
          : catalogue.error
            ? "Boutique indisponible pour le moment — vos commandes locales s'affichent."
            : "Chargement de la boutique… vos commandes s'afficheront dès qu'elle est prête."
      );
      setSearched(true);
      return;
    }

    setLoading(true);
    try {
      const result = await fetchCustomerOrders(boutiqueId, p);
      setOrders(result);
      if (name.trim()) saveCustomerProfile({ name: name.trim(), phone: p });
      setSearched(true);
    } catch (err) {
      setSearched(true);
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        // Erreur réseau uniquement → repli local, jamais de fausse panne
        setOrders(localOrders);
        setNotice(
          "Connexion impossible pour le moment — vos commandes locales s'affichent."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  /** Bascule de mode de recherche — remet la zone de résultats à zéro */
  const switchMode = (mode: "phone" | "reference") => {
    if (mode === searchMode) return;
    setSearchMode(mode);
    setOrders(null);
    setSearched(false);
    setError(null);
    setNotice(null);
    setExpandedId(null);
    setEditMode(false);
  };

  /**
   * Suivi d'une commande RÉELLE par numéro (ex. #AC-8901). Quand le client est
   * déjà identifié (profil local), son téléphone est joint à la requête : le
   * backend vérifie que la commande lui appartient.
   */
  const searchByRef = async (value: string) => {
    const ref = normalizeOrderRef(value);
    if (!ref) {
      setError("Entrez le numéro de votre commande (ex. #AC-8901).");
      return;
    }
    lastRefRef.current = ref;
    setError(null);
    setNotice(null);
    setExpandedId(null);

    if (!boutiqueId) {
      // Boutique pas encore chargée ou indisponible → recherche en attente,
      // rejouée automatiquement dès que la boutique est prête (pendingRefRef)
      pendingRefRef.current = ref;
      setOrders(null);
      setSearched(false);
      setNotice(
        catalogue.error
          ? "Boutique indisponible pour le moment — réessayez dans un instant."
          : "Chargement de la boutique… la recherche s'exécutera dès qu'elle est prête."
      );
      return;
    }

    setLoading(true);
    try {
      const order = await fetchOrderByReference(
        boutiqueId,
        ref,
        profile?.phone
      );
      setOrders(order ? [order] : []);
      setSearched(true);
    } catch (err) {
      setSearched(true);
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        // Erreur réseau uniquement → message neutre, jamais de fausse panne
        setOrders(null);
        setNotice(
          "Connexion impossible pour le moment — réessayez dans un instant."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) {
      setError("Entrez votre numéro de téléphone pour retrouver vos commandes.");
      return;
    }
    void searchOrders(phone);
  };

  const handleRefSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void searchByRef(refInput);
  };

  // Auto-recherche dès que la boutique est chargée. Le comportement dépend du
  // MODE actif : en mode référence, seule la recherche par numéro en attente
  // est rejouée (jamais la recherche téléphonique, même avec un profil local) ;
  // en mode téléphone, le profil local puis la recherche en attente.
  // Déclenchement différé (setTimeout) : aucun setState synchrone dans l'effet.
  useEffect(() => {
    if (!boutiqueId) return;

    if (searchMode === "reference") {
      if (pendingRefRef.current) {
        const pending = pendingRefRef.current;
        pendingRefRef.current = null;
        const timer = setTimeout(() => {
          void searchByRef(pending);
        }, 0);
        return () => clearTimeout(timer);
      }
      return;
    }

    if (!searched && profile?.phone) {
      const timer = setTimeout(() => {
        void searchOrders(profile.phone);
      }, 0);
      return () => clearTimeout(timer);
    }
    if (pendingPhoneRef.current) {
      const pending = pendingPhoneRef.current;
      pendingPhoneRef.current = null;
      const timer = setTimeout(() => {
        void searchOrders(pending);
      }, 0);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boutiqueId, profile, searched, searchMode]);

  /** Téléphone utilisable pour l'annulation (mode téléphone vs profil) */
  const cancelPhone = searchedPhone ?? profile?.phone ?? null;

  /** Annule une commande — vérification par téléphone, remise en stock côté serveur */
  const handleCancel = async (order: CustomerOrderView) => {
    const phone = cancelPhone;
    if (!phone) return;
    const reason = cancelReason.trim() || undefined;
    setCancellingOrderId(order.id);
    setConfirmCancelId(null);
    setCancelReason("");
    setError(null);
    try {
      const updated = await cancelCustomerOrder(
        boutiqueId!,
        order.id,
        phone,
        reason,
      );
      setOrders(
        (prev) =>
          prev?.map((o) => (o.id === updated.id ? updated : o)) ?? [updated],
      );
      setNotice(
        `Commande ${order.ref} annulée — les articles sont de nouveau disponibles.`,
      );
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(
          "Impossible d'annuler la commande pour le moment — réessayez dans un instant.",
        );
      }
    } finally {
      setCancellingOrderId(null);
    }
  };

  /**
   * Polling silencieux : refetch les commandes toutes les 30s + au retour de
   * visibilité de l'onglet (le vendeur peut changer le statut entre-temps).
   * Aucun setState synchrone dans l'effet (déclenché par setInterval / event).
   */
  useEffect(() => {
    if (!boutiqueId || !searched) return;
    if (loading) return;

    const poll = () => {
      if (searchMode === "phone" && lastPhoneRef.current) {
        void fetchCustomerOrders(boutiqueId, lastPhoneRef.current).then(
          (result) => setOrders(result),
          () => {
            /* silencieux : le prochain cycle réessayera */
          },
        );
      } else if (searchMode === "reference" && lastRefRef.current) {
        void fetchOrderByReference(
          boutiqueId,
          lastRefRef.current,
          profile?.phone,
        ).then(
          (order) => setOrders(order ? [order] : []),
          () => {
            /* silencieux */
          },
        );
      }
    };

    const interval = setInterval(poll, POLL_INTERVAL);
    const onVisibility = () => {
      if (!document.hidden) poll();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boutiqueId, searched, searchMode]);

  const displayOrders = orders ?? [];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 md:px-6">
      {/* En-tête */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold-600">
            Espace client · {config.name}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-midnight-950">
            Mon compte
          </h1>
          <p className="mt-1.5 text-sm text-midnight-950/55">
            Retrouvez vos commandes par numéro de téléphone, ou suivez une
            commande précise grâce à son numéro (ex. #AC-8901).
          </p>
        </div>
        <Link
          href="/boutique"
          className="flex items-center gap-1.5 rounded-xl border border-midnight-950/15 px-3.5 py-2 text-xs font-medium text-midnight-950/70 transition-colors hover:border-gold-400/60 hover:text-midnight-950"
        >
          <IconChevronLeft className="h-3.5 w-3.5" /> Retour à la boutique
        </Link>
      </div>

      <div className="mt-8 space-y-6">
        {/* ——— Identification / suivi ——— */}
        <section className="rounded-2xl border border-midnight-950/8 bg-ivory-50/60 p-5">
          {/* Onglets : recherche par téléphone ou par numéro de commande */}
          <div
            role="tablist"
            aria-label="Mode de recherche des commandes"
            className="inline-flex rounded-xl border border-midnight-950/10 bg-white p-1"
          >
            <button
              role="tab"
              id="tab-search-phone"
              aria-selected={searchMode === "phone"}
              aria-controls="panel-search"
              onClick={() => switchMode("phone")}
              className={cn(
                "rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                searchMode === "phone"
                  ? "bg-midnight-950 text-white"
                  : "text-midnight-950/60 hover:text-midnight-950"
              )}
            >
              Par téléphone
            </button>
            <button
              role="tab"
              id="tab-search-ref"
              aria-selected={searchMode === "reference"}
              aria-controls="panel-search"
              onClick={() => switchMode("reference")}
              className={cn(
                "rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                searchMode === "reference"
                  ? "bg-midnight-950 text-white"
                  : "text-midnight-950/60 hover:text-midnight-950"
              )}
            >
              Par n° de commande
            </button>
          </div>

          {searchMode === "phone" ? (
            profile && !editMode ? (
            <div className="mt-4 flex items-center gap-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-midnight-950 font-display text-lg font-bold text-gold-300">
                {initials(profile.name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-semibold text-midnight-950">
                  {profile.name}
                </p>
                <p className="truncate text-sm text-midnight-950/50">
                  {profile.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditMode(true);
                  setName(profile.name);
                  setPhone(profile.phone);
                }}
                className="rounded-lg border border-midnight-950/15 px-3 py-1.5 text-xs font-medium text-midnight-950/70 transition-colors hover:border-gold-400/60 hover:text-midnight-950 cursor-pointer"
              >
                Modifier
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-midnight-950 text-gold-300">
                  <IconUser className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-gold-600">
                    {profile ? "Modifier mes informations" : "Identifiez-vous"}
                  </p>
                  <p className="text-xs text-midnight-950/50">
                    {profile
                      ? "Vos commandes se relancent avec ce numéro."
                      : "Votre téléphone suffit — pas de mot de passe à retenir."}
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="account-name"
                    className="mb-1 block text-xs font-medium text-midnight-950/70"
                  >
                    Votre nom <span className="text-midnight-950/35">(facultatif)</span>
                  </label>
                  <input
                    id="account-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex. : Aminata K."
                    className={inputCls}
                  />
                </div>
                <div>
                  <label
                    htmlFor="account-phone"
                    className="mb-1 block text-xs font-medium text-midnight-950/70"
                  >
                    Votre téléphone <span className="text-red-400">*</span>
                  </label>
                  <input
                    id="account-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Ex. : +225 07 08 12 34 56"
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                {profile && (
                  <button
                    type="button"
                    onClick={() => setEditMode(false)}
                    className="text-xs font-medium text-midnight-950/50 transition-colors hover:text-midnight-950 cursor-pointer"
                  >
                    Annuler
                  </button>
                )}
                <button
                  type="submit"
                  disabled={loading}
                  className="ml-auto rounded-xl bg-midnight-950 px-5 py-2.5 text-sm font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-midnight-800 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                >
                  {loading ? "Recherche…" : "Retrouver mes commandes"}
                </button>
              </div>
              </form>
            )
          ) : (
              <form onSubmit={handleRefSubmit} className="mt-4 space-y-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-midnight-950 text-gold-300">
                    <IconBox className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-gold-600">
                      Suivre une commande
                    </p>
                    <p className="text-xs text-midnight-950/50">
                      Le numéro figure sur votre confirmation (WhatsApp ou reçu).
                    </p>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="account-ref"
                    className="mb-1 block text-xs font-medium text-midnight-950/70"
                  >
                    Numéro de commande <span className="text-red-400">*</span>
                  </label>
                  <input
                    id="account-ref"
                    type="text"
                    value={refInput}
                    onChange={(e) => setRefInput(e.target.value)}
                    placeholder="Ex. : #AC-8901"
                    className={inputCls}
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={loading}
                    className="ml-auto rounded-xl bg-midnight-950 px-5 py-2.5 text-sm font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-midnight-800 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                  >
                    {loading ? "Recherche…" : "Suivre ma commande"}
                  </button>
                </div>
              </form>
            )}
        </section>

        {/* ——— Messages ——— */}
        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600"
          >
            {error}
          </p>
        )}
        {notice && (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
            {notice}
          </p>
        )}

        {/* ——— Commandes ——— */}
        <section>
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-lg font-semibold text-midnight-950">
              Mes commandes
            </h2>
            {searched && (
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-midnight-950/40">
                {displayOrders.length} commande{displayOrders.length > 1 ? "s" : ""}
              </span>
            )}
          </div>

          {loading ? (
            <div className="mt-3 space-y-3">
              {Array.from({ length: 2 }).map((_, i) => (
                <div
                  key={i}
                  className="h-24 animate-pulse rounded-2xl border border-midnight-950/8 bg-ivory-50/60"
                />
              ))}
            </div>
          ) : !searched ? (
            <div className="mt-3 rounded-2xl border border-dashed border-midnight-950/15 p-8 text-center">
              <IconBox className="mx-auto h-7 w-7 text-midnight-950/25" />
              <p className="mt-3 text-sm text-midnight-950/55">
                {searchMode === "phone"
                  ? "Entrez votre téléphone ci-dessus pour charger votre historique."
                  : "Entrez le numéro de votre commande (ex. #AC-8901) pour suivre son statut."}
              </p>
            </div>
          ) : displayOrders.length === 0 ? (
            <div className="mt-3 rounded-2xl border border-dashed border-midnight-950/15 p-8 text-center">
              <IconBox className="mx-auto h-7 w-7 text-midnight-950/25" />
              {searchMode === "phone" ? (
                <>
                  <p className="mt-3 text-sm font-medium text-midnight-950/70">
                    Aucune commande trouvée pour ce numéro.
                  </p>
                  <p className="mt-1 text-xs text-midnight-950/50">
                    Vérifiez que le numéro correspond exactement à celui
                    renseigné lors de votre commande (ex. +225 07 08 12 34 56).
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-3 text-sm font-medium text-midnight-950/70">
                    Aucune commande trouvée pour ce numéro de commande.
                  </p>
                  <p className="mt-1 text-xs text-midnight-950/50">
                    Vérifiez-le sur le message de confirmation — le « # » n’est
                    pas obligatoire (ex. #AC-8901).
                  </p>
                </>
              )}
            </div>
          ) : (
            <ul className="mt-3 space-y-3">
              {displayOrders.map((order) => {
                const expanded = expandedId === order.id;
                const preview = order.items
                  .slice(0, 2)
                  .map((i) => `${i.qty}× ${i.name}`)
                  .join(", ");
                const extra = order.items.length - 2;
                return (
                  <li
                    key={order.id}
                    className="overflow-hidden rounded-2xl border border-midnight-950/8 bg-white"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : order.id)}
                      aria-expanded={expanded}
                      className="flex w-full items-center justify-between gap-3 p-4 text-left transition-colors hover:bg-ivory-50/50 cursor-pointer"
                    >
                      <span className="min-w-0">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-gold-600">
                            {order.ref}
                          </span>
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold",
                              STATUS_TONE[order.status]
                            )}
                          >
                            {order.statusLabel}
                          </span>
                        </span>
                        <span className="mt-1 block truncate text-xs text-midnight-950/50">
                          {order.dateLabel} · {preview}
                          {extra > 0 ? ` +${extra}` : ""} · {order.paymentLabel}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <span className="text-sm font-bold text-gold-600">
                          {formatPrice(order.total)}
                        </span>
                        <IconChevronDown
                          className={cn(
                            "h-4 w-4 text-midnight-950/40 transition-transform duration-300",
                            expanded && "rotate-180"
                          )}
                        />
                      </span>
                    </button>

                    {expanded && (
                      <div className="space-y-2.5 border-t border-midnight-950/8 p-4">
                        {order.items.map((item, i) => (
                          <div
                            key={i}
                            className="flex items-center justify-between gap-2 text-sm"
                          >
                            <span className="text-midnight-950/70">
                              {item.qty}× {item.name}
                              {item.variantLabel ? ` (${item.variantLabel})` : ""}
                            </span>
                            <span className="font-medium text-midnight-950">
                              {formatPrice(item.unitPrice * item.qty)}
                            </span>
                          </div>
                        ))}
                        <div className="flex items-center justify-between border-t border-midnight-950/8 pt-2.5 text-sm">
                          <span className="text-midnight-950/60">
                            Livraison ({order.deliveryName || "À déterminer"})
                          </span>
                          <span className="font-medium text-midnight-950">
                            {order.deliveryPrice === 0
                              ? "Gratuite"
                              : formatPrice(order.deliveryPrice)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-midnight-950">
                            Total
                          </span>
                          <span className="font-display text-base font-semibold text-gold-600">
                            {formatPrice(order.total)}
                          </span>
                        </div>

                        {order.status === "cancelled" && order.cancellationReason && (
                          <div className="rounded-xl border border-red-100 bg-red-50/60 px-3.5 py-2.5">
                            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-red-400">
                              Motif d&rsquo;annulation
                            </p>
                            <p className="mt-1 text-sm text-red-700">
                              {order.cancellationReason}
                            </p>
                          </div>
                        )}

                        {(() => {
                          const canCancel =
                            order.status === "pending" ||
                            order.status === "whatsapp_confirmed";
                          if (!canCancel) return null;
                          if (!cancelPhone) {
                            return (
                              <p className="mt-2 text-right text-xs text-midnight-950/50">
                                Pour annuler, identifiez-vous d’abord par téléphone.
                              </p>
                            );
                          }
                          if (confirmCancelId === order.id) {
                            return (
                              <div className="space-y-2.5 border-t border-midnight-950/8 pt-3">
                                <label
                                  htmlFor={`cancel-reason-${order.id}`}
                                  className="block text-xs font-medium text-midnight-950/70"
                                >
                                  Motif <span className="text-midnight-950/35">(facultatif)</span>
                                </label>
                                <textarea
                                  id={`cancel-reason-${order.id}`}
                                  rows={2}
                                  maxLength={300}
                                  value={cancelReason}
                                  onChange={(e) => setCancelReason(e.target.value)}
                                  placeholder="Ex. : changement de projet, délai trop long…"
                                  className="w-full resize-none rounded-xl border border-midnight-950/15 bg-white px-3 py-2 text-sm text-midnight-950 placeholder:text-midnight-950/30 focus:border-gold-400 focus:outline-none focus:ring-2 focus:ring-gold-400/30"
                                />
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setConfirmCancelId(null);
                                      setCancelReason("");
                                    }}
                                    className="rounded-lg border border-midnight-950/15 px-3 py-1.5 text-xs font-medium text-midnight-950/70 transition-colors hover:border-gold-400/60 hover:text-midnight-950 cursor-pointer"
                                  >
                                    Retour
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleCancel(order)}
                                    disabled={cancellingOrderId === order.id}
                                    className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                                  >
                                    {cancellingOrderId === order.id
                                      ? "Annulation…"
                                      : "Confirmer l'annulation"}
                                  </button>
                                </div>
                              </div>
                            );
                          }
                          return (
                            <div className="flex items-center justify-end border-t border-midnight-950/8 pt-3">
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmCancelId(order.id);
                                  setCancelReason("");
                                }}
                                className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:border-red-300 hover:bg-red-50 cursor-pointer"
                              >
                                Annuler la commande
                              </button>
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* ——— Aide ——— */}
        <p className="text-xs leading-relaxed text-midnight-950/45">
          Une question sur une commande ? Le vendeur est joignable depuis la fiche
          produit de la boutique — votre historique complet reste disponible ici,
          à jour après chaque commande.
        </p>
      </div>
    </div>
  );
}

export default MonCompte;
