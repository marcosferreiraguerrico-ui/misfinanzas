"use client";

import { PERIOD_LABELS, type DateRange, type PeriodKey } from "@/lib/dates";

const KEYS: PeriodKey[] = ["hoy", "semana", "mes", "3meses", "anio", "personalizado"];

export function PeriodSelector({
  period,
  onPeriod,
  custom,
  onCustom,
}: {
  period: PeriodKey;
  onPeriod: (p: PeriodKey) => void;
  custom: DateRange;
  onCustom: (r: DateRange) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {KEYS.map((k) => (
          <button
            key={k}
            onClick={() => onPeriod(k)}
            className={`chip shrink-0 ${
              period === k ? "border-brand-800 bg-brand-800 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
            }`}
          >
            {PERIOD_LABELS[k]}
          </button>
        ))}
      </div>
      {period === "personalizado" && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <label className="flex items-center gap-2">
            <span className="text-slate-500">Desde</span>
            <input type="date" className="input !w-auto !py-1.5" value={custom.from} onChange={(e) => onCustom({ ...custom, from: e.target.value })} />
          </label>
          <label className="flex items-center gap-2">
            <span className="text-slate-500">Hasta</span>
            <input type="date" className="input !w-auto !py-1.5" value={custom.to} onChange={(e) => onCustom({ ...custom, to: e.target.value })} />
          </label>
        </div>
      )}
    </div>
  );
}
