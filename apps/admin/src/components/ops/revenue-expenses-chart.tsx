"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export type RevenueExpenseDatum = {
  mois: string;
  ca: number;
  depenses: number;
};

export function RevenueExpensesChart({ data }: { data: RevenueExpenseDatum[] }) {
  if (data.length === 0) {
    return (
      <p className="text-sm text-[var(--color-ops-muted)]">
        Aucune donnée sur la période — enregistrez des factures payées ou des dépenses.
      </p>
    );
  }

  return (
    <div className="h-[320px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
          <XAxis dataKey="mois" tick={{ fill: "#9ca3af", fontSize: 11 }} />
          <YAxis
            tick={{ fill: "#9ca3af", fontSize: 11 }}
            tickFormatter={(v) => `${v.toLocaleString("fr-FR")} €`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#111827",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: 8,
            }}
            labelStyle={{ color: "#e5e7eb" }}
            formatter={(value: number | string, name: string) => [
              typeof value === "number"
                ? `${value.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`
                : value,
              name,
            ]}
          />
          <Legend />
          <Bar
            dataKey="ca"
            name="CA encaissé (factures payées)"
            fill="#34d399"
            radius={[4, 4, 0, 0]}
          />
          <Bar dataKey="depenses" name="Dépenses" fill="#f87171" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
