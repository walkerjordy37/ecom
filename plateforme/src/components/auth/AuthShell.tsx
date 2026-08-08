"use client";

import Link from "next/link";

interface AuthShellProps {
  eyebrow: string;
  title: React.ReactNode;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
  /** Bandeau d'information sous le logo (ex. boutique fermée) */
  notice?: React.ReactNode;
}

/** Champ de saisie du formulaire d'authentification (fond sombre premium) */
export function AuthInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className="w-full rounded-xl border border-gold-400/20 bg-midnight-950/60 px-4 py-3 text-sm text-ivory-50 placeholder-ivory-50/30 shadow-inner shadow-black/20 transition-colors focus:border-gold-400/70 focus:outline-none focus:ring-1 focus:ring-gold-400/40"
    />
  );
}

/** Libellé mono au-dessus des champs */
export function AuthLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-400/80">
      {children}
    </span>
  );
}

/** Erreur de formulaire (sous les champs) */
export function AuthError({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="rounded-xl border border-red-400/25 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-300"
    >
      {message}
    </p>
  );
}

/**
 * Séparateur « ou » — sépare la connexion sociale du formulaire email.
 */
export function AuthDivider() {
  return (
    <div className="flex items-center gap-3" aria-hidden="true">
      <span className="h-px flex-1 bg-white/10" />
      <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-ivory-50/40">
        ou
      </span>
      <span className="h-px flex-1 bg-white/10" />
    </div>
  );
}

/* ——— Icônes de marques (Simple Icons style, SVG) ——— */

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M21.35 12.2c0-.7-.06-1.36-.18-2H12v3.98h5.24a4.5 4.5 0 0 1-1.95 2.95v2.45h3.15c1.85-1.7 2.91-4.2 2.91-7.38z"
      />
      <path
        fill="#EA4335"
        d="M12 22c2.64 0 4.86-.87 6.48-2.35l-3.15-2.45c-.87.59-1.99.94-3.33.94-2.56 0-4.73-1.73-5.5-4.06H3.25v2.53A10 10 0 0 0 12 22z"
      />
      <path
        fill="#4285F4"
        d="M6.5 14.08a5.99 5.99 0 0 1 0-3.83V7.72H3.25a10.02 10.02 0 0 0 0 9.42l3.25-2.53v-.53z"
      />
      <path
        fill="#34A853"
        d="M12 6.35c1.44 0 2.73.5 3.74 1.47l2.8-2.8A8.99 8.99 0 0 0 12 3.24c-3.87 0-7.2 2.2-8.75 5.4l3.25 2.53C7.27 8.08 9.44 6.35 12 6.35z"
      />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true">
      <path d="M16.36 12.94c0-2.25 1.84-3.33 1.92-3.38-1.05-1.53-2.68-1.74-3.26-1.76-1.39-.14-2.7.82-3.4.82-.7 0-1.79-.8-2.94-.78-1.51.02-2.9.88-3.68 2.23-1.57 2.72-.4 6.74 1.13 8.95.75 1.08 1.64 2.3 2.8 2.26 1.13-.05 1.55-.73 2.92-.73s1.75.73 2.94.71c1.21-.02 1.98-1.11 2.72-2.2.86-1.25 1.21-2.46 1.23-2.52-.03-.02-2.36-.9-2.38-3.6zm-2.23-6.56c.62-.75 1.04-1.79.92-2.83-.9.04-1.98.6-2.62 1.35-.58.67-1.08 1.73-.95 2.75 1 .08 2.03-.51 2.65-1.27z" />
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path fill="#F25022" d="M1 1h10v10H1z" />
      <path fill="#7FBA00" d="M13 1h10v10H13z" />
      <path fill="#00A4EF" d="M1 13h10v10H1z" />
      <path fill="#FFB900" d="M13 13h10v10H13z" />
    </svg>
  );
}

export type SocialProvider = "google" | "apple" | "microsoft";

const PROVIDERS: Array<{ id: SocialProvider; label: string; icon: React.ReactNode }> = [
  { id: "google", label: "Google", icon: <GoogleIcon /> },
  { id: "apple", label: "Apple", icon: <AppleIcon /> },
  { id: "microsoft", label: "Microsoft", icon: <MicrosoftIcon /> },
];

/**
 * Boutons « Continuer avec … » — zones tactiles ≥ 44px (UX mobile), icônes de
 * marque SVG, état de chargement sur le fournisseur en cours. La connexion est
 * simulée (OAuth réel à brancher plus tard).
 */
export function SocialAuthButtons({
  onSelect,
  busy,
  note,
}: {
  onSelect: (provider: SocialProvider) => void;
  /** Fournisseur en cours de connexion (spinner), ou null */
  busy: SocialProvider | null;
  note?: string;
}) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="grid gap-2.5 sm:grid-cols-3">
        {PROVIDERS.map((provider) => {
          const isBusy = busy === provider.id;
          return (
            <button
              key={provider.id}
              type="button"
              onClick={() => onSelect(provider.id)}
              disabled={busy !== null}
              aria-label={`Continuer avec ${provider.label}`}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm font-medium text-ivory-50/85 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-gold-400/40 hover:bg-white/10 hover:text-ivory-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {isBusy ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-ivory-50/30 border-t-ivory-50" />
              ) : (
                provider.icon
              )}
              <span>{provider.label}</span>
            </button>
          );
        })}
      </div>
      {note && (
        <p className="text-center text-[11px] leading-relaxed text-ivory-50/45">{note}</p>
      )}
    </div>
  );
}

/**
 * Case d'acceptation des conditions — obligatoire avant la connexion.
 * Erreur inline (rouge) quand on tente de soumettre sans cocher.
 */
export function AuthCheckbox({
  checked,
  onChange,
  error,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: boolean;
}) {
  return (
    <div>
      <label className="flex min-h-[44px] cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          aria-invalid={error || undefined}
          className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-gold-400/40 bg-midnight-950/60 accent-gold-400 focus:outline-none focus:ring-2 focus:ring-gold-400/40"
        />
        <span className="text-xs leading-relaxed text-ivory-50/60">
          J&apos;accepte les{" "}
          <span className="font-medium text-gold-300 underline underline-offset-4">
            conditions d&apos;utilisation
          </span>{" "}
          et la{" "}
          <span className="font-medium text-gold-300 underline underline-offset-4">
            politique de confidentialité
          </span>
          .
        </span>
      </label>
      {error && (
        <p role="alert" className="mt-1 text-xs font-medium text-red-300">
          Veuillez accepter les conditions pour continuer.
        </p>
      )}
    </div>
  );
}

/** Coquille premium des pages Connexion / Inscription */
export default function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
  footer,
  notice,
}: AuthShellProps) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-midnight-950 px-4 py-14 sm:px-6">
      {/* Fond : grille dorée + halos de lumière */}
      <div className="pointer-events-none absolute inset-0 gold-grid" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -top-24 left-1/2 h-96 w-[42rem] -translate-x-1/2 rounded-full bg-gold-400/10 blur-[130px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-28 -right-24 h-80 w-80 rounded-full bg-midnight-700/70 blur-[110px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.05] film-grain"
        aria-hidden="true"
      />

      <div className="relative w-full max-w-md">
        {/* Marque */}
        <Link href="/" className="mb-9 flex items-center justify-center gap-3" aria-label="Afrique Commerce OS — accueil">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold-400/40 bg-gold-400/10 font-display text-base font-bold text-gold-300 transition-colors hover:bg-gold-400 hover:text-midnight-950">
            AC
          </span>
          <span className="font-display text-lg font-semibold tracking-wide text-ivory-50">
            Afrique Commerce <span className="text-gold-300">OS</span>
          </span>
        </Link>

        {notice && <div className="mb-5">{notice}</div>}

        {/* Carte */}
        <div className="rounded-3xl border border-gold-400/15 bg-midnight-900/70 p-6 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-8">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-gold-400">
            {eyebrow}
          </p>
          <h1 className="mt-2 font-display text-2xl font-bold text-ivory-50 sm:text-3xl">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-ivory-50/60">{subtitle}</p>
          <div className="mt-7">{children}</div>
        </div>

        <div className="mt-6 text-center text-sm text-ivory-50/60">{footer}</div>
      </div>
    </main>
  );
}

/** Bouton de soumission doré (pleine largeur) */
export function AuthSubmit({
  children,
  busy,
}: {
  children: React.ReactNode;
  busy?: boolean;
}) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gold-400 px-6 py-3.5 text-sm font-semibold text-midnight-950 shadow-lg shadow-gold-400/20 transition-all duration-300 hover:-translate-y-0.5 hover:bg-gold-300 hover:shadow-xl hover:shadow-gold-400/30 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
    >
      {busy ? (
        <>
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-midnight-950/30 border-t-midnight-950" />
          Un instant…
        </>
      ) : (
        children
      )}
    </button>
  );
}
