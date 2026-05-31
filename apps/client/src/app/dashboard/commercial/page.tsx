import { CommercialRealtimeClient } from "./commercial-realtime-client";
import { DashboardLayout } from "@/components/dashboard-layout";
import { createClient } from "@/lib/supabase/server";
import { hasSupabase } from "@/lib/env";
import type { Quote } from "@/lib/database.types";
import { getCurrentTenant } from "@/lib/tenant/resolve";

export default async function CommercialDashboardPage() {
  if (!hasSupabase()) {
    return (
      <DashboardLayout active="/dashboard/commercial">
        <p className="text-muted-foreground">
          Connectez Supabase pour le suivi commercial en temps réel.
        </p>
      </DashboardLayout>
    );
  }

  const tenant = await getCurrentTenant();
  const supabase = await createClient();
  const { data } = await supabase
    .from("quotes")
    .select("*")
    .eq("tenant_id", tenant.id)
    .order("created_at", { ascending: false })
    .limit(80);

  return (
    <DashboardLayout active="/dashboard/commercial">
      <div className="max-w-5xl">
        <h2 className="text-xl font-semibold">Pilotage commercial & validation</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Suivi des devis générés par l’assistant (y compris montants soumis à validation
          interne). Les conversations détaillées côté IA seront reliées ici dans une prochaine
          itération.
        </p>
        <div className="mt-8">
          <CommercialRealtimeClient
            tenantId={tenant.id}
            initialQuotes={(data ?? []) as Quote[]}
          />
        </div>
      </div>
    </DashboardLayout>
  );
}
