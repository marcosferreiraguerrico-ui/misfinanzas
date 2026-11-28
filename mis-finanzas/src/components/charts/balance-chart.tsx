"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { SeriesPoint } from "@/lib/finance";
import { formatMoneyCompact } from "@/lib/format";
import { MoneyTooltip } from "./chart-tooltip";

export function BalanceChart({ data, height = 260 }: { data: SeriesPoint[]; height?: number }) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
          <defs>
            <linearGradient id="saldoFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0b6e40" stopOpacity={0.22} />
              <stop offset="100%" stopColor="#0b6e40" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="#eef2f6" />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748b" }} tickLine={false} axisLine={false} minTickGap={16} />
          <YAxis tickFormatter={formatMoneyCompact} tick={{ fontSize: 11, fill: "#64748b" }} tickLine={false} axisLine={false} width={64} domain={["auto", "auto"]} />
          <Tooltip content={<MoneyTooltip />} cursor={{ stroke: "#94a3b8", strokeDasharray: "3 3" }} />
          <Area
            type="monotone"
            dataKey="saldo"
            name="Dinero disponible"
            stroke="#0b6e40"
            strokeWidth={2}
            fill="url(#saldoFill)"
            dot={data.length <= 12 ? { r: 4, fill: "#0b6e40", stroke: "#fff", strokeWidth: 2 } : false}
            activeDot={{ r: 5, stroke: "#fff", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
