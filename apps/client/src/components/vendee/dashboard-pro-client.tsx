"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { formatEUR } from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import { useTenantOptional } from "@/components/tenant-provider";
import { TENANT_IDS } from "@/lib/tenant/constants";
import type { Tool } from "@/lib/database.types";

function stockStatusLabel(s: Tool["stock_status"]): string {
  switch (s) {
    case "available":
      return "Disponible";
    case "limited":
      return "Limité";
    case "unavailable":
      return "Indisponible";
    default:
      return s;
  }
}

const tabs = ["chat", "stock", "calendar", "factures"] as const;
type Tab = (typeof tabs)[number];

export function DashboardProClient({ defaultTab }: { defaultTab?: string }) {
  const sp = useSearchParams();
  const router = useRouter();
  const tabParam = sp.get("tab");
  const tab: Tab =
    tabParam && tabs.includes(tabParam as Tab)
      ? (tabParam as Tab)
      : defaultTab && tabs.includes(defaultTab as Tab)
        ? (defaultTab as Tab)
        : "chat";

  const setTab = (v: string) => {
    router.push(`/dashboard/pro?tab=${encodeURIComponent(v)}`);
  };

  return (
    <div className="w-full max-w-5xl">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <p className="text-muted-foreground text-sm max-w-xl">
          Devis IA, stock en direct, rendez-vous SMS et facturation artisan.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/pro/messagerie">Messagerie pro</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/import-tracktor">Import Tracktor</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/catalogue">Catalogue public</Link>
          </Button>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="mt-8">
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="chat">Devis</TabsTrigger>
          <TabsTrigger value="stock">Stock</TabsTrigger>
          <TabsTrigger value="calendar">RDV</TabsTrigger>
          <TabsTrigger value="factures">Factures</TabsTrigger>
        </TabsList>

        <TabsContent value="chat" className="mt-6">
          <ChatPanel />
        </TabsContent>
        <TabsContent value="stock" className="mt-6">
          <StockPanel />
        </TabsContent>
        <TabsContent value="calendar" className="mt-6">
          <CalendarPanel />
        </TabsContent>
        <TabsContent value="factures" className="mt-6">
          <FacturesPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ChatPanel() {
  const [prompt, setPrompt] = useState(
    "Location nacelle 12 m, 2 jours sur La Roche avec livraison"
  );
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    reference?: string;
    publicUrl?: string;
    pdfUrl?: string;
    ai?: unknown;
    requiresAdminApproval?: boolean;
  } | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    setLoading(true);
    setErr(null);
    setResult(null);
    try {
      const res = await fetch("/api/ai/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erreur");
      setResult(data);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Erreur");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Assistant devis</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Textarea
          rows={4}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Décrivez l’outil, la durée et la ville (ex. mini-pelle, 2 jours, Les Sables)"
        />
        <Button
          type="button"
          onClick={submit}
          disabled={loading}
          aria-busy={loading}
        >
          <Send className="size-7 opacity-100" aria-hidden />
          {loading ? "Génération…" : "Générer le devis"}
        </Button>
        {err && <p className="text-sm text-destructive">{err}</p>}
        {result && (
          <div className="rounded-lg border bg-muted/40 p-4 text-sm space-y-2">
            <p>
              <strong>Réf.</strong> {String(result.reference ?? "")}
            </p>
            {result.publicUrl && (
              <p>
                <Link
                  href={String(result.publicUrl)}
                  className="text-primary underline"
                  target="_blank"
                >
                  Lien public devis
                </Link>
              </p>
            )}
            {result.pdfUrl && (
              <p>
                <a
                  href={String(result.pdfUrl)}
                  className="text-primary underline"
                  target="_blank"
                  rel="noreferrer"
                >
                  Télécharger PDF
                </a>
              </p>
            )}
            <pre className="text-xs overflow-auto max-h-48">
              {JSON.stringify(result.ai, null, 2)}
            </pre>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function stockLevels(t: Tool) {
  const u = t.stock_units ?? 1;
  const m = t.stock_minimum ?? 1;
  return { units: u, minimum: m, below: u < m };
}

function ToolStockRow({
  tool,
  onUpdate,
}: {
  tool: Tool;
  onUpdate: () => void;
}) {
  const { below, units, minimum } = stockLevels(tool);
  const [u, setU] = useState(String(units));
  const [min, setMin] = useState(String(minimum));
  const [saving, setSaving] = useState(false);

  const saveLevels = async () => {
    const nu = Number.parseInt(u, 10);
    const nm = Number.parseInt(min, 10);
    if (!Number.isFinite(nu) || nu < 0 || !Number.isFinite(nm) || nm < 0) return;
    setSaving(true);
    await fetch("/api/stock/update", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        toolId: tool.id,
        stockUnits: nu,
        stockMinimum: nm,
      }),
    });
    setSaving(false);
    onUpdate();
  };

  const toggle = async (next: Tool["stock_status"]) => {
    await fetch("/api/stock/update", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toolId: tool.id, stockStatus: next }),
    });
    onUpdate();
  };

  return (
    <Card
      className={
        below ? "border-2 border-destructive/70 shadow-[0_0_0_1px_rgba(239,68,68,0.15)]" : ""
      }
    >
      <CardContent className="flex flex-col gap-4 py-4 lg:flex-row lg:flex-wrap lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-medium">{tool.title}</p>
            {below && (
              <span className="inline-flex items-center gap-1 rounded-full bg-destructive/15 px-2 py-0.5 text-xs font-medium text-destructive">
                <AlertTriangle className="size-3.5 shrink-0" aria-hidden />
                Sous le seuil ({units}/{minimum})
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            {formatEUR(tool.price_per_day_cents)}/j — {stockStatusLabel(tool.stock_status)}
          </p>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <div className="grid gap-1">
              <Label htmlFor={`su-${tool.id}`} className="text-xs">
                Stock (unités)
              </Label>
              <Input
                id={`su-${tool.id}`}
                type="number"
                min={0}
                className="h-9 w-24"
                value={u}
                onChange={(e) => setU(e.target.value)}
              />
            </div>
            <div className="grid gap-1">
              <Label htmlFor={`sm-${tool.id}`} className="text-xs">
                Seuil minimum
              </Label>
              <Input
                id={`sm-${tool.id}`}
                type="number"
                min={0}
                className="h-9 w-24"
                value={min}
                onChange={(e) => setMin(e.target.value)}
              />
            </div>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="mb-0.5"
              disabled={saving}
              onClick={() => void saveLevels()}
            >
              {saving ? "…" : "Enregistrer"}
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {(["available", "limited", "unavailable"] as const).map((s) => (
            <Button
              key={s}
              size="sm"
              variant={tool.stock_status === s ? "default" : "outline"}
              onClick={() => void toggle(s)}
            >
              {stockStatusLabel(s)}
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function StockPanel() {
  const tenant = useTenantOptional();
  const tid = tenant?.id ?? TENANT_IDS.locInterTp;
  const supabase = useMemo(() => createClient(), []);
  const [tools, setTools] = useState<Tool[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("tools")
      .select("*")
      .eq("tenant_id", tid)
      .order("title");
    setTools((data as Tool[]) ?? []);
    setLoading(false);
  }, [supabase, tid]);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    const ch = supabase
      .channel("tools-vendee")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "tools",
          filter: `tenant_id=eq.${tid}`,
        },
        () => {
          load();
        }
      )
      .subscribe();
    return () => {
      clearTimeout(t);
      void supabase.removeChannel(ch);
    };
  }, [supabase, tid, load]);

  if (loading) {
    return (
      <div className="grid gap-4" aria-busy aria-label="Chargement du stock">
        {[0, 1, 2].map((i) => (
          <Card key={i}>
            <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton className="h-6 w-48 rounded-md" />
                <Skeleton className="h-5 w-72 max-w-full rounded-md" />
              </div>
              <div className="flex flex-wrap gap-2">
                <Skeleton className="h-12 w-28 rounded-lg" />
                <Skeleton className="h-12 w-24 rounded-lg" />
                <Skeleton className="h-12 w-32 rounded-lg" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const alertCount = tools.filter((t) => stockLevels(t).below).length;

  return (
    <div className="grid gap-4">
      {alertCount > 0 && (
        <div
          role="alert"
          className="flex gap-3 rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <AlertTriangle className="size-5 shrink-0" aria-hidden />
          <div>
            <p className="font-medium">
              {alertCount} produit{alertCount > 1 ? "s sont" : " est"} sous le stock minimum
              configuré.
            </p>
            <p className="mt-1 text-destructive/90">
              Les cartes concernées sont surlignées en rouge — réapprovisionnez ou ajustez le
              statut.
            </p>
          </div>
        </div>
      )}
      {tools.map((t) => (
        <ToolStockRow
          key={`${t.id}-${t.stock_units ?? 1}-${t.stock_minimum ?? 1}`}
          tool={t}
          onUpdate={load}
        />
      ))}
      {tools.length === 0 && (
        <p className="text-muted-foreground">
          Aucun outil — exécutez la migration Vendée ou vérifiez le tenant.
        </p>
      )}
    </div>
  );
}

function CalendarPanel() {
  const [client_name, setClientName] = useState("");
  const [client_phone, setClientPhone] = useState("");
  const [city, setCity] = useState("La Roche-sur-Yon");
  const [starts, setStarts] = useState("");
  const [ends, setEnds] = useState("");
  const [notes, setNotes] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [list, setList] = useState<
    { id: string; client_name: string; starts_at: string; ends_at: string }[]
  >([]);

  const refresh = async () => {
    const res = await fetch("/api/appointments");
    const data = await res.json();
    if (data.appointments) setList(data.appointments);
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void refresh();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const submit = async () => {
    setLoading(true);
    setMsg(null);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_name,
          client_phone,
          city,
          starts_at: new Date(starts).toISOString(),
          ends_at: new Date(ends).toISOString(),
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erreur");
      setMsg(
        data.sms
          ? "RDV enregistré — un SMS de confirmation a été envoyé au client."
          : "RDV enregistré — le SMS n’a pas pu être envoyé (vérifiez le numéro et la configuration)."
      );
      void refresh();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Erreur");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Nouveau RDV</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label>Client</Label>
            <Input
              value={client_name}
              onChange={(e) => setClientName(e.target.value)}
            />
          </div>
          <div>
            <Label>Téléphone (+33…)</Label>
            <Input
              value={client_phone}
              onChange={(e) => setClientPhone(e.target.value)}
            />
          </div>
          <div>
            <Label>Ville</Label>
            <Input value={city} onChange={(e) => setCity(e.target.value)} />
          </div>
          <div>
            <Label>Début</Label>
            <Input
              type="datetime-local"
              value={starts}
              onChange={(e) => setStarts(e.target.value)}
            />
          </div>
          <div>
            <Label>Fin</Label>
            <Input
              type="datetime-local"
              value={ends}
              onChange={(e) => setEnds(e.target.value)}
            />
          </div>
          <div>
            <Label>Notes</Label>
            <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <Button
            type="button"
            onClick={submit}
            disabled={loading}
            aria-busy={loading}
          >
            {loading ? "Enregistrement…" : "Enregistrer + SMS"}
          </Button>
          {msg && <p className="text-sm">{msg}</p>}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>À venir</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {list.map((a) => (
            <div key={a.id} className="rounded border p-2">
              <p className="font-medium">{a.client_name}</p>
              <p className="text-muted-foreground">
                {new Date(a.starts_at).toLocaleString("fr-FR")} →{" "}
                {new Date(a.ends_at).toLocaleString("fr-FR")}
              </p>
            </div>
          ))}
          {list.length === 0 && (
            <p className="text-muted-foreground">Aucun RDV.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function FacturesPanel() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Abonnement & facturation</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Abonnement artisan à partir de <strong>49 €/mois</strong>. Après validation du
          paiement, votre espace est mis à jour automatiquement.
        </p>
        <Button asChild>
          <Link href="/subscribe">Souscrire ou gérer l’abonnement</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/dashboard/compta">Comptabilité (historique)</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
