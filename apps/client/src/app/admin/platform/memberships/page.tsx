import Link from "next/link";
import { redirect } from "next/navigation";
import { loadPlatformMemberships } from "@/lib/auth/load-platform-admin";
import { MembershipRoleForm } from "./role-form";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function PlatformMembershipsPage() {
  const data = await loadPlatformMemberships();

  if (!data.ok) {
    if (data.reason === "forbidden") {
      redirect("/login?next=/admin/platform/memberships");
    }
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <p className="text-muted-foreground">
          {data.reason === "config"
            ? "Service role indisponible."
            : data.message ?? "Erreur."}
        </p>
        <Button asChild variant="outline" className="mt-4">
          <Link href="/admin/platform">Retour</Link>
        </Button>
      </div>
    );
  }

  const roleOptions = [
    "owner",
    "admin",
    "staff",
    "loueur",
    "client",
    "partner",
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Adhésions &amp; rôles</h1>
          <p className="mt-1 text-muted-foreground text-sm max-w-2xl">
            Table <code className="text-xs">memberships</code> — modifier un rôle synchronise
            automatiquement <code className="text-xs">tenant_memberships</code>.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/admin/platform">← Console plateforme</Link>
        </Button>
      </div>

      <div className="mt-8 overflow-x-auto rounded-xl border bg-card shadow-sm">
        <table className="w-full min-w-[960px] text-left text-sm">
          <thead className="border-b bg-muted/50 text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">Utilisateur</th>
              <th className="px-3 py-2 font-medium">Tenant</th>
              <th className="px-3 py-2 font-medium">Rôle</th>
              <th className="px-3 py-2 font-medium">Depuis</th>
              <th className="px-3 py-2 font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-10 text-center text-muted-foreground">
                  Aucune adhésion.
                </td>
              </tr>
            ) : (
              data.rows.map((row) => (
                <tr key={row.id} className="border-b border-border/60 align-top">
                  <td className="px-3 py-2">
                    <div className="font-mono text-[11px] text-muted-foreground">{row.user_id}</div>
                    <div>{row.user_email ?? "—"}</div>
                  </td>
                  <td className="px-3 py-2 text-xs">
                    {row.tenant_name ?? "—"}{" "}
                    <span className="text-muted-foreground">({row.tenant_slug ?? row.tenant_id})</span>
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">{row.role_slug ?? "—"}</td>
                  <td className="px-3 py-2 text-xs text-muted-foreground whitespace-nowrap">
                    {new Date(row.created_at).toLocaleString("fr-FR")}
                  </td>
                  <td className="px-3 py-2">
                    <MembershipRoleForm
                      membershipId={row.id}
                      currentSlug={row.role_slug ?? "client"}
                      roleOptions={roleOptions}
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
