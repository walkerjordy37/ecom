import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { products } from "@/constants/store";
import { resetShopConfig, updateShopConfig } from "@/lib/shopConfig";
import CartProvider, { useCart } from "./CartProvider";
import CartDrawer from "./CartDrawer";

/** Bouton de test qui ajoute un produit puis ouvre le panier */
function AddProduct({ productId }: { productId: string }) {
  const { add, openCart } = useCart();
  const product = products.find((p) => p.id === productId)!;
  return (
    <button
      type="button"
      onClick={() => {
        add(product);
        openCart();
      }}
    >
      add-{productId}
    </button>
  );
}

/** Bouton de test qui ouvre le tiroir sans rien ajouter */
function OpenCartButton() {
  const { openCart } = useCart();
  return (
    <button type="button" onClick={openCart}>
      open-cart
    </button>
  );
}

function renderDrawer() {
  return render(
    <CartProvider>
      <AddProduct productId="smartphone-pro" />
      <OpenCartButton />
      <CartDrawer />
    </CartProvider>
  );
}

/** Sélectionne le pack Premium puis passe à l'étape coordonnées */
async function goToCheckout(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "add-smartphone-pro" }));
  const premiumBtn = screen.getByRole("button", { name: /Premium.*5 000 FCFA/ });
  await user.click(premiumBtn);
  await user.click(screen.getByRole("button", { name: "Passer la commande" }));
}

describe("CartDrawer", () => {
  // Chaque test repart d'une config propre (sans numéro WhatsApp par défaut)
  afterEach(() => {
    resetShopConfig();
  });
  it("affiche l'état vide avec une invitation à voir les produits", async () => {
    const user = userEvent.setup();
    renderDrawer();

    // Le tiroir n'apparaît qu'une fois ouvert
    await user.click(screen.getByRole("button", { name: "open-cart" }));

    expect(screen.getByText("Votre panier est vide")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Voir les produits" })
    ).toBeInTheDocument();
  });

  it("affiche le produit ajouté avec sa variante et le prix FCFA", async () => {
    const user = userEvent.setup();
    renderDrawer();

    await user.click(screen.getByRole("button", { name: "add-smartphone-pro" }));

    expect(screen.getByText("Smartphone Pro")).toBeInTheDocument();
    expect(screen.getByText("Noir")).toBeInTheDocument(); // première variante
    // Le prix de la ligne, le sous-total et le total affichent tous 350 000 FCFA
    const prices = screen.getAllByText("350 000 FCFA");
    expect(prices.length).toBeGreaterThanOrEqual(2);
  });

  it("permet de retirer une ligne du panier", async () => {
    const user = userEvent.setup();
    renderDrawer();

    await user.click(screen.getByRole("button", { name: "add-smartphone-pro" }));
    expect(screen.getByText("Smartphone Pro")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Retirer Smartphone Pro" })
    );

    expect(screen.queryByText("Smartphone Pro")).not.toBeInTheDocument();
    expect(screen.getByText("Votre panier est vide")).toBeInTheDocument();
  });

  it("propose les packs de livraison et interdit la commande sans choix", async () => {
    const user = userEvent.setup();
    renderDrawer();

    await user.click(screen.getByRole("button", { name: "add-smartphone-pro" }));

    // Le sélecteur de livraison est visible
    expect(screen.getByText("Mode de livraison")).toBeInTheDocument();
    expect(screen.getByText("Obligatoire")).toBeInTheDocument();
    expect(screen.getByText("Standard")).toBeInTheDocument();
    expect(screen.getByText("Premium")).toBeInTheDocument();

    // Tenter de passer commande sans choisir la livraison → message d'erreur
    await user.click(screen.getByRole("button", { name: "Passer la commande" }));
    expect(
      screen.getByText("Veuillez choisir un mode de livraison avant de continuer.")
    ).toBeInTheDocument();
  });

  it("permet de sélectionner un pack et d'atteindre l'étape coordonnées", async () => {
    const user = userEvent.setup();
    renderDrawer();

    await user.click(screen.getByRole("button", { name: "add-smartphone-pro" }));

    // Choisir le pack Premium (le nom accessible inclut badge + description + prix)
    const premiumBtn = screen.getByRole("button", { name: /Premium.*5 000 FCFA/ });
    await user.click(premiumBtn);

    // Passer à l'étape coordonnées
    await user.click(screen.getByRole("button", { name: "Passer la commande" }));

    // L'étape coordonnées est visible
    expect(screen.getByText("Vos coordonnées")).toBeInTheDocument();
    expect(screen.getByText("Récapitulatif")).toBeInTheDocument();
    expect(screen.getByText("Confirmer et payer")).toBeInTheDocument();
  });

  it("remplace « Confirmer et payer » par le lien wa.me quand la boutique a un numéro WhatsApp", async () => {
    updateShopConfig({ whatsappNumber: "+2250700000000" });
    const user = userEvent.setup();
    renderDrawer();
    await goToCheckout(user);

    // Le bouton standard a disparu au profit d'un lien WhatsApp
    const waLink = screen.getByRole("link", { name: "Commander sur WhatsApp" });
    expect(screen.queryByText("Confirmer et payer")).not.toBeInTheDocument();

    // Le lien pointe vers wa.me avec le numéro assaini + le message pré-rempli
    expect(waLink).toHaveAttribute("href", expect.stringContaining("wa.me/2250700000000"));
    expect(waLink).toHaveAttribute(
      "href",
      expect.stringContaining(encodeURIComponent("Smartphone Pro"))
    );
    expect(waLink).toHaveAttribute(
      "href",
      expect.stringContaining(encodeURIComponent("Bonjour Aziz Tech"))
    );
    expect(waLink).toHaveAttribute("target", "_blank");

    // Le message conserve ses sauts de paragraphe (accroche → articles → total)
    const decoded = decodeURIComponent(waLink.getAttribute("href") ?? "");
    expect(decoded).toContain(
      "Bonjour Aziz Tech ! Je souhaite commander :\n\n• 1× Smartphone Pro"
    );
    // Paragraphe livraison/total séparé du reste, puis formule finale isolée
    expect(decoded).toContain("FCFA\n\nLivraison : ");
    expect(decoded).toContain("\n\nMerci de me confirmer");
  });

  it("reste sur « Confirmer et payer » sans numéro WhatsApp (boutique standard)", async () => {
    const user = userEvent.setup();
    renderDrawer();
    await goToCheckout(user);

    expect(screen.getByText("Confirmer et payer")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Commander sur WhatsApp" })
    ).not.toBeInTheDocument();
  });
});