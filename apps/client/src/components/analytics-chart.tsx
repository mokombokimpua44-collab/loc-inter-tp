"use client";

import { useSyncExternalStore } from "react";
import {
  Bar,
  BarChart,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatEUR } from "@/lib/constants";

const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function AnalyticsChart({
  data,
}: {
  data: { month: string; caCents: number }[];
}) {
  const mounted = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  if (!mounted) {
    return (
      <div
        className="h-[280px] w-full min-w-0 animate-pulse rounded-lg bg-muted"
        aria-hidden
      />
    );
  }

  return (
    <div className="h-[280px] w-full min-w-0">
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={data}>
          <XAxis dataKey="month" tick={{ fontSize: 14 }} />
          <YAxis
            tick={{ fontSize: 14 }}
            tickFormatter={(v) => `${Math.round(v / 100)}€`}
          />
          <Tooltip
            formatter={(value) =>
              formatEUR(typeof value === "number" ? value : Number(value ?? 0))
            }
            labelFormatter={(l) => String(l)}
          />
          <Bar dataKey="caCents" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]}>
            <LabelList
              dataKey="caCents"
              position="top"
              className="fill-foreground text-sm font-medium"
              formatter={(label) => {
                const n =
                  typeof label === "number"
                    ? label
                    : label == null
                      ? 0
                      : Number.parseFloat(String(label));
                return formatEUR(Number.isFinite(n) ? n : 0);
              }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
