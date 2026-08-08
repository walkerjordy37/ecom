"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useCart } from "./CartProvider";
import { DeliverySelector } from "./DeliverySelector";
import { formatPrice } from "@/constants/store";
import { productPrice } from "@/lib/shopConfig";
import { useShopConfig } from "@/lib/useShopConfig";
import { placeCustomerOrder, type OrderRecord } from "@/lib/customerStore";
import { useCatalogueStore } from "@/lib/useCatalogueStore";
import { useCustomerStore } from "@/lib/useCustomerStore";
import AssetImage from "@/components/ui/AssetImage";
import {
  IconBox,
  IconCart,
  IconCheck,
  IconClose,
  IconLock,
  IconMinus,
  IconPlus,
  IconTruck,
  IconWhatsApp,
} from "./icons";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

type Step = "cart" | "checkout" | "done";

export default function CartDrawer() {
  const {
    lines,
    isOpen,
    closeCart,
    remove,
    setQty,
    subtotal,
    deliveryPack,
    total,
    clear,
  } = useCart();
  const config = useShopConfig();
  const customer = useCustomerStore();
  const catalogue = useCatalogueStore();

  const [step, setStep] = useState<Step>("cart");
  const [deliveryError, setDeliveryError] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [placing, setPlacing] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<OrderRecord | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);

  // Réinitialise le flux à chaque ouverture du tiroir (useRef + useEffect)
  const prevOpenRef = useRef(false);
  useEffect(() => {
    if (!isOpen || prevOpenRef.current) return;
    prevOpenRef.current = true;
    setStep("cart");
    setDeliveryError(false);
    setPlacing(false);
    setPlacedOrder(null);
    setOrderError(null);
    setCustomerName(customer.profile?.name ?? "");
    setCustomerPhone(customer.profile?.phone ?? "");
  }, [isOpen, customer.profile]);
  // Réinitialise le ref à la fermeture pour pouvoir rerun au prochain open
  useEffect(() => {
    if (isOpen) return;
    prevOpenRef.current = false;
  }, [isOpen]);

  // Bloque le scroll du body quand le panier est ouvert + fermeture sur Échap
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCart();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, closeCart]);

  // Prix remisés par ligne pour le récapitulatif
  const linePrices = useMemo(
    () =>
      lines.map((l) => ({
        line: l,
        unit: productPrice(config, l.product).current,
      })),
    [lines, config]
  );

  const goCheckout = () => {
    if (!deliveryPack) {
      setDeliveryError(true);
      return;
    }
    setDeliveryError(false);
    setStep("checkout");
  };

  /**
   * Lien wa.me de commande : quand la boutique a un numéro WhatsApp, le bouton
   * « Confirmer et payer » devient un lien vers WhatsApp avec le récapitulatif
   * pré-rempli — le vendeur confirme la disponibilité avant la livraison.
   */
  const whatsappLink = useMemo(() => {
    const number = config.whatsappNumber?.trim() ?? "";
    const digits = number.replace(/\D/g, "");
    if (!digits) return null;

    const itemsText = lines.map(({ product, variant, qty }) => {
      const unit = productPrice(config, product).current;
      return `• ${qty}× ${product.name}${variant ? ` (${variant.label})` : ""} — ${formatPrice(unit * qty)}`;
    });
    // Les lignes vides sont des séparateurs de paragraphe VOLONTAIRES : on ne
    // filtre que les lignes nom/téléphone, jamais les vides structurels.
    const messageLines: string[] = [
      `Bonjour ${config.name} ! Je souhaite commander :`,
      "",
      ...itemsText,
      "",
      `Livraison : ${deliveryPack?.name ?? "À déterminer"} — ${
        deliveryPack && deliveryPack.price === 0
          ? "Gratuite"
          : formatPrice(deliveryPack?.price ?? 0)
      }`,
      `Total : ${formatPrice(total)}`,
    ];
    if (customerName.trim()) messageLines.push(`Nom : ${customerName.trim()}`);
    if (customerPhone.trim()) messageLines.push(`Tél : ${customerPhone.trim()}`);
    messageLines.push("", "Merci de me confirmer la disponibilité et le délai.");
    const message = messageLines.join("\n");

    return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
  }, [config, lines, deliveryPack, total, customerName, customerPhone]);

  /**
   * Confirme la commande : création RÉELLE côté backend (total recalculé
   * serveur + décrément de stock). Le prix local n'est qu'un aperçu.
   */
  const confirmOrder = async () => {
    if (placing) return;
    setPlacing(true);

    // Instantané de la commande AVANT de vider le panier
    const snapshotLines = lines;
    const snapshotDelivery = deliveryPack;

    const items = snapshotLines.map(({ product, variant, qty }) => ({
      productId: product.id,
      variantId: variant?.id,
      quantity: qty,
      name: product.name,
      variantLabel: variant?.label,
      unitPrice: productPrice(config, product).current,
    }));

    try {
      const order = await placeCustomerOrder({
        boutiqueId: catalogue.boutiqueId,
        items,
        deliveryName: snapshotDelivery?.name ?? "À déterminer",
        deliveryPrice: snapshotDelivery?.price ?? 0,
        customerName: customerName.trim() || "Client",
        customerPhone: customerPhone.trim(),
        paymentMethod: "cash_on_delivery",
      });
      setPlacedOrder(order);
      clear();
      setPlacing(false);
      setStep("done");
    } catch (err) {
      // Erreur métier du backend (stock insuffisant…) : on la montre au client
      setPlacing(false);
      setOrderError(
        err instanceof Error ? err.message : "Commande impossible pour le moment."
      );
    }
  };

  const closeAndReset = () => {
    closeCart();
    setStep("cart");
    setPlacedOrder(null);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[70]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          {/* Backdrop */}
          <button
            type="button"
            aria-label="Fermer le panier"
            className="absolute inset-0 h-full w-full cursor-default bg-midnight-950/40 backdrop-blur-sm"
            onClick={closeCart}
          />

          {/* Drawer */}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Votre panier"
            className="absolute right-0 top-0 flex h-full w-full flex-col bg-white shadow-2xl sm:w-[440px]"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.4, ease: EASE }}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-midnight-950/10 px-6 py-5">
              <div>
                <h2 className="font-display text-xl font-semibold text-midnight-950">
                  {step === "cart" && "Votre panier"}
                  {step === "checkout" && "Vos coordonnées"}
                  {step === "done" && "Commande confirmée"}
                </h2>
                {step !== "done" && (
                  <p className="mt-0.5 text-xs text-midnight-950/45">
                    {step === "cart"
                      ? `${config.name} · ${config.city}`
                      : "Dernière étape avant confirmation"}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={closeCart}
                aria-label="Fermer"
                className="flex h-9 w-9 items-center justify-center rounded-full text-midnight-950/60 transition-colors hover:bg-midnight-950/5 hover:text-midnight-950"
              >
                <IconClose className="h-4 w-4" />
              </button>
            </div>

            {/* ——— Étape panier (lignes + livraison) ——— */}
            {step === "cart" && lines.length === 0 && (
              <EmptyCart closeCart={closeCart} />
            )}

            {step === "cart" && lines.length > 0 && (
              <>
                <ul className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
                  {lines.map(({ key, product, variant, qty }) => {
                    const unit = productPrice(config, product).current;
                    return (
                      <li
                        key={key}
                        className="flex gap-4 rounded-2xl border border-midnight-950/8 bg-ivory-50/60 p-3"
                      >
                        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-midnight-950">
                          <AssetImage
                            src={product.image}
                            alt={product.name}
                            sizes="80px"
                            label={product.name}
                          />
                        </div>
                        <div className="flex flex-1 flex-col justify-between py-0.5">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-gold-600/80">
                                {product.category}
                              </p>
                              <h3 className="font-display text-sm font-semibold text-midnight-950">
                                {product.name}
                              </h3>
                              {variant && (
                                <p className="mt-0.5 text-xs text-midnight-950/50">
                                  {variant.label}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => remove(key)}
                              aria-label={`Retirer ${product.name}`}
                              className="text-midnight-950/35 transition-colors hover:text-terracotta"
                            >
                              <IconClose className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <div className="mt-2 flex items-center justify-between">
                            <div className="flex items-center gap-2 rounded-lg border border-midnight-950/10">
                              <button
                                type="button"
                                onClick={() => setQty(key, qty - 1)}
                                aria-label="Diminuer la quantité"
                                className="flex h-7 w-7 items-center justify-center text-midnight-950/60 transition-colors hover:text-midnight-950"
                              >
                                <IconMinus className="h-2.5 w-2.5" />
                              </button>
                              <span className="w-5 text-center text-sm font-medium text-midnight-950">
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => setQty(key, qty + 1)}
                                aria-label="Augmenter la quantité"
                                className="flex h-7 w-7 items-center justify-center text-midnight-950/60 transition-colors hover:text-midnight-950"
                              >
                                <IconPlus className="h-2.5 w-2.5" />
                              </button>
                            </div>
                            <div className="text-right">
                              {unit !== product.price && (
                                <p className="text-[11px] text-midnight-950/35 line-through">
                                  {formatPrice(product.price * qty)}
                                </p>
                              )}
                              <p className="text-sm font-semibold text-gold-600">
                                {formatPrice(unit * qty)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {/* Footer : livraison obligatoire + total */}
                <div className="border-t border-midnight-950/10 px-6 py-5">
                  <DeliverySelector error={deliveryError} />

                  <div className="mt-4 space-y-1.5 border-t border-midnight-950/5 pt-4">
                    <div className="flex items-center justify-between text-sm text-midnight-950/60">
                      <span>Sous-total</span>
                      <span className="font-medium text-midnight-950">{formatPrice(subtotal)}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm text-midnight-950/60">
                      <span>Livraison</span>
                      <span className="font-medium text-midnight-950">
                        {deliveryPack
                          ? deliveryPack.price === 0
                            ? "Gratuite"
                            : formatPrice(deliveryPack.price)
                          : "À choisir"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-sm font-medium text-midnight-950/70">Total</span>
                      <span className="font-display text-2xl font-semibold text-midnight-950">
                        {formatPrice(total)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={goCheckout}
                    className="mt-4 flex w-full items-center justify-center gap-2.5 rounded-xl bg-midnight-950 px-6 py-4 text-sm font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-midnight-800 hover:shadow-lg cursor-pointer"
                  >
                    Passer la commande
                  </button>
                  <p className="mt-3.5 flex items-center justify-center gap-4 text-[11px] text-midnight-950/50">
                    <span className="inline-flex items-center gap-1.5">
                      <IconTruck className="h-3.5 w-3.5 text-gold-600" />
                      {config.deliveryShortLabel}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <IconLock className="h-3.5 w-3.5 text-gold-600" />
                      {config.paymentNote.split(",")[0]}
                    </span>
                  </p>
                </div>
              </>
            )}

            {/* ——— Étape coordonnées ——— */}
            {step === "checkout" && (
              <>
                <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                  {/* Récapitulatif express */}
                  <div className="rounded-2xl border border-midnight-950/8 bg-ivory-50/60 p-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-gold-600">
                      Récapitulatif
                    </p>
                    <ul className="mt-2.5 space-y-1.5">
                      {linePrices.map(({ line, unit }) => (
                        <li key={line.key} className="flex justify-between gap-2 text-sm">
                          <span className="text-midnight-950/70">
                            {line.qty}× {line.product.name}
                            {line.variant ? ` (${line.variant.label})` : ""}
                          </span>
                          <span className="font-medium text-midnight-950">
                            {formatPrice(unit * line.qty)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-2.5 flex items-center justify-between border-t border-midnight-950/8 pt-2.5 text-sm">
                      <span className="text-midnight-950/60">Livraison</span>
                      <span className="font-medium text-midnight-950">
                        {deliveryPack?.name} —{" "}
                        {deliveryPack?.price === 0 ? "Gratuite" : formatPrice(deliveryPack?.price ?? 0)}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between">
                      <span className="text-sm font-semibold text-midnight-950">Total</span>
                      <span className="font-display text-lg font-semibold text-gold-600">
                        {formatPrice(total)}
                      </span>
                    </div>
                  </div>

                  {/* Coordonnées */}
                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor="order-name"
                        className="mb-1 block text-xs font-medium text-midnight-950/70"
                      >
                        Votre nom
                      </label>
                      <input
                        id="order-name"
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Ex. : Aminata K."
                        className="w-full rounded-xl border border-midnight-950/15 bg-white px-3.5 py-2.5 text-sm text-midnight-950 placeholder:text-midnight-950/30 focus:border-gold-400 focus:outline-none focus:ring-2 focus:ring-gold-400/30"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="order-phone"
                        className="mb-1 block text-xs font-medium text-midnight-950/70"
                      >
                        Votre téléphone
                      </label>
                      <input
                        id="order-phone"
                        type="tel"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="Ex. : +225 07 00 00 00 00"
                        className="w-full rounded-xl border border-midnight-950/15 bg-white px-3.5 py-2.5 text-sm text-midnight-950 placeholder:text-midnight-950/30 focus:border-gold-400 focus:outline-none focus:ring-2 focus:ring-gold-400/30"
                      />
                    </div>

                    <div className="grid gap-2.5 rounded-2xl border border-midnight-950/8 bg-ivory-50/60 p-4 text-xs text-midnight-950/70">
                      <p className="flex items-start gap-2.5">
                        <IconTruck className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
                        {config.deliveryNote}
                      </p>
                      <p className="flex items-start gap-2.5">
                        <IconBox className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
                        {config.warrantyNote}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="border-t border-midnight-950/10 px-6 py-5">
                  {orderError && (
                    <p
                      role="alert"
                      className="mb-3 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-600"
                    >
                      {orderError}
                    </p>
                  )}
                  {whatsappLink ? (
                    <>
                      <a
                        href={whatsappLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={closeCart}
                        className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#25D366] px-6 py-4 text-sm font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:brightness-110 hover:shadow-lg hover:shadow-[#25D366]/30 cursor-pointer"
                      >
                        <IconWhatsApp className="h-4 w-4" />
                        Commander sur WhatsApp
                      </a>
                      <p className="mt-2.5 text-center text-[11px] text-midnight-950/50">
                        Vous serez redirigé vers WhatsApp — le vendeur confirme la
                        disponibilité avant la livraison.
                      </p>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={confirmOrder}
                      disabled={placing}
                      className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-midnight-950 px-6 py-4 text-sm font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-midnight-800 hover:shadow-lg hover:shadow-midnight-950/25 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                    >
                      {placing ? (
                        <>
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                          Paiement en cours…
                        </>
                      ) : (
                        <>
                          <IconLock className="h-4 w-4" />
                          Confirmer et payer
                        </>
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setStep("cart")}
                    className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-xs font-medium text-midnight-950/55 transition-colors hover:text-midnight-950 cursor-pointer"
                  >
                    ← Retour au panier
                  </button>
                </div>
              </>
            )}

            {/* ——— Étape confirmation ——— */}
            {step === "done" && placedOrder && (
              <DoneView order={placedOrder} onContinue={closeAndReset} />
            )}

            {/* Note boutique */}
            {step !== "done" && (
              <p className="border-t border-midnight-950/5 px-6 py-3 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-midnight-950/35">
                {config.name} · {config.city}
              </p>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ————————————————————————————————————————————————
 * Sous-vues
 * ———————————————————————————————————————————————— */

function EmptyCart({ closeCart }: { closeCart: () => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gold-400/15 text-gold-600">
        <IconCart className="h-7 w-7" />
      </span>
      <p className="font-display text-lg font-medium text-midnight-950">
        Votre panier est vide
      </p>
      <p className="text-sm text-midnight-950/55">
        Parcourez le catalogue et ajoutez un produit pour commander.
      </p>
      <button
        type="button"
        onClick={() => {
          closeCart();
          window.setTimeout(() => {
            document.getElementById("produits")?.scrollIntoView({ behavior: "smooth" });
          }, 250);
        }}
        className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gold-400 px-6 py-3 text-sm font-medium text-midnight-950 transition-all duration-300 hover:bg-gold-300 hover:-translate-y-0.5 cursor-pointer"
      >
        Voir les produits
      </button>
    </div>
  );
}

function DoneView({
  order,
  onContinue,
}: {
  order: OrderRecord;
  onContinue: () => void;
}) {
  return (
    <div className="flex flex-1 flex-col overflow-y-auto">
      <div className="flex-1 space-y-5 px-6 py-6">
        {/* Confirmation */}
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <IconCheck className="h-7 w-7" />
          </span>
          <p className="font-display text-lg font-semibold text-midnight-950">
            Merci pour votre commande !
          </p>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-gold-600">
            R&eacute;f. {order.ref}
          </p>
          <p className="text-sm text-midnight-950/55">
            {order.items.length} article{order.items.length > 1 ? "s" : ""} · Livraison{" "}
            {order.deliveryName} · {formatPrice(order.total)}
          </p>
        </div>

        {/* Détail de la commande */}
        <div className="rounded-2xl border border-midnight-950/8 bg-ivory-50/60 p-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-gold-600">
            Votre commande
          </p>
          <ul className="mt-2.5 space-y-1.5">
            {order.items.map((item, i) => (
              <li key={i} className="flex justify-between gap-2 text-sm">
                <span className="text-midnight-950/70">
                  {item.qty}× {item.name}
                  {item.variantLabel ? ` (${item.variantLabel})` : ""}
                </span>
                <span className="font-medium text-midnight-950">
                  {formatPrice(item.unitPrice * item.qty)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-2.5 flex items-center justify-between border-t border-midnight-950/8 pt-2.5 text-sm">
            <span className="text-midnight-950/60">Livraison</span>
            <span className="font-medium text-midnight-950">
              {order.deliveryName} —{" "}
              {order.deliveryPrice === 0 ? "Gratuite" : formatPrice(order.deliveryPrice)}
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between">
            <span className="text-sm font-semibold text-midnight-950">Total</span>
            <span className="font-display text-lg font-semibold text-gold-600">
              {formatPrice(order.total)}
            </span>
          </div>
        </div>
      </div>

      <div className="border-t border-midnight-950/10 px-6 py-4">
        <button
          type="button"
          onClick={onContinue}
          className="w-full rounded-xl bg-midnight-950 px-6 py-3.5 text-sm font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-midnight-800 cursor-pointer"
        >
          Continuer mes achats
        </button>
      </div>
    </div>
  );
}
