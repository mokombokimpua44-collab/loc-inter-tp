import "server-only";

import { createClient } from "@/lib/supabase/server";

const STAFF_ROLE_SLUGS = new Set(["owner", "admin", "staff", "loueur"]);

/**
 * Chemin post-connexion : admin plateforme, espace pro (rôles tenant), ou espace client.
 */
export async function getPostLoginPath(): Promise<string> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return "/login";

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role === "admin") {
    return "/admin/platform";
  }

  const { data: rows, error } = await supabase
    .from("memberships")
    .select("roles(slug)")
    .eq("user_id", user.id);

  if (error) {
    return "/dashboard/client";
  }

  const slugs = (rows ?? []).flatMap((row) => {
    const r = row.roles;
    if (Array.isArray(r)) {
      return r.map((x) => x?.slug).filter((s): s is string => Boolean(s));
    }
    if (r && typeof r === "object" && "slug" in r) {
      const slug = (r as { slug: string }).slug;
      return slug ? [slug] : [];
    }
    return [];
  });

  if (slugs.some((s) => STAFF_ROLE_SLUGS.has(s))) {
    return "/dashboard/pro";
  }

  return "/dashboard/client";
}
