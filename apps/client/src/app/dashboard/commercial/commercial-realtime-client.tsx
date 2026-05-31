"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { hasSupabase } from "@/lib/env";
import type { Quote } from "@/lib/database.types";
import { formatEUR } from "@/lib/constants";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export function CommercialRealtimeClient({
  tenantId,
  initialQuotes,
}: {
  tenantId: string;
  initialQuotes: Quote[];
}) {
  const [rows, setRows] = useState<Quote[]>(initialQuotes);

  const refresh = useCallback(async () => {
    if (!hasSupabase()) return;
    const supabase = createClient();
    const { data } = await supabase
      .from("quotes")
      .select("*")
      .eq("tenant_id", tenantId)
      .order("created_at", { ascending: false })
      .limit(80);
    if (data) setRows(data as Quote[]);
  }, [tenantId]);

  useEffect(() => {
    if (!hasSupabase()) return;
    const supabase = createClient();
    const channel = supabase
      .channel(`quotes-tenant-${tenantId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "quotes",
          filter: `tenant_id=eq.${tenantId}`,
        },
        () => {
          void refresh();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [tenantId, refresh]);

  const pending = rows.filter(
    (q) =>
      (q.metadata as { requires_admin_approval?: boolean })?.requires_admin_approval ===
        true &&
      (q.metadata as { approval_status?: string })?.approval_status === "pending"
  );

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-lg font-semibold">Dossiers sensibles (validation requise)</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Montants au-dessus du seuil défini — validez, modifiez ou refusez depuis votre
          process interne (workflow complet à brancher sur votre CRM).
        </p>
        <Table className="mt-4">
          <TableHeader>
            <TableRow>
              <TableHead>Réf.</TableHead>
              <TableHead>Client</TableHead>
              <TableHead className="text-right">TTC</TableHead>
              <TableHead>Statut</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pending.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground">
                  Aucune demande en attente de validation.
                </TableCell>
              </TableRow>
            ) : (
              pending.map((q) => (
                <TableRow key={q.id}>
                  <TableCell className="font-mono text-sm">{q.reference}</TableCell>
                  <TableCell>{q.client_name ?? "—"}</TableCell>
                  <TableCell className="text-right">
                    {formatEUR(q.amount_ttc_cents ?? 0)}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">En attente</Badge>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </section>

      <section>
        <h2 className="text-lg font-semibold">Tous les devis (temps réel)</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Mise à jour instantanée lorsque le commercial ou le client crée ou modifie un devis
          (Supabase Realtime — publication <code className="text-xs">quotes</code> requise).
        </p>
        <Table className="mt-4">
          <TableHeader>
            <TableRow>
              <TableHead>Réf.</TableHead>
              <TableHead>Titre</TableHead>
              <TableHead className="text-right">TTC</TableHead>
              <TableHead>Statut</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((q) => (
              <TableRow key={q.id}>
                <TableCell className="font-mono text-sm">{q.reference}</TableCell>
                <TableCell>{q.title ?? "—"}</TableCell>
                <TableCell className="text-right">
                  {formatEUR(q.amount_ttc_cents ?? 0)}
                </TableCell>
                <TableCell>{q.status}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>
    </div>
  );
}
