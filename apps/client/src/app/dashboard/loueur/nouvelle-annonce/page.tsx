import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
import { EquipmentListingForm } from "@/components/listing/equipment-listing-form";
import { DashboardLayout } from "@/components/dashboard-layout";
import { hasSupabase } from "@/lib/env";
import { getCurrentTenant } from "@/lib/tenant/resolve";
import { createClient } from "@/lib/supabase/server";

export default async function NouvelleAnnoncePage() {
  if (!hasSupabase()) {
    return (
      <DashboardLayout active="/dashboard/loueur">
        <p className="text-muted-foreground">
          Supabase requis pour publier une annonce.
        </p>
      </DashboardLayout>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/dashboard/loueur/nouvelle-annonce");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, agency_id")
    .eq("id", user.id)
    .maybeSingle();

  if (
    !profile ||
    (profile.role !== "loueur" && profile.role !== "admin")
  ) {
    redirect("/dashboard");
  }

  const tenant = await getCurrentTenant();
  const { data: agencies } = await supabase
    .from("agencies")
    .select("id, nom")
    .eq("tenant_id", tenant.id)
    .order("nom");

  const list = agencies ?? [];
  if (list.length === 0) {
    return (
      <DashboardLayout active="/dashboard/loueur">
        <p className="text-muted-foreground">
          Aucune agence configurée pour ce tenant — impossible de créer une
          annonce pour l’instant.
        </p>
      </DashboardLayout>
    );
  }

  const defaultAgencyId =
    (profile.agency_id && list.some((a) => a.id === profile.agency_id)
      ? profile.agency_id
      : null) ?? list[0]!.id;

  return (
    <DashboardLayout active="/dashboard/loueur">
      <EquipmentListingForm
        tenantId={tenant.id}
        userId={user.id}
        defaultAgencyId={defaultAgencyId}
        agencies={list}
      />
    </DashboardLayout>
  );
}
