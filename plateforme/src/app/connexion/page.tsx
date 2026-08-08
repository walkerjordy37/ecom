import type { Metadata } from "next";
import ConnexionForm from "./ConnexionForm";

export const metadata: Metadata = {
  title: "Connexion — Afrique Commerce OS",
  description: "Connectez-vous à votre espace vendeur Afrique Commerce OS.",
};

export default async function ConnexionPage({
  searchParams,
}: {
  searchParams: Promise<{ closed?: string }>;
}) {
  const params = await searchParams;
  return <ConnexionForm closedNotice={params.closed === "1"} />;
}
