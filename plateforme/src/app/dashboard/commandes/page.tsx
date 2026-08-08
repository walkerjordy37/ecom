"use client";

import { useMemo, useState } from "react";
import { useOrders } from "@/hooks/useOrders";
import { PageHeader } from "@/components/dashboard/ui/PageHeader";
import { DashboardCard, CardHeader } from "@/components/dashboard/ui/DashboardCard";
import { StatusBadge, PaymentBadge } from "@/components/dashboard/ui/Badges";
import { Avatar } from "@/components/dashboard/ui/Avatar";
import { Modal } from "@/components/dashboard/ui/Modal";
import { Toast } from "@/components/dashboard/ui/Toast";
import { EmptyState } from "@/components/dashboard/ui/EmptyState";
import { TableSkeleton } from "@/components/dashboard/ui/Skeleton";
import { Field, TextInput, SelectInput } from "@/components/dashboard/ui/Field";
import { Icon } from "@/components/dashboard/icons";
import { formatFcfa, cn } from "@/lib/utils";
import { OrderStatus, PaymentMethod } from "@/types/dashboard";
import AssetImage from "@/components/ui/AssetImage";

type StatusTab = "all" | OrderStatus;

const STATUS_TABS: Array<{ value: StatusTab; label: string }> = [
  { value: "all", label: "Toutes" },
  { value: "pending", label: "En attente" },
  { value: "whatsapp_confirmed", label: "Confirmées" },
  { value: "shipping", label: "En livraison" },
  { value: "delivered", label: "Livrées" },
  { value: "cancelled", label: "Annulées" },
];

/** Priorité d'affichage : ce qui demande une action du vendeur apparaît en premier */
const STATUS_PRIORITY: Record<OrderStatus, number> = {
  pending: 0,
  whatsapp_confirmed: 1,
  shipping: 2,
  delivered: 3,
  cancelled: 4,
};

/** Statuts « à traiter » — surlignés pour être repérés d'un coup d'œil */
const ACTION_STATUSES: OrderStatus[] = ["pending", "whatsapp_confirmed", "shipping"];

const STATUS_OPTIONS: Array<{ value: OrderStatus; label: string }> = [
  { value: "pending", label: "En attente" },
  { value: "whatsapp_confirmed", label: "Confirmée" },
  { value: "shipping", label: "En livraison" },
  { value: "delivered", label: "Livrée" },
  { value: "cancelled", label: "Annulée" },
];

const PRODUCT_SUGGESTIONS = [
  "Tissu Wax Bazin Super VIP",
  "Beurre de Karité Pur 500g",
  "Smartphone Android Dual SIM",
  "Robe Kente Traditionnelle",
  "Bijoux Artisanaux Dorés",
  "Pagne Fancy & Accessoires",
];

export default function CommandesPage() {
  const { data, loading, updateStatus, addOrder } = useOrders();
  const [tab, setTab] = useState<StatusTab>("all");
  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Formulaire nouvelle commande
  const [form, setForm] = useState({
    customerName: "",
    customerPhone: "",
    city: "",
    productName: "",
    quantity: "1",
    unitPrice: "0",
    paymentMethod: "mobile_money" as PaymentMethod,
  });

  const filtered = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data
      .filter((o) => {
        const matchTab = tab === "all" || o.status === tab;
        const matchQuery =
          !q ||
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.productName.toLowerCase().includes(q) ||
          o.city.toLowerCase().includes(q);
        return matchTab && matchQuery;
      })
      .sort(
        (a, b) =>
          STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status] ||
          b.totalPriceFcfa - a.totalPriceFcfa
      );
  }, [data, tab, query]);

  const counts = useMemo(() => {
    const c: Record<StatusTab, number> = {
      all: data?.length ?? 0,
      pending: 0,
      whatsapp_confirmed: 0,
      shipping: 0,
      delivered: 0,
      cancelled: 0,
    };
    data?.forEach((o) => {
      c[o.status] += 1;
    });
    return c;
  }, [data]);

  const totalDisplayed = useMemo(
    () => filtered.reduce((sum, o) => sum + o.totalPriceFcfa, 0),
    [filtered]
  );

  const handleStatusChange = async (orderId: string, status: OrderStatus) => {
    await updateStatus(orderId, status);
    setToast("Statut de la commande mis à jour.");
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Math.max(1, parseInt(form.quantity, 10) || 1);
    const price = Math.max(0, parseInt(form.unitPrice, 10) || 0);
    if (!form.customerName.trim() || !form.productName.trim()) return;

    const created = await addOrder({
      customerName: form.customerName.trim(),
      customerPhone: form.customerPhone.trim() || "+225 00 00 00 00 00",
      city: form.city.trim() || "Abidjan",
      country: "Côte d'Ivoire",
      productName: form.productName.trim(),
      quantity: qty,
      totalPriceFcfa: qty * price,
      paymentMethod: form.paymentMethod,
    });
    setModalOpen(false);
    setForm({
      customerName: "",
      customerPhone: "",
      city: "",
      productName: "",
      quantity: "1",
      unitPrice: "0",
      paymentMethod: "mobile_money",
    });
    setToast(`Commande ${created.orderNumber} créée avec succès.`);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Gestion"
        title="Commandes"
        description="Suivez et préparez chaque commande, de la confirmation à la livraison."
        actions={
          <>
            <button
              onClick={() => setToast("Exportation du rapport PDF lancée.")}
              className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-medium text-ink-700 shadow-sm transition-all hover:border-gold-mid hover:text-gold-strong active:scale-95"
            >
              <Icon name="download" size={14} /> Exporter
            </button>
            <button
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-2 rounded-xl bg-ink-950 px-3.5 py-2 text-xs font-semibold text-white shadow-md shadow-ink-950/15 transition-all hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-700/20 active:scale-95"
            >
              <Icon name="plus" size={14} strokeWidth={2.2} /> Nouvelle commande
            </button>
          </>
        }
      />

      {/* Filtres */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-line bg-surface p-1 shadow-sm shadow-ink-950/[0.02]">
          {STATUS_TABS.map((t) => (
            <button
              key={t.value}
              onClick={() => setTab(t.value)}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-[11px] transition-colors",
                tab === t.value
                  ? "bg-blue-700 font-semibold text-white shadow-sm shadow-blue-700/20"
                  : "text-ink-600 hover:text-ink-950"
              )}
            >
              {t.label}
              <span
                className={cn(
                  "rounded-full px-1.5 font-mono text-[10px]",
                  tab === t.value ? "bg-white/15 text-white" : "bg-ink-100 text-ink-500"
                )}
              >
                {counts[t.value]}
              </span>
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Icon name="search" size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher client, commande, produit…"
            className="w-full rounded-xl border border-line bg-surface py-2 pl-9 pr-3 text-xs text-ink-950 placeholder-ink-400 shadow-sm transition-colors focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-100"
          />
        </div>
      </div>

      <DashboardCard className="p-6">
        <CardHeader
          title={`${filtered.length} commande${filtered.length > 1 ? "s" : ""}`}
          subtitle={query || tab !== "all" ? "Résultat du filtre actif" : "Toutes les commandes"}
          action={
            <span className="rounded-xl border border-gold-soft bg-gold-wash px-3 py-1.5 font-mono text-xs font-semibold text-gold-strong">
              {formatFcfa(totalDisplayed)}
            </span>
          }
        />

        {loading || !data ? (
          <div className="mt-2">
            <TableSkeleton rows={6} cols={6} />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="orders"
            title="Aucune commande trouvée"
            description="Essayez un autre filtre ou une autre recherche, ou créez une nouvelle commande."
            action={
              <button
                onClick={() => setModalOpen(true)}
                className="flex items-center gap-2 rounded-xl bg-ink-950 px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-blue-700 active:scale-95"
              >
                <Icon name="plus" size={14} strokeWidth={2.2} /> Nouvelle commande
              </button>
            }
          />
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs text-ink-700">
              <thead className="border-b border-line font-mono text-[10px] uppercase tracking-wider text-ink-500">
                <tr>
                  <th className="px-2 py-3">COMMANDE</th>
                  <th className="px-2 py-3">CLIENT</th>
                  <th className="px-2 py-3">PRODUIT</th>
                  <th className="px-2 py-3">PAIEMENT</th>
                  <th className="px-2 py-3 text-right">TOTAL</th>
                  <th className="px-2 py-3">STATUT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {filtered.map((order) => (
                  <tr
                    key={order.id}
                    className={cn(
                      "group transition-colors hover:bg-ink-50/70",
                      ACTION_STATUSES.includes(order.status) && "bg-gold-wash/30"
                    )}
                  >
                    <td className="px-2 py-3.5">
                      <p className="font-mono font-semibold text-gold-strong">{order.orderNumber}</p>
                      <p className="mt-0.5 text-[10px] text-ink-400">{order.createdAt}</p>
                    </td>

                    <td className="px-2 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={order.customerName} size="sm" />
                        <div>
                          <p className="font-medium text-ink-950 transition-colors group-hover:text-gold-strong">
                            {order.customerName}
                          </p>
                          <p className="flex items-center gap-1 text-[10px] text-ink-400">
                            <Icon name="mapPin" size={10} /> {order.city}, {order.country}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-2 py-3.5">
                      <div className="flex items-center gap-2.5">
                        {order.productImage ? (
                          <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-line bg-ink-50">
                            <AssetImage src={order.productImage} alt={order.productName} sizes="36px" label="Produit" />
                          </span>
                        ) : null}
                        <div>
                          <p className="max-w-44 truncate font-medium text-ink-950">{order.productName}</p>
                          <p className="text-[10px] text-ink-400">Qté : {order.quantity}</p>
                        </div>
                      </div>
                    </td>

                    <td className="px-2 py-3.5">
                      <PaymentBadge method={order.paymentMethod} />
                    </td>

                    <td className="px-2 py-3.5 text-right font-mono font-bold text-ink-950">
                      {formatFcfa(order.totalPriceFcfa)}
                    </td>

                    <td className="px-2 py-3.5">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={order.status} />
                        <select
                          value={order.status}
                          onChange={(e) => handleStatusChange(order.id, e.target.value as OrderStatus)}
                          aria-label={`Changer le statut de ${order.orderNumber}`}
                          className="cursor-pointer rounded-lg border border-line bg-ink-50 px-1.5 py-1 font-mono text-[10px] text-ink-600 transition-colors hover:border-gold-mid hover:text-gold-strong focus:outline-none focus:ring-1 focus:ring-blue-100"
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      {order.status === "cancelled" && order.cancellationReason ? (
                        <p
                          className="mt-1.5 max-w-52 truncate rounded-lg bg-red-50 px-2 py-1 text-[10px] leading-snug text-red-600"
                          title={order.cancellationReason}
                        >
                          Motif : {order.cancellationReason}
                        </p>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DashboardCard>

      {/* Modale nouvelle commande */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Nouvelle commande"
        subtitle="Enregistrez une commande reçue par téléphone"
        size="lg"
      >
        <form onSubmit={handleCreate} className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nom du client">
              <TextInput
                required
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                placeholder="Ex. Awa Diallo"
              />
            </Field>
            <Field label="Téléphone">
              <TextInput
                value={form.customerPhone}
                onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                placeholder="+225 07 00 00 00 00"
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Ville">
              <TextInput
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="Ex. Abidjan (Cocody)"
              />
            </Field>
            <Field label="Produit" hint="Suggestions depuis votre catalogue">
              <TextInput
                required
                list="produit-suggestions"
                value={form.productName}
                onChange={(e) => setForm({ ...form, productName: e.target.value })}
                placeholder="Nom du produit"
              />
              <datalist id="produit-suggestions">
                {PRODUCT_SUGGESTIONS.map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Quantité">
              <TextInput
                type="number"
                min={1}
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              />
            </Field>
            <Field label="Prix unitaire (FCFA)">
              <TextInput
                type="number"
                min={0}
                value={form.unitPrice}
                onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
                placeholder="0"
              />
            </Field>
            <Field label="Paiement">
              <SelectInput
                value={form.paymentMethod}
                onChange={(e) => setForm({ ...form, paymentMethod: e.target.value as PaymentMethod })}
              >
                <option value="mobile_money">Mobile Money</option>
                <option value="cash_on_delivery">À la livraison</option>
                <option value="whatsapp_direct">Directe</option>
                <option value="card">Carte</option>
              </SelectInput>
            </Field>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-gold-soft bg-gold-wash px-4 py-3">
            <span className="font-mono text-[10px] uppercase tracking-widest text-ink-500">Total</span>
            <span className="font-display text-lg font-bold text-gold-strong">
              {formatFcfa(
                Math.max(0, parseInt(form.quantity, 10) || 0) * Math.max(0, parseInt(form.unitPrice, 10) || 0)
              )}
            </span>
          </div>

          <div className="mt-1 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-line px-4 py-2 text-xs font-medium text-ink-600 transition-colors hover:border-ink-300 hover:text-ink-950"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="flex items-center gap-2 rounded-xl bg-ink-950 px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-700/20 active:scale-95"
            >
              <Icon name="check" size={14} strokeWidth={2.2} /> Créer la commande
            </button>
          </div>
        </form>
      </Modal>

      <Toast message={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
