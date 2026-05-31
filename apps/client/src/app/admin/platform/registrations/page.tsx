import Link from "next/link";
import { redirect } from "next/navigation";
import { loadAuthInsightsData } from "@/lib/auth/load-auth-insights";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function PlatformRegistrationsPage() {
  const data = await loadAuthInsightsData({ requirePlatformAdmin: true });

  if (!data.ok) {
    if (data.reason === "forbidden") {
      redirect("/login?next=/admin/platform/registrations");
    }
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <p className="text-muted-foreground">
          {data.reason === "config"
            ? "Configurez SUPABASE_SERVICE_ROLE_KEY pour l’audit."
            : data.message ?? "Impossible de charger les données."}
        </p>
        <Button asChild variant="outline" className="mt-4">
          <Link href="/admin/platform">Retour</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Inscriptions &amp; authentification</h1>
          <p className="mt-1 text-muted-foreground text-sm max-w-2xl">
            Événements issus de <code className="text-xs">auth_events</code>, profils et adhésions
            (vue admin plateforme).
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/admin/platform">← Console plateforme</Link>
        </Button>
      </div>

      <div className="mt-8 overflow-x-auto rounded-xl border bg-card shadow-sm">
        <table className="w-full min-w-[880px] text-left text-sm">
          <thead className="border-b bg-muted/50 text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">Date</th>
              <th className="px-3 py-2 font-medium">Événement</th>
              <th className="px-3 py-2 font-medium">Utilisateur</th>
              <th className="px-3 py-2 font-medium">Email</th>
              <th className="px-3 py-2 font-medium">Rôle (profil)</th>
              <th className="px-3 py-2 font-medium">Tenant</th>
              <th className="px-3 py-2 font-medium">Memberships</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-10 text-center text-muted-foreground">
                  Aucun événement enregistré pour le moment.
                </td>
              </tr>
            ) : (
              data.rows.map((row) => (
                <tr key={row.id} className="border-b border-border/60 align-top">
                  <td className="px-3 py-2 whitespace-nowrap text-xs text-muted-foreground">
                    {new Date(row.created_at).toLocaleString("fr-FR")}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">{row.event_type}</td>
                  <td className="px-3 py-2 font-mono text-[11px] text-muted-foreground">
                    {row.user_id.slice(0, 8)}…
                  </td>
                  <td className="px-3 py-2">{row.profileEmail ?? "—"}</td>
                  <td className="px-3 py-2">{row.profileRole ?? "—"}</td>
                  <td className="px-3 py-2 text-xs">
                    {row.tenantSlug ? (
                      <span>
                        {row.tenantName} <span className="text-muted-foreground">({row.tenantSlug})</span>
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-3 py-2 text-xs">
                    {row.memberships.map((m) => (
                      <div key={`${m.tenant_id}-${m.user_id}`}>
                        {m.app_role_slug ?? m.role}
                      </div>
                    ))}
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
