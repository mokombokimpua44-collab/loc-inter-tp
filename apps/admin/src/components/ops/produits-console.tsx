"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertCircle, ExternalLink, Package, Search } from "lucide-react";
import clsx from "clsx";

export type ProduitRow = {
  id: string;
  slug: string;
  title: string;
  category: string;
  subcategory: string | null;
  price_per_day_cents: number;
  specs: Record<string, string>;
  stock_units: number;
  stock_minimum: number;
  stock_status: string;
};

const CATEGORY_LABEL_FR: Record<string, string> = {
  btp: "BTP",
  plomberie: "Plomberie",
  nacelle_elevateur: "Nacelle / élévateur",
  terrassement: "Terrassement",
  compactage: "Compactage",
  beton_mortier: "Béton / mortier",
  energie_air: "Énergie / air",
  echafaudage: "Échafaudage",
  manutention: "Manutention",
  decoupe_percage: "Découpe / perçage",
  forage: "Forage",
  aspiration_nettoyage: "Aspiration / nettoyage",
  autre: "Autre",
};

function categoryLabel(cat: string) {
  return CATEGORY_LABEL_FR[cat] ?? cat;
}

function isServiceKind(specs: Record<string, string>) {
  const k = (specs.kind ?? specs.type ?? "").toLowerCase();
  return k === "service";
}

function tvaDisplay(specs: Record<string, string>) {
  const v = specs.tva_percent ?? specs.tva;
  if (v && /^\d/.test(String(v))) return `${v}%`;
  return "—";
}

function uniteDisplay(specs: Record<string, string>) {
  return specs.unite ?? specs.unit ?? "u.";
}

function prixHtApproxFromTtcDay(centsTtc: number, specs: Record<string, string>) {
  const tvaStr = specs.tva_percent ?? specs.tva;
  const rate = tvaStr ? Number.parseFloat(String(tvaStr).replace(",", ".")) : 20;
  const tva = Number.isFinite(rate) ? rate / 100 : 0.2;
  const ht = centsTtc / (1 + tva);
  return ht / 100;
}

export function ProduitsConsole({
  initialRows,
  catalogueBaseUrl,
}: {
  initialRows: ProduitRow[];
  /** URL du site catalogue (ex. http://localhost:3000) pour lien fiche publique */
  catalogueBaseUrl: string | null;
}) {
  const [q, setQ] = useState("");
  const [filterCat, setFilterCat] = useState<string>("tous");

  const categoriesInData = useMemo(() => {
    const s = new Set<string>();
    for (const r of initialRows) s.add(r.category);
    return [...s].sort();
  }, [initialRows]);

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return initialRows.filter((r) => {
      if (filterCat !== "tous" && r.category !== filterCat) return false;
      if (!qq) return true;
      return (
        r.title.toLowerCase().includes(qq) ||
        r.slug.toLowerCase().includes(qq) ||
        (r.subcategory ?? "").toLowerCase().includes(qq)
      );
    });
  }, [initialRows, q, filterCat]);

  const alertes = useMemo(
    () =>
      initialRows.filter(
        (p) =>
          p.stock_units < p.stock_minimum &&
          !isServiceKind(p.specs ?? {})
      ),
    [initialRows]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white">Produits &amp; stocks</h2>
          <p className="mt-1 text-sm text-[var(--color-ops-muted)]">
            {initialRows.length} article(s) — catalogue{" "}
            <code className="text-xs text-gray-500">tools</code> (LOC INTER TP).
          </p>
        </div>
      </div>

      {alertes.length > 0 && (
        <div
          role="alert"
          className="flex gap-2 rounded-lg border border-orange-500/25 bg-orange-500/10 px-4 py-2.5 text-sm text-orange-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-orange-400" aria-hidden />
          <span>
            {alertes.length} produit(s) sous le stock minimum (hors type « service » dans{" "}
            <code className="text-[11px]">specs.kind</code>) :{" "}
            {alertes.map((p) => p.title).join(", ")}
          </span>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <label className="relative min-w-[200px] max-w-md flex-1 text-xs text-[var(--color-ops-muted)]">
          Recherche
          <Search className="pointer-events-none absolute left-3 top-[26px] h-4 w-4 text-gray-500" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Nom, référence (slug), sous-catégorie…"
            className="mt-1 w-full rounded-md border border-[var(--color-ops-border)] bg-black/30 py-2 pl-9 pr-3 text-sm text-white placeholder:text-gray-600"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-[var(--color-ops-muted)]">
          Catégorie
          <select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            className="rounded-md border border-[var(--color-ops-border)] bg-black/30 px-3 py-2 text-sm text-white"
          >
            <option value="tous">Toutes catégories</option>
            {categoriesInData.map((c) => (
              <option key={c} value={c}>
                {categoryLabel(c)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="overflow-x-auto rounded-lg border border-[var(--color-ops-border)]">
        <table className="w-full min-w-[960px] text-left text-sm">
          <thead className="bg-black/30 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-ops-muted)]">
            <tr>
              <th className="px-4 py-3">Référence</th>
              <th className="px-4 py-3">Nom</th>
              <th className="px-4 py-3">Catégorie</th>
              <th className="px-4 py-3 text-right">Prix HT (estim.)</th>
              <th className="px-4 py-3 text-right">TVA</th>
              <th className="px-4 py-3 text-right">Stock</th>
              <th className="px-4 py-3 text-right">Stock min.</th>
              <th className="px-4 py-3 text-right">Lien</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-ops-border)]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-14 text-center text-[var(--color-ops-muted)]">
                  <Package className="mx-auto mb-2 h-10 w-10 opacity-25" aria-hidden />
                  Aucun produit ne correspond.
                </td>
              </tr>
            ) : (
              filtered.map((p) => {
                const alerte =
                  p.stock_units < p.stock_minimum && !isServiceKind(p.specs ?? {});
                return (
                  <tr
                    key={p.id}
                    className={clsx("hover:bg-white/5", alerte && "bg-orange-500/5")}
                  >
                    <td className="px-4 py-3 font-mono text-xs text-gray-400">{p.slug}</td>
                    <td className="max-w-[240px] px-4 py-3">
                      <div className="flex items-center gap-2">
                        {alerte && (
                          <AlertCircle
                            className="h-3.5 w-3.5 shrink-0 text-orange-400"
                            aria-hidden
                          />
                        )}
                        <span className="font-medium text-white">{p.title}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-md bg-white/5 px-2 py-1 text-xs text-gray-300">
                        {categoryLabel(p.category)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-white">
                      {prixHtApproxFromTtcDay(p.price_per_day_cents, p.specs ?? {}).toLocaleString(
                        "fr-FR",
                        { minimumFractionDigits: 2, maximumFractionDigits: 2 }
                      )}{" "}
                      €
                      <span className="block text-[10px] font-normal text-gray-500">
                        / jour (à partir du TTC catalogue)
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-gray-400">
                      {tvaDisplay(p.specs ?? {})}
                    </td>
                    <td
                      className={clsx(
                        "px-4 py-3 text-right font-semibold",
                        alerte ? "text-orange-400" : "text-white"
                      )}
                    >
                      {p.stock_units} {uniteDisplay(p.specs ?? {})}
                    </td>
                    <td className="px-4 py-3 text-right text-gray-400">{p.stock_minimum}</td>
                    <td className="px-4 py-3 text-right">
                      {catalogueBaseUrl ? (
                        <Link
                          href={`${catalogueBaseUrl.replace(/\/$/, "")}/outil/${encodeURIComponent(p.slug)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:underline"
                        >
                          Fiche <ExternalLink className="h-3 w-3" aria-hidden />
                        </Link>
                      ) : (
                        <span className="text-xs text-gray-600">—</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-gray-500">
        Édition catalogue : portail loueur / admin site public. Prix HT ci-dessus est une estimation à
        partir du TTC et de la TVA indiquée dans <code className="text-[11px]">specs</code> (sinon 20
        %).
      </p>
    </div>
  );
}
