import Link from "next/link";
import { redirect } from "next/navigation";
import { loadPlatformTenants } from "@/lib/auth/load-platform-admin";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function PlatformTenantsPage() {
  const data = await loadPlatformTenants();

  if (!data.ok) {
    if (data.reason === "forbidden") {
      redirect("/login?next=/admin/platform/tenants");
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

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Tenants</h1>
          <p className="mt-1 text-muted-foreground text-sm">
            Organisations multi-tenant (lecture admin plateforme).
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/admin/platform">← Console plateforme</Link>
        </Button>
      </div>

      <div className="mt-8 overflow-x-auto rounded-xl border bg-card shadow-sm">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b bg-muted/50 text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">Slug</th>
              <th className="px-3 py-2 font-medium">Nom</th>
              <th className="px-3 py-2 font-medium">Catalogue public</th>
              <th className="px-3 py-2 font-medium">Créé le</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-3 py-10 text-center text-muted-foreground">
                  Aucun tenant.
                </td>
              </tr>
            ) : (
              data.rows.map((t) => (
                <tr key={t.id} className="border-b border-border/60">
                  <td className="px-3 py-2 font-mono text-xs">{t.slug}</td>
                  <td className="px-3 py-2">{t.name}</td>
                  <td className="px-3 py-2">{t.allow_public_catalog ? "oui" : "non"}</td>
                  <td className="px-3 py-2 text-xs text-muted-foreground">
                    {new Date(t.created_at).toLocaleString("fr-FR")}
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
