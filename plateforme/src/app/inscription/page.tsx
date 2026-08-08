import type { Metadata } from "next";
import InscriptionForm from "./InscriptionForm";

export const metadata: Metadata = {
  title: "Créer ma boutique — Afrique Commerce OS",
  description:
    "Créez votre boutique en ligne en quelques minutes. Identité, produits, livraison et promotions : tout est configurable.",
};

export default function InscriptionPage() {
  return <InscriptionForm />;
}
