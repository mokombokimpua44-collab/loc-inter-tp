import Link from "next/link";
import { PaymentSplit } from "@/components/payment-split";
import { SendModal } from "@/components/send-modal";
import { DashboardLayout } from "@/components/dashboard-layout";
import { InvoiceDownloadButton } from "@/components/invoice-download-button";
import { StripePortalButton } from "@/components/stripe-portal-button";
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

export default async function ClientDashboardPage() {
  if (!hasSupabase()) {
    return (
      <DashboardLayout active="/dashboard/client">
        <p className="text-muted-foreground">
          Connectez Supabase pour afficher vos réservations.
        </p>
      </DashboardLayout>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: reservations } = user
    ? await supabase
        .from("reservations")
        .select("*, tools(title)")
        .eq("client_id", user.id)
        .order("created_at", { ascending: false })
    : { data: [] };

  const { data: profile } = user
    ? await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle()
    : { data: null };

  return (
    <DashboardLayout active="/dashboard/client">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Mes réservations</h2>
          <p className="text-sm text-muted-foreground">
            Historique, statuts et solde à régler.
          </p>
        </div>
        <StripePortalButton />
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Exemple de ventilation paiement</CardTitle>
        </CardHeader>
        <CardContent>
          <PaymentSplit totalTtcCents={45000} />
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <CardTitle>Liste</CardTitle>
          <SendModal
            defaultEmail={profile?.email ?? user?.email ?? ""}
            defaultPhone={profile?.phone ?? ""}
          />
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Outil</TableHead>
                <TableHead>Période</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="text-right">TTC</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {(reservations ?? []).map((r: Record<string, unknown>) => (
                <TableRow key={String(r.id)}>
                  <TableCell>
                    {(r.tools as { title?: string } | null)?.title ?? "—"}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-sm">
                    {String(r.start_date)} → {String(r.end_date)}
                  </TableCell>
                  <TableCell>{String(r.status)}</TableCell>
                  <TableCell className="text-right">
                    {formatEUR(Number(r.amount_ttc_cents))}
                  </TableCell>
                  <TableCell className="text-right">
                    <InvoiceDownloadButton reservationId={String(r.id)} />
                  </TableCell>
                </TableRow>
              ))}
              {(!reservations || reservations.length === 0) && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    Aucune réservation —{" "}
                    <Link href="/catalogue" className="text-primary underline">
                      catalogue
                    </Link>
                    .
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
