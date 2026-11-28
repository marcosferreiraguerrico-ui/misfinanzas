"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { CategorySlice } from "@/lib/finance";
import { CategoryIcon } from "@/lib/icons";
import { formatMoney, formatPercent } from "@/lib/format";
import { MoneyTooltip } from "./chart-tooltip";

/** Dona con las 5 categorías principales + "Resto", y la lista completa al lado */
export function CategoryChart({ data, limit }: { data: CategorySlice[]; limit?: number }) {
  const top = data.slice(0, 5);
  const restTotal = data.slice(5).reduce((s, d) => s + d.total, 0);
  const pieData = [
    ...top.map((d) => ({ name: d.name, value: d.total, color: d.color })),
    ...(restTotal > 0 ? [{ name: "Resto", value: restTotal, color: "#cbd5e1" }] : []),
  ];
  const list = limit ? data.slice(0, limit) : data;
  const max = data[0]?.total ?? 1;

  return (
    <div className="grid items-center gap-4 sm:grid-cols-[180px_1fr]">
      <div className="mx-auto h-44 w-44">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={pieData} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="100%" paddingAngle={2} stroke="#fff" strokeWidth={2}>
              {pieData.map((d, i) => (
                <Cell key={i} fill={d.color} />
              ))}
            </Pie>
            <Tooltip content={<MoneyTooltip />} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="space-y-2.5">
        {list.map((d) => (
          <li key={d.categoryId}>
            <div className="flex items-center gap-2 text-sm">
              <span className="rounded-full p-1" style={{ backgroundColor: d.color + "22", color: d.color }}>
                <CategoryIcon icon={d.icon} className="h-3.5 w-3.5" />
              </span>
              <span className="flex-1 truncate text-slate-700">{d.name}</span>
              <span className="text-xs text-slate-400">{formatPercent(d.share)}</span>
              <span className="font-semibold text-slate-800 tabular-nums">{formatMoney(d.total)}</span>
            </div>
            <div className="mt-1 ml-8 h-1.5 rounded-full bg-slate-100">
              <div className="h-1.5 rounded-full" style={{ width: `${Math.max(2, (d.total / max) * 100)}%`, backgroundColor: d.color }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
