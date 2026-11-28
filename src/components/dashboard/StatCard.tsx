import type { ReactNode } from "react";

export function StatCard({
  label,
  value,
  icon,
  tone = "neutral",
  hint,
  highlight = false,
  className = "",
}: {
  label: string;
  value: string;
  icon: ReactNode;
  tone?: "income" | "expense" | "neutral";
  hint?: string;
  highlight?: boolean;
  className?: string;
}) {
  if (highlight) {
    return (
      <div className={`relative overflow-hidden rounded-2xl bg-brand-800 p-4 text-white shadow-card sm:p-5 ${className}`}>
        <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/10" />
        <div className="relative flex items-center justify-between">
          <p className="text-sm text-brand-100/90">{label}</p>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">{icon}</span>
        </div>
        <p className="relative mt-3 text-2xl font-bold tabular-nums tracking-tight sm:text-[26px]">{value}</p>
        {hint && <p className="relative mt-1 text-xs text-brand-100/80">{hint}</p>}
      </div>
    );
  }
  const color = tone === "income" ? "text-brand-600" : tone === "expense" ? "text-expense-600" : "text-slate-900";
  const bg = tone === "income" ? "bg-brand-50 text-brand-600" : tone === "expense" ? "bg-expense-50 text-expense-600" : "bg-slate-100 text-slate-600";
  return (
    <div className={`min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card sm:p-5 ${className}`}>
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-500 sm:text-sm">{label}</p>
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-9 sm:w-9 ${bg}`}>{icon}</span>
      </div>
      <p className={`mt-2 break-words text-lg font-bold tabular-nums tracking-tight sm:mt-3 sm:text-2xl xl:text-[26px] ${color}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}
