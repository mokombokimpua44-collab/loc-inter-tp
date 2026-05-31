import { PUBLIC_BRAND_NAME } from "@/lib/platform";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Quote } from "@/lib/database.types";

export async function loadQuoteByShareToken(
  id: string,
  token: string | null
): Promise<{
  quote: Quote & {
    title?: string | null;
    share_token?: string | null;
    ai_payload?: Record<string, unknown>;
  };
  tenantName: string;
} | null> {
  if (!token) return null;
  try {
    const admin = createAdminClient();
    const { data: quote, error } = await admin
      .from("quotes")
      .select("*")
      .eq("id", id)
      .eq("share_token", token)
      .maybeSingle();

    if (error || !quote) return null;

    const { data: tenant } = await admin
      .from("tenants")
      .select("name")
      .eq("id", (quote as { tenant_id: string }).tenant_id)
      .maybeSingle();

    return {
      quote: quote as unknown as Quote & {
        title?: string | null;
        share_token?: string | null;
        ai_payload?: Record<string, unknown>;
      },
      tenantName: tenant?.name ?? PUBLIC_BRAND_NAME,
    };
  } catch {
    return null;
  }
}
