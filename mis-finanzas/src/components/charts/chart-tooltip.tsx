"use client";

import { formatMoney } from "@/lib/format";

interface Item {
  name?: string | number;
  value?: number | string | (number | string)[];
  color?: string;
  dataKey?: string | number;
}

/** Tooltip común para todos los gráficos, con importes en formato argentino */
export function MoneyTooltip({ active, payload, label }: { active?: boolean; payload?: Item[]; label?: string | number }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg">
      {label !== undefined && label !== "" && <p className="mb-1 font-semibold text-slate-700">{label}</p>}
      {payload.map((p, i) => (
        <p key={i} className="flex items-center gap-2 text-slate-600">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: p.color }} />
          <span>{p.name}:</span>
          <span className="font-semibold text-slate-900">{formatMoney(Number(p.value ?? 0))}</span>
        </p>
      ))}
    </div>
  );
}
