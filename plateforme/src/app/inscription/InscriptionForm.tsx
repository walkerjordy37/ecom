"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthShell, {
  AuthCheckbox,
  AuthDivider,
  AuthError,
  AuthInput,
  AuthLabel,
  AuthSubmit,
  SocialAuthButtons,
  type SocialProvider,
} from "@/components/auth/AuthShell";
import { registerAccount, socialSignIn } from "@/lib/accountStore";

export default function InscriptionForm() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    shopName: "",
    email: "",
    phone: "",
    password: "",
  });
  const [accepted, setAccepted] = useState(false);
  const [termsError, setTermsError] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [socialBusy, setSocialBusy] = useState<SocialProvider | null>(null);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  /** Connexion sociale — si un compte existe déjà, on le reconnecte */
  const handleSocial = (provider: SocialProvider) => {
    if (socialBusy) return;
    // Les conditions s'appliquent à tout mode de connexion
    if (!accepted) {
      setTermsError(true);
      return;
    }
    setTermsError(false);
    setSocialBusy(provider);
    setError(null);
    window.setTimeout(() => {
      const result = socialSignIn();
      if (!result.ok) {
        setError(result.error ?? "Connexion impossible.");
        setSocialBusy(null);
        return;
      }
      router.push("/dashboard");
    }, 700);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Erreur inline uniquement (près du champ, selon le design system)
    if (!accepted) {
      setTermsError(true);
      return;
    }
    setTermsError(false);
    if (!form.name.trim() || !form.shopName.trim() || !form.email.trim() || !form.password) {
      setError("Merci de renseigner tous les champs obligatoires.");
      return;
    }
    if (!form.email.includes("@")) {
      setError("Merci d'indiquer une adresse email valide.");
      return;
    }
    if (form.password.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    setError(null);
    setBusy(true);
    const result = await registerAccount(form);
    if (!result.ok) {
      setError(result.error ?? "Impossible de créer le compte.");
      setBusy(false);
      return;
    }
    router.push("/dashboard");
  };

  return (
    <AuthShell
      eyebrow="Espace Vendeur"
      title={
        <>
          Créez votre <span className="text-gold-300">boutique</span>
        </>
      }
      subtitle="Quelques minutes suffisent pour lancer votre vitrine en ligne."
      footer={
        <p>
          Déjà un compte ?{" "}
          <Link
            href="/connexion"
            className="font-semibold text-gold-300 underline-offset-4 transition-colors hover:text-gold-200 hover:underline"
          >
            Se connecter
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {/* Connexion sociale — reconnexion d'un compte existant */}
        <SocialAuthButtons
          onSelect={handleSocial}
          busy={socialBusy}
          note="La connexion via un service social arrive bientôt — utilisez votre email pour l'instant."
        />
        <AuthDivider />

        {error && <AuthError message={error} />}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <AuthLabel>Votre nom complet</AuthLabel>
            <AuthInput
              value={form.name}
              onChange={set("name")}
              placeholder="Ex. Awa Diallo"
              autoComplete="name"
            />
          </div>
          <div>
            <AuthLabel>Nom de la boutique</AuthLabel>
            <AuthInput
              value={form.shopName}
              onChange={set("shopName")}
              placeholder="Ex. Aziz Tech"
              autoComplete="organization"
            />
          </div>
        </div>

        <div>
          <AuthLabel>Email professionnel (Gmail pro)</AuthLabel>
          <AuthInput
            type="email"
            value={form.email}
            onChange={set("email")}
            placeholder="exemple@gmail.com"
            autoComplete="email"
          />
        </div>

        <div>
          <AuthLabel>Téléphone</AuthLabel>
          <AuthInput
            type="tel"
            value={form.phone}
            onChange={set("phone")}
            placeholder="+225 07 00 00 00 00"
            autoComplete="tel"
          />
        </div>

        <div>
          <AuthLabel>Mot de passe</AuthLabel>
          <AuthInput
            type="password"
            value={form.password}
            onChange={set("password")}
            placeholder="6 caractères minimum"
            autoComplete="new-password"
          />
        </div>

        {/* Conditions — obligatoires avant création */}
        <AuthCheckbox checked={accepted} onChange={setAccepted} error={termsError} />

        <div className="mt-1">
          <AuthSubmit busy={busy}>Créer ma boutique</AuthSubmit>
        </div>
      </form>
    </AuthShell>
  );
}
