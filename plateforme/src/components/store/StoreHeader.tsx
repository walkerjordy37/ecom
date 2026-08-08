"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useShopConfig } from "@/lib/useShopConfig";
import { useCart } from "./CartProvider";
import { ClientAccount } from "./ClientAccount";
import { IconSearch, IconCart, IconUser, IconMenu, IconClose } from "./icons";
import { cn, initials } from "@/lib/utils";
import { motion } from "framer-motion";

export default function StoreHeader() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const { count, openCart } = useCart();
  const config = useShopConfig();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 0);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full transition-all duration-300",
        isScrolled
          ? "bg-white/80 backdrop-blur-md border-b border-gray-200 shadow-sm"
          : "bg-white border-b border-gray-100"
      )}
    >
      <div className="container mx-auto px-4 md:px-6 h-16 flex items-center justify-between max-w-7xl">
        {/* Logo — image du commerçant ou initiales (ex. « AT » pour Aziz Tech) */}
        <Link href="/boutique" className="flex items-center gap-2.5">
          {config.logoImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={config.logoImage}
              alt={`Logo de ${config.name}`}
              className="h-9 w-9 rounded-full object-cover ring-1 ring-midnight-950/10"
            />
          ) : (
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-midnight-950 font-display text-sm font-bold text-gold-300">
              {initials(config.name) || "AT"}
            </span>
          )}
          <span className="max-w-[38vw] truncate font-display text-lg font-bold tracking-tight text-black sm:text-xl">
            {config.name}
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-8">
          <Link href="#produits" className="text-gray-600 hover:text-black transition-colors font-medium text-sm">
            Marques
          </Link>
          <Link href="#produits" className="text-black font-medium text-sm relative">
            Boutique
            <span className="absolute -bottom-1 left-0 w-full h-0.5 bg-black" />
          </Link>
          <Link href="#contact" className="text-gray-600 hover:text-black transition-colors font-medium text-sm">
            Blog
          </Link>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-4">
          <button className="text-black p-2 hover:bg-gold-400/15 rounded-full transition-colors hidden sm:block cursor-pointer" aria-label="Rechercher">
            <IconSearch className="w-5 h-5" />
          </button>

          <button
            onClick={openCart}
            className="relative text-black p-2 hover:bg-gold-400/15 rounded-full transition-colors cursor-pointer"
            aria-label="Voir le panier"
          >
            <IconCart className="w-5 h-5" />
            {count > 0 && (
              <span className="absolute top-0 right-0 translate-x-1 -translate-y-1 bg-gold-400 text-midnight-950 text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                {count}
              </span>
            )}
          </button>

          <button
            onClick={() => setAccountOpen(true)}
            className="hidden sm:flex text-black items-center justify-center w-8 h-8 rounded-full bg-gold-400/20 hover:bg-gold-400/35 transition-colors cursor-pointer"
            aria-label="Mon compte"
          >
            <IconUser className="w-4 h-4 text-gold-600" />
          </button>

          <button
            className="md:hidden p-2 text-black hover:bg-gold-400/15 rounded-full transition-colors cursor-pointer"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? "Fermer le menu" : "Ouvrir le menu"}
          >
            {mobileMenuOpen ? <IconClose className="w-5 h-5" /> : <IconMenu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="md:hidden bg-white border-b border-gray-200 p-4 flex flex-col gap-4 absolute top-16 left-0 w-full shadow-lg"
        >
          <Link href="#produits" className="text-gray-600 font-medium p-2" onClick={() => setMobileMenuOpen(false)}>Marques</Link>
          <Link href="#produits" className="text-black font-medium p-2 bg-gray-50 rounded-lg" onClick={() => setMobileMenuOpen(false)}>Boutique</Link>
          <Link href="#contact" className="text-gray-600 font-medium p-2" onClick={() => setMobileMenuOpen(false)}>Blog</Link>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setAccountOpen(true);
            }}
            className="flex items-center gap-2 text-gray-600 font-medium p-2 cursor-pointer"
          >
            <IconUser className="w-4 h-4 text-gold-600" />
            Mon compte
          </button>
        </motion.div>
      )}

      {/* Compte client (profil + commandes + messagerie) */}
      <ClientAccount open={accountOpen} onClose={() => setAccountOpen(false)} />
    </header>
  );
}
