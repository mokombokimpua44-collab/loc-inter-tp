export type TenantBranding = {
  productName?: string;
  tagline?: string;
  primary?: string;
  foreground?: string;
  city?: string;
  region?: string;
  logoUrl?: string;
};

export type TenantRow = {
  id: string;
  slug: string;
  name: string;
  branding: TenantBranding;
  allow_public_catalog: boolean;
};
