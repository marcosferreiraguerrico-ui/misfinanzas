"use client";

import { PERIOD_OPTIONS, type DateRange, type PeriodKey } from "@/lib/periods";
import { Input } from "./Field";

export function PeriodSelector({
  period,
  custom,
  onPeriodChange,
  onCustomChange,
}: {
  period: PeriodKey;
  custom: DateRange;
  onPeriodChange: (p: PeriodKey) => void;
  onCustomChange: (r: DateRange) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="inline-flex gap-1 rounded-xl border border-slate-200 bg-white p-1">
          {PERIOD_OPTIONS.map((o) => (
            <button
              key={o.key}
              onClick={() => onPeriodChange(o.key)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                period === o.key ? "bg-brand-700 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
      {period === "custom" && (
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
          <span>Desde</span>
          <Input type="date" value={custom.from} onChange={(e) => onCustomChange({ ...custom, from: e.target.value })} className="w-auto" />
          <span>hasta</span>
          <Input type="date" value={custom.to} onChange={(e) => onCustomChange({ ...custom, to: e.target.value })} className="w-auto" />
        </div>
      )}
    </div>
  );
}
