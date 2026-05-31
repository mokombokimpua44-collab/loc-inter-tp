import Link from "next/link";
import { revalidatePath } from "next/cache";
import { ToolCard } from "@/components/tool-card";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { listTools } from "@/lib/data/tools";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasSupabase } from "@/lib/env";
import { getDefaultTenantIdSync } from "@/lib/tenant/resolve";
import { requirePlatformAdmin } from "@/lib/auth/platform-access";

export default async function AdminPage() {
  await requirePlatformAdmin("/admin");
  const tools = await listTools({ limit: 50, offset: 0 });

  async function createTool(formData: FormData) {
    "use server";
    if (!hasSupabase()) return;
    let supabase: ReturnType<typeof createAdminClient>;
    try {
      supabase = createAdminClient();
    } catch {
      return;
    }
    const title = String(formData.get("title") ?? "");
    const slug = String(formData.get("slug") ?? "")
      .toLowerCase()
      .replace(/\s+/g, "-");
    const price = Number(formData.get("price") ?? 0) * 100;
    const category = String(formData.get("category") ?? "btp") as "btp" | "plomberie";
    const agence = String(
      formData.get("agence") ?? "11111111-1111-1111-1111-111111111101"
    );
    await supabase.from("tools").insert({
      title,
      slug,
      description: "Ajout admin",
      category,
      subcategory: "Divers",
      price_per_day_cents: price,
      agence_id: agence,
      tenant_id: getDefaultTenantIdSync(),
      images: [],
      specs: {},
      stock_status: "available",
      is_published: true,
    });
    revalidatePath("/admin");
    revalidatePath("/catalogue");
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Admin — outils</h1>
          <p className="text-muted-foreground mt-1">
            CRUD simplifié (réservé à l’admin plateforme).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="secondary" size="sm">
            <Link href="/admin/users">Utilisateurs &amp; authentification</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/platform">Console plateforme</Link>
          </Button>
        </div>
      </div>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Ajouter un outil</CardTitle>
        </CardHeader>
        <CardContent>
          {!hasSupabase() ? (
            <p className="text-sm text-muted-foreground">
              Supabase requis pour l’insertion en base.
            </p>
          ) : (
            <form action={createTool} className="grid gap-4 sm:grid-cols-2">
              <Input name="title" placeholder="Titre" required />
              <Input name="slug" placeholder="slug-url" required />
              <Input
                name="price"
                type="number"
                step="0.01"
                placeholder="Prix / jour (€)"
                required
              />
              <select
                name="category"
                className="h-9 rounded-md border bg-background px-3 text-sm"
                defaultValue="btp"
              >
                <option value="btp">BTP</option>
                <option value="plomberie">Plomberie</option>
              </select>
              <Input
                name="agence"
                placeholder="UUID agence (seed par défaut)"
                defaultValue="11111111-1111-1111-1111-111111111101"
              />
              <Button type="submit" className="sm:col-span-2">
                Créer
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((t, i) => (
          <ToolCard key={t.id} tool={t} index={i} />
        ))}
      </div>
    </div>
  );
}
