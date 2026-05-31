"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AnalyticsChart } from "@/components/analytics-chart";
import { DashboardLayout } from "@/components/dashboard-layout";
import { SendModal } from "@/components/send-modal";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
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

const demoRows = [
  {
    id: "demo-1",
    tool: "Nacelle 12 m",
    status: "paid",
    amount: 45000,
    period: "2026-04-10 → 2026-04-14",
  },
  {
    id: "demo-2",
    tool: "Mini-pelle 1,7 t",
    status: "deposit_paid",
    amount: 28500,
    period: "2026-04-18 → 2026-04-22",
  },
];

export default function ComptaDashboardPage() {
  const [filter, setFilter] = useState<"all" | "paid">("paid");
  const rows = useMemo(
    () =>
      demoRows.filter((r) =>
        filter === "paid" ? r.status === "paid" : true
      ),
    [filter]
  );

  function exportCsv() {
    const header = ["id", "outil", "statut", "montant_ttc_cents", "periode"];
    const lines = rows.map((r) =>
      [r.id, r.tool, r.status, String(r.amount), r.period].join(",")
    );
    const csv = [header.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "reservations-export.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Export CSV généré");
  }

  const chartData = [
    { month: "Jan", caCents: 420000 },
    { month: "Fév", caCents: 380000 },
    { month: "Mar", caCents: 510000 },
    { month: "Avr", caCents: 465000 },
  ];

  return (
    <DashboardLayout active="/dashboard/compta">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Comptabilité</h2>
          <p className="text-sm text-muted-foreground">
            Réservations payées, export CSV, factures PDF.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={filter === "paid" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter("paid")}
          >
            Payées
          </Button>
          <Button
            variant={filter === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter("all")}
          >
            Toutes
          </Button>
          <Button variant="secondary" size="sm" onClick={exportCsv}>
            Export CSV
          </Button>
          <SendModal />
        </div>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Chiffre d’affaires mensuel</CardTitle>
          <CardDescription>
            Courbe illustrative — à relier à vos ventes réelles (API / exports).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AnalyticsChart data={chartData} />
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Journal des réservations</CardTitle>
          <CardDescription>
            Exemple de lignes pour tester export CSV et envois.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Outil</TableHead>
                <TableHead>Période</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="text-right">TTC</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{r.tool}</TableCell>
                  <TableCell>{r.period}</TableCell>
                  <TableCell>{r.status}</TableCell>
                  <TableCell className="text-right">
                    {formatEUR(r.amount)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
