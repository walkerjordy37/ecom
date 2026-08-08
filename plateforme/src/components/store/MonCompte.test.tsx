import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import MonCompte from "./MonCompte";
import {
  cancelCustomerOrder,
  fetchCustomerOrders,
  fetchOrderByReference,
  type CustomerOrderView,
} from "@/lib/customerStore";
import { ApiError } from "@/lib/api";

// ——— États contrôlables par les tests (vi.hoisted : visible dans les factories) ———
const catalogueState = vi.hoisted(() => ({
  boutiqueId: null as string | null,
  loaded: false,
  error: null as string | null,
}));
const customerState = vi.hoisted(() => ({
  profile: null as { name: string; phone: string } | null,
  orders: [] as unknown[],
}));

vi.mock("@/lib/useCatalogueStore", () => ({
  useCatalogueStore: () => catalogueState,
}));
vi.mock("@/lib/useCustomerStore", () => ({
  useCustomerStore: () => customerState,
}));
vi.mock("@/lib/useShopConfig", () => ({
  useShopConfig: () => ({ name: "Aziz Tech" }),
}));

// next/link : simple <a> sous test (pas de contexte Next)
vi.mock("next/link", () => {
  const MockLink = ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children?: ReactNode;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  );
  return { default: MockLink };
});

// customerStore : actions réseau mockées, helpers réels
vi.mock("@/lib/customerStore", async (importOriginal) => {
  const actual = await importOriginal<
    typeof import("@/lib/customerStore")
  >();
  return {
    ...actual,
    cancelCustomerOrder: vi.fn(),
    fetchCustomerOrders: vi.fn(),
    fetchOrderByReference: vi.fn(),
    saveCustomerProfile: vi.fn(),
  };
});

const mockedFetchByRef = vi.mocked(fetchOrderByReference);
const mockedCancel = vi.mocked(cancelCustomerOrder);

/** Vue commande telle que la renvoie fetchOrderByReference (statut annulable) */
const ORDER_VIEW: CustomerOrderView = {
  id: "order-1",
  ref: "#AC-8901",
  createdAt: "2026-08-01T10:00:00.000Z",
  dateLabel: "1 août",
  status: "whatsapp_confirmed",
  statusLabel: "Confirmée (WhatsApp)",
  paymentLabel: "WhatsApp",
  items: [
    {
      name: "Chargeur Rapide 65W",
      variantLabel: undefined,
      qty: 1,
      unitPrice: 20000,
    },
  ],
  deliveryName: "Standard",
  deliveryPrice: 2000,
  total: 22000,
};

async function searchByRef(
  user: ReturnType<typeof userEvent.setup>,
  ref: string,
) {
  await user.click(screen.getByRole("tab", { name: "Par n° de commande" }));
  await user.type(screen.getByLabelText(/Numéro de commande/), ref);
  await user.click(screen.getByRole("button", { name: "Suivre ma commande" }));
}

/** Déplie la carte de commande (clic sur l'en-tête qui contient le numéro) */
async function expandOrder(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: /#AC-8901/ }));
}

describe("MonCompte — suivi par numéro de commande", () => {
  beforeEach(() => {
    mockedFetchByRef.mockReset();
    mockedCancel.mockReset();
    vi.mocked(fetchCustomerOrders).mockClear();
    catalogueState.boutiqueId = "boutique-1";
    catalogueState.loaded = true;
    catalogueState.error = null;
    customerState.profile = null;
  });

  it("suit une commande par son numéro et affiche sa fiche", async () => {
    mockedFetchByRef.mockResolvedValue(ORDER_VIEW);
    const user = userEvent.setup();
    render(<MonCompte />);

    await searchByRef(user, "#AC-8901");

    expect(mockedFetchByRef).toHaveBeenCalledWith(
      "boutique-1",
      "AC-8901",
      undefined,
    );
    expect(await screen.findByText("#AC-8901")).toBeInTheDocument();
    expect(screen.getByText("Confirmée (WhatsApp)")).toBeInTheDocument();
    expect(screen.getByText("22 000 FCFA")).toBeInTheDocument();
  });

  it("affiche « introuvable » quand le numéro ne correspond à aucune commande", async () => {
    mockedFetchByRef.mockResolvedValue(null);
    const user = userEvent.setup();
    render(<MonCompte />);

    await searchByRef(user, "#AC-9999");

    expect(
      await screen.findByText(
        "Aucune commande trouvée pour ce numéro de commande.",
      ),
    ).toBeInTheDocument();
  });

  it("réinitialise les résultats en revenant au mode téléphone", async () => {
    mockedFetchByRef.mockResolvedValue(ORDER_VIEW);
    const user = userEvent.setup();
    render(<MonCompte />);

    await searchByRef(user, "#AC-8901");
    await screen.findByText("#AC-8901");

    await user.click(screen.getByRole("tab", { name: "Par téléphone" }));

    expect(screen.queryByText("#AC-8901")).not.toBeInTheDocument();
    expect(
      screen.getByText(/Entrez votre téléphone ci-dessus/),
    ).toBeInTheDocument();
  });

  it("rejoue la recherche par numéro (et non par téléphone) quand la boutique charge", async () => {
    customerState.profile = {
      name: "Awa Diallo",
      phone: "+225 07 08 12 34 56",
    };
    catalogueState.boutiqueId = null;
    catalogueState.loaded = false;
    mockedFetchByRef.mockResolvedValue(ORDER_VIEW);

    const user = userEvent.setup();
    const { rerender } = render(<MonCompte />);

    await searchByRef(user, "#AC-8901");
    expect(screen.getByText(/Chargement de la boutique/)).toBeInTheDocument();

    catalogueState.boutiqueId = "boutique-1";
    catalogueState.loaded = true;
    rerender(<MonCompte />);

    expect(await screen.findByText("#AC-8901")).toBeInTheDocument();
    expect(mockedFetchByRef).toHaveBeenCalledWith(
      "boutique-1",
      "AC-8901",
      "+225 07 08 12 34 56",
    );      expect(fetchCustomerOrders).not.toHaveBeenCalled();
    });

    it("stoppe le polling au changement de mode (pas de crash)", async () => {
      mockedFetchByRef.mockResolvedValue(ORDER_VIEW);
      const user = userEvent.setup();
      render(<MonCompte />);

      await searchByRef(user, "#AC-8901");
      expect(mockedFetchByRef).toHaveBeenCalledTimes(1);

      // Changement de mode → le cleanup de l'effet ne doit pas planter
      mockedFetchByRef.mockClear();
      await user.click(screen.getByRole("tab", { name: "Par téléphone" }));
      // Le polling est nettoyé, pas de nouvelle requête lancée
      expect(mockedFetchByRef).not.toHaveBeenCalled();
    });

  // ——— Annulation ———
  describe("annulation", () => {
    beforeEach(() => {
      customerState.profile = {
        name: "Awa Diallo",
        phone: "+225 07 08 12 34 56",
      };
    });

    it("affiche le bouton d'annulation pour une commande annulable et déclenche l'API", async () => {
      mockedFetchByRef.mockResolvedValue(ORDER_VIEW);
      mockedCancel.mockResolvedValue({
        ...ORDER_VIEW,
        status: "cancelled",
        statusLabel: "Annulée",
      });
      const user = userEvent.setup();
      render(<MonCompte />);

      await searchByRef(user, "#AC-8901");
      await expandOrder(user);

      // Bouton visible dans la carte dépliée
      await user.click(screen.getByText("Annuler la commande"));
      expect(
        screen.getByText("Confirmer l'annulation"),
      ).toBeInTheDocument();

      await user.click(screen.getByText("Confirmer l'annulation"));

      // La carte se met à jour avec le statut « Annulée »
      expect(await screen.findByText("Annulée")).toBeInTheDocument();
      expect(
        screen.getByText(/Commande #AC-8901 annulée/),
      ).toBeInTheDocument();
      expect(mockedCancel).toHaveBeenCalledWith(
        "boutique-1",
        "order-1",
        "+225 07 08 12 34 56",
        undefined, // pas de motif
      );
    });

    it("transmet le motif saisi et l'affiche après annulation", async () => {
      mockedFetchByRef.mockResolvedValue(ORDER_VIEW);
      mockedCancel.mockResolvedValue({
        ...ORDER_VIEW,
        status: "cancelled",
        statusLabel: "Annulée",
        cancellationReason: "Changement de projet",
      });
      const user = userEvent.setup();
      render(<MonCompte />);

      await searchByRef(user, "#AC-8901");
      await expandOrder(user);
      await user.click(screen.getByText("Annuler la commande"));

      // Le champ « Motif (facultatif) » est présent dans la confirmation
      const reasonField = screen.getByLabelText(/Motif.*facultatif/);
      await user.type(reasonField, "Changement de projet");
      await user.click(screen.getByText("Confirmer l'annulation"));

      expect(mockedCancel).toHaveBeenCalledWith(
        "boutique-1",
        "order-1",
        "+225 07 08 12 34 56",
        "Changement de projet",
      );
      // Le motif est affiché dans la carte annulée
      expect(
        await screen.findByText("Changement de projet"),
      ).toBeInTheDocument();
    });

    it("affiche le motif d'annulation d'une commande déjà annulée avec motif", async () => {
      mockedFetchByRef.mockResolvedValue({
        ...ORDER_VIEW,
        status: "cancelled",
        statusLabel: "Annulée",
        cancellationReason: "Délai trop long",
      });
      const user = userEvent.setup();
      render(<MonCompte />);
      await searchByRef(user, "#AC-8901");
      await expandOrder(user);

      expect(await screen.findByText("Délai trop long")).toBeInTheDocument();
    });

    it("masque le bouton pour une commande livrée", async () => {
      mockedFetchByRef.mockResolvedValue({
        ...ORDER_VIEW,
        status: "delivered",
        statusLabel: "Livrée",
      });
      const user = userEvent.setup();
      render(<MonCompte />);
      await searchByRef(user, "#AC-8901");
      await expandOrder(user);

      expect(
        screen.queryByText("Annuler la commande"),
      ).not.toBeInTheDocument();
    });

    it("affiche un message d'invite quand le téléphone est inconnu", async () => {
      customerState.profile = null; // pas de profil → pas de téléphone
      mockedFetchByRef.mockResolvedValue(ORDER_VIEW);
      const user = userEvent.setup();
      render(<MonCompte />);
      await searchByRef(user, "#AC-8901");
      await expandOrder(user);

      expect(
        screen.getByText(/identifiez-vous.*par téléphone/),
      ).toBeInTheDocument();
      expect(
        screen.queryByText("Annuler la commande"),
      ).not.toBeInTheDocument();
    });

    it("affiche l'erreur métier du backend quand l'annulation échoue", async () => {
      mockedFetchByRef.mockResolvedValue(ORDER_VIEW);
      mockedCancel.mockRejectedValue(
        new ApiError(400, "Cette commande ne peut plus être annulée"),
      );
      const user = userEvent.setup();
      render(<MonCompte />);
      await searchByRef(user, "#AC-8901");
      await expandOrder(user);

      await user.click(screen.getByText("Annuler la commande"));
      await user.click(screen.getByText("Confirmer l'annulation"));

      expect(
        await screen.findByText(
          "Cette commande ne peut plus être annulée",
        ),
      ).toBeInTheDocument();
    });
  });
});