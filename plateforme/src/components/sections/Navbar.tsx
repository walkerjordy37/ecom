"use client";

import { useEffect, useState } from "react";
import { motion, useScroll, useReducedMotion } from "framer-motion";
import Link from "next/link";
import Container from "@/components/ui/Container";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Le défi", href: "#probleme" },
  { label: "La transformation", href: "#solution" },
  { label: "La plateforme", href: "#fonctionnalites" },
  { label: "La vision", href: "#vision" },
];

const STORE_LINK = { label: "La boutique", href: "/boutique" };

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const prefersReduced = useReducedMotion();
  const { scrollY } = useScroll();

  useEffect(() => {
    const unsubscribe = scrollY.on("change", (latest) => {
      setScrolled(latest > 24);
    });
    return () => unsubscribe();
  }, [scrollY]);

  return (
    <motion.header
      initial={{ y: prefersReduced ? 0 : -64, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled
          ? "border-b border-white/10 bg-midnight-950/80 backdrop-blur-xl"
          : "border-b border-transparent bg-transparent"
      )}
    >
      <Container className="flex h-16 items-center justify-between sm:h-20">
        {/* Logo */}
        <Link href="/" className="group flex items-center gap-2.5" aria-label="Afrique Commerce OS">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-gold-400/40 bg-gold-400/10 font-display text-sm font-bold text-gold-300 transition-colors duration-300 group-hover:bg-gold-400 group-hover:text-midnight-950">
            AC
          </span>
          <span className="hidden font-display text-sm font-semibold tracking-wide text-ivory-50 sm:block">
            Afrique Commerce <span className="text-gold-300">OS</span>
          </span>
        </Link>

        {/* Navigation desktop */}
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Navigation principale">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm text-ivory-50/70 transition-colors duration-200 hover:text-gold-300"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href={STORE_LINK.href}
            className="flex items-center gap-1.5 rounded-full border border-gold-400/30 bg-gold-400/10 px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-gold-300 transition-all duration-300 hover:border-gold-400 hover:bg-gold-400/20"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M3 9l9-6 9 6v10a1 1 0 01-1 1h-5v-7h-6v7H4a1 1 0 01-1-1V9z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
            {STORE_LINK.label}
          </Link>
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Button href="/connexion" variant="ghost" size="sm">
            Se connecter
          </Button>
          <Button href="/inscription" variant="primary" size="sm">
            Créer ma boutique
          </Button>
        </div>

        {/* Bouton menu mobile */}
        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-lg text-ivory-50 transition-colors hover:bg-white/10 lg:hidden"
          aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            {menuOpen ? (
              <path
                d="M4 4l12 12M16 4L4 16"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M3 5.5h14M3 10h14M3 14.5h9"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            )}
          </svg>
        </button>
      </Container>

      {/* Bandeau essai gratuit — apparaît au scroll (préserve le Hero en haut de page) */}
      <div
        aria-hidden={!scrolled}
        className={cn(
          "overflow-hidden transition-all duration-300",
          scrolled ? "max-h-8 opacity-100" : "max-h-0 opacity-0"
        )}
      >
        <div className="border-t border-gold-400/15 bg-midnight-950/60">
          <p className="flex items-center justify-center gap-2 px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.22em] text-gold-300/90">
            <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold-300 opacity-70" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-gold-300" />
            </span>
            30 jours gratuits
            <span className="hidden sm:inline">{" · sans carte bancaire"}</span>
          </p>
        </div>
      </div>

      {/* Menu mobile */}
      <motion.div
        initial={false}
        animate={{ height: menuOpen ? "auto" : 0, opacity: menuOpen ? 1 : 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="overflow-hidden border-b border-white/10 bg-midnight-950/95 backdrop-blur-xl lg:hidden"
      >
        <Container className="flex flex-col gap-1 py-4">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-3 text-sm text-ivory-50/80 transition-colors hover:bg-white/5 hover:text-gold-300"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href={STORE_LINK.href}
            onClick={() => setMenuOpen(false)}
            className="mt-1 flex items-center gap-2 rounded-lg border border-gold-400/30 bg-gold-400/10 px-3 py-3 font-mono text-[11px] uppercase tracking-[0.16em] text-gold-300 transition-colors hover:bg-gold-400/20"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M3 9l9-6 9 6v10a1 1 0 01-1 1h-5v-7h-6v7H4a1 1 0 01-1-1V9z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
            {STORE_LINK.label}
          </Link>
          <div className="mt-3 flex flex-col gap-2 border-t border-white/10 pt-4">
            <Button href="/connexion" variant="secondary" size="md">
              Se connecter
            </Button>
            <Button href="/inscription" variant="primary" size="md">
              Créer ma boutique
            </Button>
          </div>
        </Container>
      </motion.div>
    </motion.header>
  );
}
