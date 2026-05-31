import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/account");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "email, full_name, phone, role, created_at, default_tenant_id, email_verified_at, last_sign_in_at"
    )
    .eq("id", user.id)
    .maybeSingle();

  const { data: memberships } = await supabase
    .from("memberships")
    .select("id, tenant_id, created_at, roles(slug, label), tenants(slug, name)")
    .eq("user_id", user.id);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Mon compte</h1>
        <Button asChild variant="outline" size="sm">
          <Link href="/">Accueil</Link>
        </Button>
      </div>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Profil</CardTitle>
          <CardDescription>
            Données publiques côté application (pas d’exposition des secrets d’authentification).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>
            <span className="text-muted-foreground">Nom :</span>{" "}
            {profile?.full_name ?? "—"}
          </p>
          <p>
            <span className="text-muted-foreground">Email :</span>{" "}
            {profile?.email ?? user.email ?? "—"}
          </p>
          <p>
            <span className="text-muted-foreground">Rôle applicatif :</span>{" "}
            {profile?.role ?? "—"}
          </p>
          <p>
            <span className="text-muted-foreground">Compte créé :</span>{" "}
            {profile?.created_at
              ? new Date(profile.created_at).toLocaleString("fr-FR")
              : "—"}
          </p>
          {profile?.email_verified_at ? (
            <p>
              <span className="text-muted-foreground">Email vérifié :</span>{" "}
              {new Date(profile.email_verified_at).toLocaleString("fr-FR")}
            </p>
          ) : null}
          {profile?.last_sign_in_at ? (
            <p>
              <span className="text-muted-foreground">Dernière connexion (profil) :</span>{" "}
              {new Date(profile.last_sign_in_at).toLocaleString("fr-FR")}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Tenants &amp; rôles</CardTitle>
          <CardDescription>
            Adhésions synchronisées avec le catalogue (RLS : vos lignes uniquement sauf droits
            étendus).
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!memberships?.length ? (
            <p className="text-sm text-muted-foreground">Aucune adhésion trouvée.</p>
          ) : (
            <ul className="space-y-3 text-sm">
              {memberships.map((m) => {
                const roleRow = m.roles;
                const tenantRow = m.tenants;
                const role = Array.isArray(roleRow)
                  ? (roleRow[0] as { slug: string; label: string } | undefined)
                  : (roleRow as { slug: string; label: string } | null);
                const tenant = Array.isArray(tenantRow)
                  ? (tenantRow[0] as { slug: string; name: string } | undefined)
                  : (tenantRow as { slug: string; name: string } | null);
                return (
                  <li
                    key={m.id}
                    className="rounded-lg border border-border/60 bg-muted/30 px-3 py-2"
                  >
                    <span className="font-medium">{tenant?.name ?? tenant?.slug ?? m.tenant_id}</span>
                    <span className="text-muted-foreground"> — rôle : </span>
                    <span className="font-mono text-xs">{role?.slug ?? "—"}</span>
                    {role?.label ? (
                      <span className="text-muted-foreground"> ({role.label})</span>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
