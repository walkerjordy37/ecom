"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { saveCustomerProfile } from "@/lib/customerStore";
import { useCustomerStore } from "@/lib/useCustomerStore";
import { useShopConfig } from "@/lib/useShopConfig";
import { formatPrice } from "@/constants/store";
import { initials, cn } from "@/lib/utils";
import { IconBox, IconChevronDown, IconClose, IconUser } from "./icons";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * « Mon compte » — profil client local + historique des commandes.
 * (La messagerie avec la boutique est désactivée pour le moment.)
 */
export function ClientAccount({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const customer = useCustomerStore();
  const config = useShopConfig();
  const [editMode, setEditMode] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [openOrderId, setOpenOrderId] = useState<string | null>(null);

  // Fermeture Échap + verrouillage scroll
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  // Pré-remplit le formulaire quand le profil arrive / l'édition s'ouvre
  const prevOpenRef = useRef(false);
  useEffect(() => {
    if (!open || prevOpenRef.current) return;
    prevOpenRef.current = true;
    setName(customer.profile?.name ?? "");
    setPhone(customer.profile?.phone ?? "");
    setEditMode(false);
    setOpenOrderId(null);
  }, [open, customer.profile]);
  useEffect(() => {
    if (open) return;
    prevOpenRef.current = false;
  }, [open]);

  const saveProfile = () => {
    if (!name.trim() || !phone.trim()) return;
    saveCustomerProfile({ name: name.trim(), phone: phone.trim() });
    setEditMode(false);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[65]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          {/* Backdrop */}
          <button
            type="button"
            aria-label="Fermer mon compte"
            className="absolute inset-0 h-full w-full cursor-default bg-midnight-950/40 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Drawer */}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Mon compte"
            className="absolute right-0 top-0 flex h-full w-full flex-col bg-white shadow-2xl sm:w-[440px]"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.4, ease: EASE }}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-midnight-950/10 px-6 py-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-midnight-950 text-gold-300">
                  <IconUser className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-display text-xl font-semibold text-midnight-950">
                    Mon compte
                  </h2>
                  <p className="text-xs text-midnight-950/45">{config.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer"
                className="flex h-9 w-9 items-center justify-center rounded-full text-midnight-950/60 transition-colors hover:bg-midnight-950/5 hover:text-midnight-950"
              >
                <IconClose className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
              {/* ——— Profil ——— */}
              {customer.profile ? (
                <section className="rounded-2xl border border-midnight-950/8 bg-ivory-50/60 p-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-midnight-950 font-display text-base font-bold text-gold-300">
                      {initials(customer.profile.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-midnight-950">
                        {customer.profile.name}
                      </p>
                      <p className="truncate text-xs text-midnight-950/50">
                        {customer.profile.phone}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditMode(!editMode)}
                      className="rounded-lg border border-midnight-950/15 px-3 py-1.5 text-xs font-medium text-midnight-950/70 transition-colors hover:border-gold-400/60 hover:text-midnight-950 cursor-pointer"
                    >
                      {editMode ? "Annuler" : "Modifier"}
                    </button>
                  </div>

                  {editMode && (
                    <div className="mt-4 space-y-3 border-t border-midnight-950/8 pt-4">
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Votre nom"
                        aria-label="Votre nom"
                        className="w-full rounded-xl border border-midnight-950/15 bg-white px-3.5 py-2.5 text-sm text-midnight-950 placeholder:text-midnight-950/30 focus:border-gold-400 focus:outline-none focus:ring-2 focus:ring-gold-400/30"
                      />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Votre téléphone"
                        aria-label="Votre téléphone"
                        className="w-full rounded-xl border border-midnight-950/15 bg-white px-3.5 py-2.5 text-sm text-midnight-950 placeholder:text-midnight-950/30 focus:border-gold-400 focus:outline-none focus:ring-2 focus:ring-gold-400/30"
                      />
                      <button
                        type="button"
                        onClick={saveProfile}
                        disabled={!name.trim() || !phone.trim()}
                        className="w-full rounded-xl bg-midnight-950 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-midnight-800 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                      >
                        Enregistrer
                      </button>
                    </div>
                  )}
                </section>
              ) : (
                <section className="rounded-2xl border border-midnight-950/8 bg-ivory-50/60 p-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-gold-600">
                    Créer mon compte
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-midnight-950/55">
                    Retrouvez plus facilement vos commandes passées.
                  </p>
                  <div className="mt-3 space-y-3">
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Votre nom"
                      aria-label="Votre nom"
                      className="w-full rounded-xl border border-midnight-950/15 bg-white px-3.5 py-2.5 text-sm text-midnight-950 placeholder:text-midnight-950/30 focus:border-gold-400 focus:outline-none focus:ring-2 focus:ring-gold-400/30"
                    />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Votre téléphone"
                      aria-label="Votre téléphone"
                      className="w-full rounded-xl border border-midnight-950/15 bg-white px-3.5 py-2.5 text-sm text-midnight-950 placeholder:text-midnight-950/30 focus:border-gold-400 focus:outline-none focus:ring-2 focus:ring-gold-400/30"
                    />
                    <button
                      type="button"
                      onClick={saveProfile}
                      disabled={!name.trim() || !phone.trim()}
                      className="w-full rounded-xl bg-midnight-950 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-midnight-800 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                    >
                      Créer mon compte
                    </button>
                  </div>
                </section>
              )}

              {/* ——— Commandes ——— */}
              <section>
                <h3 className="font-mono text-[10px] uppercase tracking-[0.18em] text-midnight-950/50">
                  Mes commandes ({customer.orders.length})
                </h3>

                {customer.orders.length === 0 ? (
                  <div className="mt-3 rounded-2xl border border-dashed border-midnight-950/15 p-6 text-center">
                    <IconBox className="mx-auto h-6 w-6 text-midnight-950/25" />
                    <p className="mt-2 text-sm text-midnight-950/50">
                      Aucune commande pour le moment.
                    </p>
                  </div>
                ) : (
                  <ul className="mt-3 space-y-3">
                    {customer.orders.map((order) => {
                      const expanded = openOrderId === order.id;
                      return (
                        <li
                          key={order.id}
                          className="overflow-hidden rounded-2xl border border-midnight-950/8 bg-white"
                        >
                          <button
                            type="button"
                            onClick={() => setOpenOrderId(expanded ? null : order.id)}
                            aria-expanded={expanded}
                            className="flex w-full items-center justify-between gap-3 p-4 text-left transition-colors hover:bg-ivory-50/50 cursor-pointer"
                          >
                            <span className="min-w-0">
                              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-gold-600">
                                {order.ref}
                              </span>
                              <span className="mt-0.5 block truncate text-xs text-midnight-950/50">
                                {order.items.map((i) => `${i.qty}× ${i.name}`).join(", ")} ·{" "}
                                {order.createdAt}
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
                            <div className="space-y-2 border-t border-midnight-950/8 p-4">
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
                              <div className="flex items-center justify-between border-t border-midnight-950/8 pt-2 text-sm">
                                <span className="text-midnight-950/60">Livraison</span>
                                <span className="font-medium text-midnight-950">
                                  {order.deliveryName} —{" "}
                                  {order.deliveryPrice === 0
                                    ? "Gratuite"
                                    : formatPrice(order.deliveryPrice)}
                                </span>
                              </div>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>

            {/* Lien vers l'espace complet (historique RÉEL par téléphone) */}
            <div className="border-t border-midnight-950/10 px-6 py-4">
              <Link
                href="/boutique/mon-compte"
                onClick={onClose}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-midnight-950/15 px-4 py-3 text-sm font-medium text-midnight-950/70 transition-colors hover:border-gold-400/60 hover:text-midnight-950"
              >
                <IconUser className="h-4 w-4" />
                Voir mon espace complet
              </Link>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default ClientAccount;
