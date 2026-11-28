"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { FlowPoint, Granularity } from "@/lib/calc";
import { formatCompactARS, formatDate, formatMonthKey, formatShortDate } from "@/lib/format";
import { AXIS_TICK, ChartTooltip, EXPENSE_COLOR, GRID_COLOR, INCOME_COLOR, Legend } from "./ChartTooltip";

export function IncomeExpenseChart({ data, granularity, height = 260 }: { data: FlowPoint[]; granularity: Granularity; height?: number }) {
  const fmtTick = (k: string) => (granularity === "day" ? formatShortDate(k) : formatMonthKey(k));
  const fmtLabel = (k: string) => (granularity === "day" ? formatDate(k) : formatMonthKey(k, true));
  return (
    <div>
      <Legend items={[{ label: "Ingresos", color: INCOME_COLOR }, { label: "Gastos", color: EXPENSE_COLOR }]} />
      <div className="mt-3" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }} barGap={2} barCategoryGap={data.length > 20 ? "6%" : "14%"}>
            <CartesianGrid vertical={false} stroke={GRID_COLOR} />
            <XAxis dataKey="key" tickFormatter={fmtTick} tick={AXIS_TICK} axisLine={false} tickLine={false} minTickGap={16} />
            <YAxis tickFormatter={formatCompactARS} tick={AXIS_TICK} axisLine={false} tickLine={false} width={64} />
            <Tooltip cursor={{ fill: "#f1f5f9" }} content={<ChartTooltip labelFormatter={fmtLabel} />} />
            <Bar dataKey="income" name="Ingresos" fill={INCOME_COLOR} radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
            <Bar dataKey="expense" name="Gastos" fill={EXPENSE_COLOR} radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
