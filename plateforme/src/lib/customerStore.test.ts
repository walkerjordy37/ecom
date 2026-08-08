import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/http";
import { ordersApi } from "@/lib/api/orders";
import {
  cancelCustomerOrder,
  fetchOrderByReference,
  normalizeOrderRef,
} from "./customerStore";

vi.mock("@/lib/api/orders", () => ({
  ordersApi: {
    byReference: vi.fn(),
    cancel: vi.fn(),
  },
}));

const mockedByReference = vi.mocked(ordersApi.byReference);
const mockedCancel = vi.mocked(ordersApi.cancel);

/** Réponse backend minimale conforme à `ApiOrder` (contrat de toOrderView) */
const API_ORDER = {
  id: "order-1",
  orderNumber: "#AC-8901",
  customerName: "Awa Diallo",
  customerPhone: "+225 07 08 12 34 56",
  city: "Abidjan",
  country: "CI",
  status: "whatsapp_confirmed",
  paymentMethod: "whatsapp_direct",
  productName: "Chargeur Rapide 65W",
  quantity: 1,
  totalPriceFcfa: 22000,
  items: [
    {
      productName: "Chargeur Rapide 65W",
      variantLabel: undefined,
      quantity: 1,
      unitPrice: 20000,
    },
  ],
  deliveryName: "Standard",
  deliveryPrice: 2000,
  createdAt: "2026-08-01T10:00:00.000Z",
};

describe("normalizeOrderRef", () => {
  it("retire le # initial, les espaces et force la casse", () => {
    expect(normalizeOrderRef("#AC-8901")).toBe("AC-8901");
    expect(normalizeOrderRef("  ac-8901  ")).toBe("AC-8901");
    expect(normalizeOrderRef("# ac 8901")).toBe("AC8901");
  });
});

describe("fetchOrderByReference", () => {
  afterEach(() => {
    mockedByReference.mockReset();
  });

  it("normalise la référence et retourne la vue client mappée", async () => {
    mockedByReference.mockResolvedValue(API_ORDER as never);

    const view = await fetchOrderByReference(
      "boutique-1",
      "# ac-8901 ",
      "+225 07 08 12 34 56",
    );

    expect(mockedByReference).toHaveBeenCalledWith(
      "boutique-1",
      "AC-8901",
      "+225 07 08 12 34 56",
    );
    expect(view?.ref).toBe("#AC-8901");
    expect(view?.statusLabel).toBe("Confirmée (WhatsApp)");
    expect(view?.paymentLabel).toBe("WhatsApp");
    expect(view?.total).toBe(22000);
  });

  it("retourne null quand la commande n'existe pas (404)", async () => {
    mockedByReference.mockRejectedValue(
      new ApiError(404, "Commande introuvable") as never,
    );

    await expect(fetchOrderByReference("boutique-1", "#AC-8901")).resolves.toBeNull();
  });

  it("propage les autres erreurs (serveur, réseau…)", async () => {
    mockedByReference.mockRejectedValue(
      new ApiError(500, "Erreur serveur") as never,
    );
    await expect(fetchOrderByReference("boutique-1", "#AC-8901")).rejects.toThrow(
      "Erreur serveur",
    );

    mockedByReference.mockRejectedValue(new TypeError("fetch failed") as never);
    await expect(fetchOrderByReference("boutique-1", "#AC-8901")).rejects.toThrow(
      "fetch failed",
    );
  });
});

describe("cancelCustomerOrder", () => {
  afterEach(() => {
    mockedCancel.mockReset();
  });

  it("appelle l'API cancel et mappe la vue client mise à jour", async () => {
    const cancelled = {
      ...API_ORDER,
      status: "cancelled" as const,
    };
    mockedCancel.mockResolvedValue(cancelled as never);

    const view = await cancelCustomerOrder(
      "boutique-1",
      "order-1",
      "+225 07 08 12 34 56",
    );

    expect(mockedCancel).toHaveBeenCalledWith(
      "boutique-1",
      "order-1",
      "+225 07 08 12 34 56",
      undefined, // pas de motif
    );
    expect(view.status).toBe("cancelled");
    expect(view.statusLabel).toBe("Annulée");
  });

  it("transmet le motif optionnel à l'API cancel", async () => {
    const cancelled = {
      ...API_ORDER,
      status: "cancelled" as const,
      cancellationReason: "Changement de projet",
    };
    mockedCancel.mockResolvedValue(cancelled as never);

    const view = await cancelCustomerOrder(
      "boutique-1",
      "order-1",
      "+225 07 08 12 34 56",
      "Changement de projet",
    );

    expect(mockedCancel).toHaveBeenCalledWith(
      "boutique-1",
      "order-1",
      "+225 07 08 12 34 56",
      "Changement de projet",
    );
    expect(view.cancellationReason).toBe("Changement de projet");
  });

  it("propage les erreurs métier (ApiError)", async () => {
    mockedCancel.mockRejectedValue(
      new ApiError(
        400,
        "Cette commande ne peut plus être annulée",
      ) as never,
    );

    await expect(
      cancelCustomerOrder("boutique-1", "order-1", "+225 07 08 12 34 56"),
    ).rejects.toThrow("Cette commande ne peut plus être annulée");
  });
});