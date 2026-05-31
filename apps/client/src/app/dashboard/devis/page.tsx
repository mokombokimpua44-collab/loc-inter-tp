import Link from "next/link";
import { DashboardLayout } from "@/components/dashboard-layout";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatEUR } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import { hasSupabase } from "@/lib/env";
import type { Quote } from "@/lib/database.types";
import { getCurrentTenant } from "@/lib/tenant/resolve";

export default async function DevisPage() {
  if (!hasSupabase()) {
    return (
      <DashboardLayout active="/dashboard/devis">
        <p className="text-muted-foreground">
          Connectez Supabase pour lister les devis par tenant.
        </p>
      </DashboardLayout>
    );
  }

  const tenant = await getCurrentTenant();
  const supabase = await createClient();
  const { data: quotes } = await supabase
    .from("quotes")
    .select("*")
    .eq("tenant_id", tenant.id)
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <DashboardLayout active="/dashboard/devis">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Devis</h2>
          <p className="text-sm text-muted-foreground">
            Tenant : {tenant.name} — brouillons et suivis (RLS actif).
          </p>
        </div>
        <Link
          href="/dashboard/compta"
          className="text-sm text-primary underline"
        >
          Comptabilité
        </Link>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Liste</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Réf.</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="text-right">TTC</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(quotes ?? []).map((q: Quote) => (
                <TableRow key={q.id}>
                  <TableCell>{q.reference}</TableCell>
                  <TableCell>{q.client_name ?? "—"}</TableCell>
                  <TableCell>{q.status}</TableCell>
                  <TableCell className="text-right">
                    {formatEUR(q.amount_ttc_cents ?? 0)}
                  </TableCell>
                </TableRow>
              ))}
              {(!quotes || quotes.length === 0) && (
                <TableRow>
                  <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                    <p className="font-medium text-foreground">Aucun devis enregistré</p>
                    <p className="mt-2 max-w-md mx-auto text-sm">
                      Créez un brouillon depuis l’espace pro (assistant devis) ou via
                      l’API <code className="rounded bg-muted px-1 text-xs">/api/ai/quote</code>.
                    </p>
                    <Link
                      href="/dashboard/pro"
                      className="mt-4 inline-block text-sm font-medium text-primary underline"
                    >
                      Ouvrir l’espace pro
                    </Link>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
