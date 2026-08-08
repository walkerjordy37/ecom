"use client";

import { useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { merchantProfile } from "@/services/dashboardService";
import NotificationBell from "./NotificationBell";

interface TopbarProps {
  onOpenMobileSidebar?: () => void;
  dateFilter?: string;
  onDateFilterChange?: (filter: string) => void;
}

export default function DashboardTopbar({
  onOpenMobileSidebar,
  dateFilter = "30_days",
  onDateFilterChange,
}: TopbarProps) {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between border-b border-line bg-white/85 px-4 backdrop-blur-xl sm:px-8">
      {/* Left: Mobile Toggle & Global Search */}
      <div className="flex items-center gap-4">
        <button
          onClick={onOpenMobileSidebar}
          className="rounded-lg p-2 text-ink-600 hover:bg-ink-50 hover:text-ink-950 lg:hidden"
          aria-label="Ouvrir le menu"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        {/* Global Search Bar */}
        <div className="relative hidden sm:block w-64 md:w-80">
          <svg
            className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher une commande, produit..."
            className="w-full rounded-xl border border-line bg-ink-50 py-2 pl-10 pr-9 text-xs text-ink-950 placeholder-ink-400 shadow-sm transition-colors focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-100"
          />
          <kbd className="absolute right-3 top-1/2 -translate-y-1/2 rounded bg-ink-100 px-1.5 py-0.5 font-mono text-[10px] text-ink-400">
            ⌘K
          </kbd>
        </div>
      </div>

      {/* Right: Date Picker, Export, Notifications & Profile */}
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Date Filter Selector */}
        <div className="hidden items-center gap-1.5 rounded-xl border border-line bg-ink-50 p-1 sm:flex">
          <button
            onClick={() => onDateFilterChange?.("7_days")}
            className={cn(
              "rounded-lg px-2.5 py-1 font-mono text-[11px] transition-colors",
              dateFilter === "7_days" ? "bg-blue-700 font-semibold text-white" : "text-ink-600 hover:text-ink-950"
            )}
          >
            7 jours
          </button>
          <button
            onClick={() => onDateFilterChange?.("30_days")}
            className={cn(
              "rounded-lg px-2.5 py-1 font-mono text-[11px] transition-colors",
              dateFilter === "30_days" ? "bg-blue-700 font-semibold text-white" : "text-ink-600 hover:text-ink-950"
            )}
          >
            30 jours
          </button>
          <button
            onClick={() => onDateFilterChange?.("this_year")}
            className={cn(
              "rounded-lg px-2.5 py-1 font-mono text-[11px] transition-colors",
              dateFilter === "this_year" ? "bg-blue-700 font-semibold text-white" : "text-ink-600 hover:text-ink-950"
            )}
          >
            Année
          </button>
        </div>

        {/* Bouton Exporter */}
        <button
          onClick={() => alert("Exportation du rapport de ventes au format PDF/Excel...")}
          className="hidden items-center gap-1.5 rounded-xl border border-gold-soft bg-gold-wash px-3 py-1.5 font-mono text-xs text-gold-strong transition-all hover:border-gold-mid active:scale-95 md:flex"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          Exporter
        </button>

        {/* Voir ma boutique */}
        <Link
          href="/boutique"
          target="_blank"
          className="flex items-center gap-1.5 rounded-xl border border-blue-100 bg-blue-100/40 px-3 py-1.5 text-xs font-semibold text-blue-700 transition-colors hover:border-blue-600 hover:bg-blue-100/70"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
            <polyline points="15 3 21 3 21 9" />
            <line x1="10" y1="14" x2="21" y2="3" />
          </svg>
          <span className="hidden sm:inline">Ma boutique</span>
        </Link>

        {/* Notification Bell (badge non-lues + panneau) */}
        <NotificationBell />

        {/* Merchant Profile Avatar */}
        <div className="flex items-center gap-2.5 border-l border-line pl-3">
          <div className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl border border-gold-soft bg-gold-wash font-display text-sm font-bold text-gold-strong shadow-sm">
            {merchantProfile.avatarInitials}
          </div>
          <div className="hidden text-left xl:block">
            <p className="text-xs font-semibold leading-tight text-ink-950">{merchantProfile.name}</p>
            <p className="font-mono text-[10px] text-gold-strong">{merchantProfile.shopName}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
