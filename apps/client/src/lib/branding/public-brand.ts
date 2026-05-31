import { PUBLIC_BRAND_NAME } from "@/lib/platform";
import type { TenantBranding } from "@/lib/tenant/types";

export function publicBrandName(branding: TenantBranding, tenantName: string): string {
  return branding.productName ?? tenantName ?? PUBLIC_BRAND_NAME;
}
