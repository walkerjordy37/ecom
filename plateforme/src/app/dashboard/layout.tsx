"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardSidebar from "@/components/dashboard/layout/DashboardSidebar";
import DashboardTopbar from "@/components/dashboard/layout/DashboardTopbar";
import { getSession } from "@/lib/api/session";
import { refreshProfile } from "@/services/dashboardService";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [dateFilter, setDateFilter] = useState("30_days");

  // Garde d'authentification + profil vendeur depuis l'API.
  // Si le refresh échoue (session réellement expirée), http.ts efface la
  // session → on redirige vers la connexion.
  useEffect(() => {
    if (!getSession()) {
      router.replace("/connexion");
      return;
    }
    let cancelled = false;
    void refreshProfile().then(() => {
      if (!cancelled && !getSession()) router.replace("/connexion");
    });
    return () => {
      cancelled = true;
    };
  }, [router]);

  // La coquille scroll en interne (h-screen + overflow) : la scrollbar de la
  // fenêtre hérite ainsi du thème clair (dashboard-scroll) au lieu du thème landing.
  return (
    <div className="dashboard-scroll flex h-screen min-h-screen overflow-y-auto bg-paper text-ink-950 antialiased selection:bg-gold-soft selection:text-ink-950">
      {/* Sidebar Navigation */}
      <DashboardSidebar
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        <DashboardTopbar
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          dateFilter={dateFilter}
          onDateFilterChange={setDateFilter}
        />
        <main className="w-full max-w-screen-2xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
