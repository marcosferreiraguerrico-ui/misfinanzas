"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { BalancePoint, Granularity } from "@/lib/calc";
import { formatCompactARS, formatDate, formatMonthKey, formatShortDate } from "@/lib/format";
import { AXIS_TICK, BALANCE_COLOR, ChartTooltip, GRID_COLOR } from "./ChartTooltip";

export function BalanceChart({ data, granularity, height = 260 }: { data: BalancePoint[]; granularity: Granularity; height?: number }) {
  const fmtTick = (k: string) => (granularity === "day" ? formatShortDate(k) : formatMonthKey(k));
  const fmtLabel = (k: string) => (granularity === "day" ? formatDate(k) : `Fin de ${formatMonthKey(k, true)}`);
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="balanceFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={BALANCE_COLOR} stopOpacity={0.22} />
              <stop offset="100%" stopColor={BALANCE_COLOR} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={GRID_COLOR} />
          <XAxis dataKey="key" tickFormatter={fmtTick} tick={AXIS_TICK} axisLine={false} tickLine={false} minTickGap={20} />
          <YAxis tickFormatter={formatCompactARS} tick={AXIS_TICK} axisLine={false} tickLine={false} width={64} domain={["auto", "auto"]} />
          <Tooltip cursor={{ stroke: "#cbd5e1", strokeWidth: 1 }} content={<ChartTooltip labelFormatter={fmtLabel} />} />
          <Area
            type="monotone"
            dataKey="balance"
            name="Dinero disponible"
            stroke={BALANCE_COLOR}
            strokeWidth={2}
            fill="url(#balanceFill)"
            dot={false}
            activeDot={{ r: 5, stroke: "#fff", strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
