"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { CategorySlice } from "@/lib/calc";
import { CategoryIcon } from "@/lib/icons";
import { formatARS } from "@/lib/format";
import { ChartTooltip } from "./ChartTooltip";

const MAX_SLICES = 6;

/** Las categorías más chicas se agrupan en "Otras" para que el gráfico sea legible. */
export function groupSlices(slices: CategorySlice[]): CategorySlice[] {
  if (slices.length <= MAX_SLICES + 1) return slices;
  const top = slices.slice(0, MAX_SLICES);
  const rest = slices.slice(MAX_SLICES);
  const value = rest.reduce((s, r) => s + r.value, 0);
  const percent = rest.reduce((s, r) => s + r.percent, 0);
  const count = rest.reduce((s, r) => s + r.count, 0);
  return [...top, { id: "__rest__", name: `Otras (${rest.length})`, color: "#94a3b8", icon: "tag", value, percent, count }];
}

export function CategoryDonut({ slices, total }: { slices: CategorySlice[]; total: number }) {
  const data = groupSlices(slices);
  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <div className="relative h-44 w-44 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="64%" outerRadius="100%" paddingAngle={data.length > 1 ? 2 : 0} stroke="#fff" strokeWidth={2} isAnimationActive={false}>
              {data.map((s) => (
                <Cell key={s.id} fill={s.color} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[11px] text-slate-500">Total</span>
          <span className="text-sm font-bold tabular-nums text-slate-900">{formatARS(total)}</span>
        </div>
      </div>
      <ul className="w-full min-w-0 space-y-2">
        {data.map((s) => (
          <li key={s.id} className="flex items-center gap-2.5 text-sm">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: s.color + "1a", color: s.color }}>
              <CategoryIcon icon={s.icon} className="h-3.5 w-3.5" />
            </span>
            <span className="min-w-0 flex-1 truncate text-slate-700">{s.name}</span>
            <span className="shrink-0 text-xs tabular-nums text-slate-400">{s.percent.toFixed(1).replace(".", ",")}%</span>
            <span className="shrink-0 text-right font-medium tabular-nums text-slate-900">{formatARS(s.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
