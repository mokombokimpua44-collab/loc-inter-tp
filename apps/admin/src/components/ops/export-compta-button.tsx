"use client";

export function ExportComptaButton({
  year,
  month,
  label,
}: {
  year: number;
  month: number;
  label?: string;
}) {
  const href = `/api/export/compta-mois?year=${year}&month=${month}`;
  return (
    <a
      href={href}
      className="inline-flex items-center gap-2 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm font-medium text-emerald-300 hover:bg-emerald-500/20"
    >
      {label ?? "Exporter Excel (mois)"}
    </a>
  );
}
