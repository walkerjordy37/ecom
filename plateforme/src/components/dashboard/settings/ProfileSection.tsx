"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DashboardCard, CardHeader } from "@/components/dashboard/ui/DashboardCard";
import { Field, TextInput } from "@/components/dashboard/ui/Field";
import { Avatar } from "@/components/dashboard/ui/Avatar";
import { Toast } from "@/components/dashboard/ui/Toast";
import { Icon } from "@/components/dashboard/icons";
import { EditableCard, ReadField } from "./EditableCard";
import { closeShop } from "@/lib/accountStore";
import { merchantProfile } from "@/services/dashboardService";

const PROFILE_FIELDS = {
  name: merchantProfile.name,
  email: merchantProfile.email,
  phone: merchantProfile.phone,
  city: merchantProfile.city,
};

export function ProfileSection() {
  const router = useRouter();
  // Profil (formulaire contrôlé — mock, à brancher sur le vrai endpoint plus tard)
  const [profileForm, setProfileForm] = useState(PROFILE_FIELDS);
  const [toast, setToast] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);

  /** Fermeture définitive : révoque la session + bloque la recréation */
  const handleCloseShop = () => {
    void closeShop().then(() => router.push("/connexion?closed=1"));
  };

  return (
    <div className="flex flex-col gap-6">
      <DashboardCard className="p-6">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={profileForm.name || merchantProfile.name} size="lg" />
          <div>
            <p className="font-display text-lg font-semibold text-ink-950">{merchantProfile.name}</p>
            <p className="text-sm text-ink-500">{merchantProfile.shopName}</p>
          </div>
        </div>
      </DashboardCard>

      <EditableCard
        title="Informations personnelles"
        subtitle="Vos coordonnées de contact"
        view={
          <div className="grid gap-5 sm:grid-cols-2">
            <ReadField label="Nom complet" value={profileForm.name} />
            <ReadField label="Adresse e-mail" value={profileForm.email} />
            <ReadField label="Téléphone" value={profileForm.phone} />
            <ReadField label="Ville" value={profileForm.city} />
          </div>
        }
        onSave={() => setToast("Profil mis à jour avec succès.")}
        onCancel={() => setProfileForm(PROFILE_FIELDS)}
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Nom complet">
            <TextInput
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
            />
          </Field>
          <Field label="Adresse e-mail">
            <TextInput
              type="email"
              value={profileForm.email}
              onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
            />
          </Field>
          <Field label="Téléphone">
            <TextInput
              value={profileForm.phone}
              onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
            />
          </Field>
          <Field label="Ville">
            <TextInput
              value={profileForm.city}
              onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
            />
          </Field>
        </div>
      </EditableCard>

      {/* Gestion de l'espace */}
      <div>
        <div className="mb-3 flex items-center gap-2">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-500">
            Gestion de l&apos;espace
          </span>
          <span className="h-px flex-1 bg-line" />
        </div>

        <DashboardCard className="border-red-100 p-6">
          <CardHeader
            title="Réinitialiser les données de démonstration"
            subtitle="Restaure les données simulées du dashboard à leur état d'origine"
          />
          <div className="mt-5">
            {confirmReset ? (
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-red-100 bg-red-100/70 p-4">
                <p className="flex-1 text-sm text-ink-800">
                  Cette action remettra commandes, produits et clients à zéro.
                </p>
                <button
                  onClick={() => {
                    setConfirmReset(false);
                    setToast("Données de démonstration réinitialisées.");
                  }}
                  className="cursor-pointer rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white transition-all hover:opacity-90 active:scale-95"
                >
                  Confirmer la réinitialisation
                </button>
                <button
                  onClick={() => setConfirmReset(false)}
                  className="cursor-pointer rounded-xl border border-line px-4 py-2 text-xs text-ink-600 hover:text-ink-950"
                >
                  Annuler
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmReset(true)}
                className="flex cursor-pointer items-center gap-2 rounded-xl border border-red-100 bg-red-100/70 px-4 py-2 text-xs font-semibold text-red-600 transition-all hover:bg-red-100 active:scale-95"
              >
                <Icon name="refresh" size={14} /> Réinitialiser les données
              </button>
            )}
          </div>
        </DashboardCard>

        <DashboardCard className="border-red-100 p-6">
          <CardHeader
            title="Fermer la boutique"
            subtitle="Supprime définitivement votre boutique, votre compte et votre configuration"
          />
          <div className="mt-5">
            {confirmClose ? (
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-red-100 bg-red-100/70 p-4">
                <p className="flex-1 text-sm text-ink-800">
                  Cette action est <strong>définitive</strong> : produits, commandes, clients et
                  configuration seront supprimés. Aucune boutique portant le même nom ou le même
                  email ne pourra être recréée.
                </p>
                <button
                  onClick={handleCloseShop}
                  className="cursor-pointer rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white transition-all hover:opacity-90 active:scale-95"
                >
                  Fermer définitivement
                </button>
                <button
                  onClick={() => setConfirmClose(false)}
                  className="cursor-pointer rounded-xl border border-line px-4 py-2 text-xs text-ink-600 hover:text-ink-950"
                >
                  Annuler
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmClose(true)}
                className="flex cursor-pointer items-center gap-2 rounded-xl border border-red-100 bg-red-100/70 px-4 py-2 text-xs font-semibold text-red-600 transition-all hover:bg-red-100 active:scale-95"
              >
                <Icon name="logout" size={14} /> Fermer ma boutique
              </button>
            )}
          </div>
        </DashboardCard>
      </div>

      <Toast message={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
