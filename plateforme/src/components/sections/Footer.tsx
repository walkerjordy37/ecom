import Link from "next/link";
import Container from "@/components/ui/Container";

const FOOTER_LINKS = [
  {
    title: "Plateforme",
    links: [
      { label: "Le défi", href: "#probleme" },
      { label: "La transformation", href: "#solution" },
      { label: "La plateforme", href: "#fonctionnalites" },
      { label: "La vision", href: "#vision" },
    ],
  },
  {
    title: "Ressources",
    links: [
      { label: "Le nouveau quotidien", href: "#comment-ca-marche" },
      { label: "Chaque commerce", href: "#produits" },
      { label: "Créer ma boutique", href: "/inscription" },
      { label: "Se connecter", href: "/connexion" },
      { label: "La boutique démo", href: "/boutique" },
    ],
  },
];

const SOCIALS = [
  {
    label: "Instagram",
    href: "#",
    icon: "M7 3h10a4 4 0 014 4v10a4 4 0 01-4 4H7a4 4 0 01-4-4V7a4 4 0 014-4zm5 5.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM17.5 6.5h.01",
  },
  {
    label: "TikTok",
    href: "#",
    icon: "M9 12a4 4 0 100 8 4 4 0 004-4V4a8 8 0 004 4",
  },
  {
    label: "Facebook",
    href: "#",
    icon: "M14 8h3V5h-3a4 4 0 00-4 4v3H7v3h3v7h3v-7h3l1-3h-4V9a1 1 0 011-1z",
  },
  {
    label: "LinkedIn",
    href: "#",
    icon: "M6 8H3v13h3V8zm-.5-4a1.8 1.8 0 100 3.6 1.8 1.8 0 000-3.6zM21 13.5c0-3-2-5-4.7-5-1.5 0-2.5.7-3.3 1.8V8H10v13h3v-7c0-1.4.8-2.4 2.1-2.4 1.2 0 1.9.9 1.9 2.4v7h3v-7.5z",
  },
];

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-midnight-950">
      <Container className="py-14">
        <div className="grid gap-10 lg:grid-cols-4">
          {/* Marque */}
          <div className="lg:col-span-2">
            <Link href="/" className="group flex w-fit items-center gap-2.5" aria-label="Afrique Commerce OS">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-gold-400/40 bg-gold-400/10 font-display text-sm font-bold text-gold-300 transition-colors duration-300 group-hover:bg-gold-400 group-hover:text-midnight-950">
                AC
              </span>
              <span className="font-display text-sm font-semibold tracking-wide text-ivory-50">
                Afrique Commerce <span className="text-gold-300">OS</span>
              </span>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-ivory-50/55">
              La nouvelle scène du commerce africain.
            </p>
            <div className="mt-6 flex gap-3">
              {SOCIALS.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  aria-label={social.label}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-ivory-50/60 transition-all duration-300 hover:-translate-y-0.5 hover:border-gold-400/50 hover:bg-gold-400/10 hover:text-gold-300 hover:shadow-md hover:shadow-gold-400/10"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      d={social.icon}
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </a>
              ))}
            </div>
          </div>

          {/* Liens */}
          {FOOTER_LINKS.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h3 className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-gold-300">
                {column.title}
              </h3>
              <ul className="mt-4 flex flex-col gap-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-ivory-50/60 transition-colors duration-200 hover:text-gold-300"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 sm:flex-row">
          <p className="text-xs text-ivory-50/40">
            © {new Date().getFullYear()} Afrique Commerce OS. Tous droits réservés.
          </p>
          <p className="text-xs text-ivory-50/40">La lumière voyage.</p>
        </div>
      </Container>
    </footer>
  );
}
