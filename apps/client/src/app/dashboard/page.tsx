import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { hasSupabase } from "@/lib/env";

export default async function DashboardIndex() {
  if (!hasSupabase()) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="text-muted-foreground">
          Configurez Supabase pour activer les tableaux de bord personnalisés.
        </p>
        <Button asChild className="mt-6">
          <Link href="/catalogue">Voir le catalogue</Link>
        </Button>
      </div>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/dashboard");

  redirect("/dashboard/pro");
}
