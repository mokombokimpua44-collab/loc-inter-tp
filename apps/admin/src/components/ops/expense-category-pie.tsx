"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

const COLORS = ["#D4A843", "#34d399", "#60a5fa", "#a78bfa", "#f87171", "#94a3b8"];

export type PieDatum = { name: string; value: number };

export function ExpenseCategoryPie({ data }: { data: PieDatum[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-[220px] items-center justify-center text-sm text-[var(--color-ops-muted)]">
        Aucune dépense enregistrée
      </div>
    );
  }

  return (
    <div className="h-[220px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={85}
            paddingAngle={3}
            dataKey="value"
            nameKey="name"
          >
            {data.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: "#111827",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: 8,
            }}
            formatter={(v: number) =>
              `${v.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`
            }
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
