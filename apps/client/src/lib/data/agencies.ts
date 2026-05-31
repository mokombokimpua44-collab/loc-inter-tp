import { hasSupabase } from "@/lib/env";
import type { Agency } from "@/lib/database.types";
import { MOCK_AGENCIES } from "@/lib/mock-data";
import { getCurrentTenant } from "@/lib/tenant/resolve";
import { createClient } from "@/lib/supabase/server";

export async function listAgencies(): Promise<Agency[]> {
  const { id: tenantId } = await getCurrentTenant();
  if (!hasSupabase()) {
    return MOCK_AGENCIES.filter((a) => !a.tenant_id || a.tenant_id === tenantId);
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("agencies")
    .select("*")
    .eq("tenant_id", tenantId)
    .order("nom");
  if (error || !data?.length) {
    return MOCK_AGENCIES.filter((a) => !a.tenant_id || a.tenant_id === tenantId);
  }
  return data as Agency[];
}
