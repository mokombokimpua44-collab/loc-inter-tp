"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Loader2, Play, RefreshCw, X } from "lucide-react";

type Snapshot = {
  tenantId: string;
  role: string;
  pendingActions: {
    id: string;
    actionType: string;
    status: string;
    requiresApproval: boolean;
    payload: unknown;
    createdAt: string;
  }[];
  memorySummaries: {
    id: string;
    key: string;
    value: unknown;
    updatedAt: string;
  }[];
  recentAudit: {
    id: string;
    eventType: string;
    actorType: string;
    createdAt: string;
    payload: unknown;
  }[];
};

export function IaConsole() {
  const [data, setData] = useState<Snapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);

  const load = useCallback(async (opts?: { initial?: boolean }) => {
    if (!opts?.initial) setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/ai-console", { cache: "no-store" });
      const j = (await res.json()) as Snapshot & { error?: string };
      if (!res.ok) throw new Error(j.error ?? res.statusText);
      setData(j);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void load({ initial: true });
    }, 0);
    return () => window.clearTimeout(id);
  }, [load]);

  async function approve(id: string, approved: boolean) {
    if (!data) return;
    setActing(id);
    try {
      const res = await fetch("/api/admin/actions/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: data.tenantId,
          actionId: id,
          approved,
          reason: approved ? "Validé depuis la console IA" : "Refusé depuis la console IA",
        }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error((j as { error?: string }).error ?? res.statusText);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setActing(null);
    }
  }

  async function execute(id: string) {
    if (!data) return;
    setActing(id);
    try {
      const res = await fetch("/api/admin/actions/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantId: data.tenantId, actionId: id }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error((j as { error?: string }).error ?? res.statusText);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setActing(null);
    }
  }

  if (loading && !data) {
    return (
      <div className="flex items-center gap-2 text-sm text-[var(--color-ops-muted)]">
        <Loader2 className="size-4 animate-spin" />
        Chargement de la console…
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--color-ops-muted)]">
          Rôle : <span className="font-mono text-emerald-300/90">{data?.role ?? "—"}</span>
        </p>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-2 rounded-md border border-[var(--color-ops-border)] bg-black/30 px-3 py-1.5 text-sm text-white hover:bg-white/5"
        >
          <RefreshCw className="size-4" />
          Actualiser
        </button>
      </div>

      {error ? (
        <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-100">
          {error}
        </p>
      ) : null}

      <section>
        <h3 className="text-sm font-semibold uppercase tracking-wide text-emerald-400/90">
          Actions en attente
        </h3>
        <div className="mt-3 overflow-x-auto rounded-lg border border-[var(--color-ops-border)]">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-black/30 text-[var(--color-ops-muted)]">
              <tr>
                <th className="px-3 py-2">Type</th>
                <th className="px-3 py-2">Statut</th>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2">Décision</th>
              </tr>
            </thead>
            <tbody>
              {(data?.pendingActions ?? []).length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-3 py-6 text-[var(--color-ops-muted)]">
                    Aucune action en attente.
                  </td>
                </tr>
              ) : (
                data!.pendingActions.map((a) => (
                  <tr key={a.id} className="border-t border-[var(--color-ops-border)]">
                    <td className="px-3 py-2 font-mono text-xs">{a.actionType}</td>
                    <td className="px-3 py-2">{a.status}</td>
                    <td className="px-3 py-2 text-xs text-gray-500">
                      {new Date(a.createdAt).toLocaleString("fr-FR")}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex gap-2">
                        {a.status === "approved" ? (
                          <button
                            type="button"
                            disabled={acting === a.id}
                            onClick={() => void execute(a.id)}
                            className="inline-flex items-center gap-1 rounded bg-sky-600 px-2 py-1 text-xs text-white hover:bg-sky-500 disabled:opacity-50"
                          >
                            <Play className="size-3" />
                            Exécuter
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={acting === a.id}
                          onClick={() => void approve(a.id, true)}
                          className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-1 text-xs text-white hover:bg-emerald-500 disabled:opacity-50"
                        >
                          <Check className="size-3" />
                          Approuver
                        </button>
                        <button
                          type="button"
                          disabled={acting === a.id}
                          onClick={() => void approve(a.id, false)}
                          className="inline-flex items-center gap-1 rounded border border-red-500/50 px-2 py-1 text-xs text-red-200 hover:bg-red-500/10 disabled:opacity-50"
                        >
                          <X className="size-3" />
                          Refuser
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h3 className="text-sm font-semibold uppercase tracking-wide text-emerald-400/90">
          Synthèses mémoire (récentes)
        </h3>
        <ul className="mt-3 space-y-2">
          {(data?.memorySummaries ?? []).length === 0 ? (
            <li className="text-sm text-[var(--color-ops-muted)]">Aucune synthèse indexée.</li>
          ) : (
            data!.memorySummaries.map((m) => (
              <li
                key={m.id}
                className="rounded-lg border border-[var(--color-ops-border)] bg-[var(--color-ops-panel)] px-3 py-2 text-xs"
              >
                <span className="font-mono text-emerald-300/80">{m.key}</span>
                <pre className="mt-1 max-h-28 overflow-auto text-gray-400">
                  {JSON.stringify(m.value, null, 2)}
                </pre>
              </li>
            ))
          )}
        </ul>
      </section>

      <section>
        <h3 className="text-sm font-semibold uppercase tracking-wide text-emerald-400/90">
          Journal d&apos;audit
        </h3>
        <ul className="mt-3 max-h-80 space-y-2 overflow-y-auto text-xs">
          {(data?.recentAudit ?? []).map((l) => (
            <li
              key={l.id}
              className="rounded border border-[var(--color-ops-border)] bg-black/20 px-3 py-2"
            >
              <span className="text-gray-500">
                {new Date(l.createdAt).toLocaleString("fr-FR")}
              </span>{" "}
              <span className="font-mono text-emerald-300/80">{l.eventType}</span>{" "}
              <span className="text-gray-600">({l.actorType})</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
