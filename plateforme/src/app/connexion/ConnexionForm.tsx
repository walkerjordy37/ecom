"use client";

import { useEffect, useState } from "react";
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
import { isLoggedIn, login, socialSignIn } from "@/lib/accountStore";

export default function ConnexionForm({
  closedNotice = false,
}: {
  /** Bandeau « boutique fermée » — transmis par la page (searchParams) */
  closedNotice?: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [termsError, setTermsError] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Fournisseur social en cours de connexion (spinner sur son bouton)
  const [socialBusy, setSocialBusy] = useState<SocialProvider | null>(null);

  // Déjà connecté ? Retour direct au dashboard.
  useEffect(() => {
    if (isLoggedIn()) router.replace("/dashboard");
  }, [router]);

  /** Connexion sociale — simulée (OAuth réel à brancher plus tard) */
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
    if (!email.trim() || !password) {
      setError("Merci de renseigner votre email et votre mot de passe.");
      return;
    }
    setError(null);
    setBusy(true);
    const result = await login(email, password);
    if (!result.ok) {
      setError(result.error ?? "Connexion impossible.");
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
          Bon retour <span className="text-gold-300">parmi nous</span>
        </>
      }
      subtitle="Connectez-vous pour piloter votre boutique."
      notice={
        closedNotice ? (
          <p
            role="status"
            className="rounded-2xl border border-red-400/25 bg-red-500/10 px-4 py-3 text-center text-xs font-medium text-red-300"
          >
            Votre boutique a été fermée définitivement. Les mêmes informations ne pourront pas
            être utilisées pour recréer un compte.
          </p>
        ) : undefined
      }
      footer={
        <p>
          Pas encore de boutique ?{" "}
          <Link
            href="/inscription"
            className="font-semibold text-gold-300 underline-offset-4 transition-colors hover:text-gold-200 hover:underline"
          >
            Créer ma boutique
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {/* Connexion sociale */}
        <SocialAuthButtons
          onSelect={handleSocial}
          busy={socialBusy}
          note="La connexion via un service social arrive bientôt — utilisez votre email pour l'instant."
        />
        <AuthDivider />

        {error && <AuthError message={error} />}

        <div>
          <AuthLabel>Adresse email</AuthLabel>
          <AuthInput
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="exemple@gmail.com"
            autoComplete="email"
          />
        </div>

        <div>
          <AuthLabel>Mot de passe</AuthLabel>
          <AuthInput
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Votre mot de passe"
            autoComplete="current-password"
          />
        </div>

        {/* Conditions — obligatoires avant connexion */}
        <AuthCheckbox checked={accepted} onChange={setAccepted} error={termsError} />

        <div className="mt-1">
          <AuthSubmit busy={busy}>Se connecter</AuthSubmit>
        </div>

        <p className="text-center text-[11px] text-ivory-50/40">
          Mot de passe oublié ? La réinitialisation arrive bientôt.
        </p>
      </form>
    </AuthShell>
  );
}
