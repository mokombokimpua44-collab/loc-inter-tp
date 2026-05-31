"use client";

import Papa from "papaparse";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type {
  TracktorClientRow,
  TracktorEnginRow,
  TracktorHistoriqueRow,
} from "@/lib/tracktorCsv";
import { createClient } from "@/lib/supabase";

type Parsed<T extends Record<string, string>> = {
  rows: T[];
  errors: string[];
};

function parseCsv<T extends Record<string, string>>(text: string): Parsed<T> {
  const out = Papa.parse<Record<string, unknown>>(text, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: false,
    delimitersToGuess: [",", ";", "\t", "|"],
  });

  const rows: T[] = [];
  const errors: string[] = [];

  if (out.errors?.length) {
    errors.push(
      ...out.errors.slice(0, 10).map((e) => `${e.row ?? "?"}: ${e.message}`)
    );
  }

  for (const r of out.data ?? []) {
    if (!r || typeof r !== "object") continue;
    const obj: Record<string, string> = {};
    for (const [k, v] of Object.entries(r)) {
      if (!k) continue;
      obj[k] = v == null ? "" : String(v);
    }
    const nonEmpty = Object.values(obj).some((v) => String(v).trim() !== "");
    if (nonEmpty) rows.push(obj as T);
  }

  return { rows, errors };
}

async function readFileText(file: File): Promise<string> {
  return await file.text();
}

export default function TracktorImport() {
  const [clientsFile, setClientsFile] = useState<File | null>(null);
  const [enginsFile, setEnginsFile] = useState<File | null>(null);
  const [histFile, setHistFile] = useState<File | null>(null);

  const [clients, setClients] = useState<Parsed<TracktorClientRow> | null>(null);
  const [engins, setEngins] = useState<Parsed<TracktorEnginRow> | null>(null);
  const [hist, setHist] = useState<Parsed<TracktorHistoriqueRow> | null>(null);

  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const parseAll = useCallback(async () => {
    setMsg(null);
    setErrorMsg(null);
    setBusy(true);
    try {
      if (clientsFile) {
        const txt = await readFileText(clientsFile);
        setClients(parseCsv<TracktorClientRow>(txt));
      } else {
        setClients(null);
      }
      if (enginsFile) {
        const txt = await readFileText(enginsFile);
        setEngins(parseCsv<TracktorEnginRow>(txt));
      } else {
        setEngins(null);
      }
      if (histFile) {
        const txt = await readFileText(histFile);
        setHist(parseCsv<TracktorHistoriqueRow>(txt));
      } else {
        setHist(null);
      }
    } finally {
      setBusy(false);
    }
  }, [clientsFile, enginsFile, histFile]);

  const preview = useMemo(() => {
    const pc = clients?.rows?.slice(0, 3) ?? [];
    const pe = engins?.rows?.slice(0, 3) ?? [];
    const ph = hist?.rows?.slice(0, 3) ?? [];
    return { pc, pe, ph };
  }, [clients, engins, hist]);

  const [jwt, setJwt] = useState<string | null>(null);
  useEffect(() => {
    void (async () => {
      const supabase = createClient();
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token ?? null;
      setJwt(token);
    })();
  }, []);

  const importNow = useCallback(async () => {
    setMsg(null);
    setErrorMsg(null);
    setBusy(true);
    try {
      const res = await fetch("/api/import-tracktor", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}),
        },
        body: JSON.stringify({
          clients: clients?.rows ?? [],
          engins: engins?.rows ?? [],
          historique: hist?.rows ?? [],
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        inserted?: Record<string, number>;
      };
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error ?? "Import impossible.");
        return;
      }
      setMsg(
        `Import OK — clients: ${data.inserted?.clients ?? 0}, engins: ${
          data.inserted?.engins ?? 0
        }, historique: ${data.inserted?.locations ?? 0}.`
      );
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Import impossible.");
    } finally {
      setBusy(false);
    }
  }, [clients, engins, hist, jwt]);

  const hasParsedSomething = Boolean(clients || engins || hist);
  const canImport = Boolean(jwt) && hasParsedSomething && !busy;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <Card>
        <CardHeader>
          <CardTitle>Import Tracktor → LOC INTER TP</CardTitle>
          <CardDescription>
            Chargez 1 à 3 CSV (clients / engins / historique), prévisualisez, puis importez dans
            Supabase (upsert).
          </CardDescription>
        </CardHeader>

        <CardContent className="grid gap-6">
          {!jwt ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              Vous devez être connecté pour importer (token Supabase requis).
            </div>
          ) : null}

          <div className="grid gap-4 md:grid-cols-3">
            <div className="grid gap-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold">Clients</p>
                <Badge variant="secondary">{clients?.rows?.length ?? "—"} lignes</Badge>
              </div>
              <Input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => setClientsFile(e.target.files?.[0] ?? null)}
              />
              <p className="text-xs text-muted-foreground">
                Fichier: {clientsFile?.name ?? "—"}
              </p>
            </div>

            <div className="grid gap-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold">Engins</p>
                <Badge variant="secondary">{engins?.rows?.length ?? "—"} lignes</Badge>
              </div>
              <Input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => setEnginsFile(e.target.files?.[0] ?? null)}
              />
              <p className="text-xs text-muted-foreground">
                Fichier: {enginsFile?.name ?? "—"}
              </p>
            </div>

            <div className="grid gap-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold">Historique</p>
                <Badge variant="secondary">{hist?.rows?.length ?? "—"} lignes</Badge>
              </div>
              <Input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => setHistFile(e.target.files?.[0] ?? null)}
              />
              <p className="text-xs text-muted-foreground">
                Fichier: {histFile?.name ?? "—"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => void parseAll()}>
              {busy ? "Analyse…" : "Analyser / prévisualiser"}
            </Button>
            <Button type="button" variant="cta" size="sm" disabled={!canImport} onClick={() => void importNow()}>
              {busy ? "Import…" : "Importer"}
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <Card size="sm" className="border border-foreground/10">
              <CardHeader className="border-b">
                <CardTitle className="text-sm">Aperçu clients</CardTitle>
                <CardDescription className="text-xs">
                  3 premières lignes, après parsing.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <pre className="max-h-56 overflow-auto rounded-lg bg-muted p-3 text-[11px]">
                  {JSON.stringify(preview.pc, null, 2)}
                </pre>
              </CardContent>
            </Card>
            <Card size="sm" className="border border-foreground/10">
              <CardHeader className="border-b">
                <CardTitle className="text-sm">Aperçu engins</CardTitle>
                <CardDescription className="text-xs">3 premières lignes.</CardDescription>
              </CardHeader>
              <CardContent>
                <pre className="max-h-56 overflow-auto rounded-lg bg-muted p-3 text-[11px]">
                  {JSON.stringify(preview.pe, null, 2)}
                </pre>
              </CardContent>
            </Card>
            <Card size="sm" className="border border-foreground/10">
              <CardHeader className="border-b">
                <CardTitle className="text-sm">Aperçu historique</CardTitle>
                <CardDescription className="text-xs">3 premières lignes.</CardDescription>
              </CardHeader>
              <CardContent>
                <pre className="max-h-56 overflow-auto rounded-lg bg-muted p-3 text-[11px]">
                  {JSON.stringify(preview.ph, null, 2)}
                </pre>
              </CardContent>
            </Card>
          </div>

          {clients?.errors?.length || engins?.errors?.length || hist?.errors?.length ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <p className="font-semibold">Erreurs CSV (max 10)</p>
              <ul className="mt-2 list-disc pl-6">
                {(clients?.errors ?? [])
                  .concat(engins?.errors ?? [])
                  .concat(hist?.errors ?? [])
                  .slice(0, 10)
                  .map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
              </ul>
            </div>
          ) : null}

          {errorMsg ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
              {errorMsg}
            </div>
          ) : null}

          {msg ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              {msg}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

