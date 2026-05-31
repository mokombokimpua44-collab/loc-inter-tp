import Link from "next/link";
import { AnalyticsChart } from "@/components/analytics-chart";
import { DashboardLayout } from "@/components/dashboard-layout";
import { StockCalendar } from "@/components/stock-calendar";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { createClient } from "@/lib/supabase/server";
import { hasSupabase } from "@/lib/env";

export default async function LoueurDashboardPage() {
  if (!hasSupabase()) {
    return (
      <DashboardLayout active="/dashboard/loueur">
        <p className="text-muted-foreground">
          Supabase requis pour gérer vos outils et le stock.
        </p>
      </DashboardLayout>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: tools } = user
    ? await supabase.from("tools").select("*").eq("owner_id", user.id)
    : { data: [] };

  const first = tools?.[0];
  const { data: dates } = first
    ? await supabase
        .from("tool_date_availability")
        .select("d, status")
        .eq("tool_id", first.id)
    : { data: [] };

  const chartData = [
    { month: "Jan", caCents: 120000 },
    { month: "Fév", caCents: 98000 },
    { month: "Mar", caCents: 142000 },
    { month: "Avr", caCents: 156000 },
  ];

  return (
    <DashboardLayout active="/dashboard/loueur">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Espace loueur</h1>
          <p className="text-muted-foreground mt-1 text-base">
            Annonces illimitées — publiez du matériel en quelques minutes.
          </p>
        </div>
        <Button asChild variant="cta" className="min-h-12 px-6 text-base font-semibold">
          <Link href="/dashboard/loueur/nouvelle-annonce">Nouvelle annonce</Link>
        </Button>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Chiffre d’affaires (indicatif)</CardTitle>
          </CardHeader>
          <CardContent>
            <AnalyticsChart data={chartData} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Publication</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Photos multiples (glisser-déposer, caméra), tarifs, dispo — tout
              est dans le formulaire d’annonce.
            </p>
            <Button asChild variant="secondary" className="w-full min-h-11">
              <Link href="/dashboard/loueur/nouvelle-annonce">Créer une annonce</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Mes outils</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nom</TableHead>
                <TableHead>Statut stock</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(tools ?? []).map((t) => (
                <TableRow key={t.id}>
                  <TableCell>{t.title}</TableCell>
                  <TableCell>{t.stock_status}</TableCell>
                </TableRow>
              ))}
              {(!tools || tools.length === 0) && (
                <TableRow>
                  <TableCell colSpan={2} className="text-muted-foreground">
                    Aucun outil assigné — contactez l’admin pour lier owner_id.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {first && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Calendrier stock — {first.title}</CardTitle>
          </CardHeader>
          <CardContent>
            <StockCalendar
              toolId={first.id}
              initial={(dates ?? []).map((d) => ({
                d: String(d.d),
                status: d.status as "full" | "limited" | "none",
              }))}
            />
          </CardContent>
        </Card>
      )}
    </DashboardLayout>
  );
}
