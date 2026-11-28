import type { LucideIcon } from "lucide-react";
import { formatMoney } from "@/lib/format";

const TONES = {
  brand: { box: "bg-brand-900 text-white border-brand-900", icon: "bg-brand-800 text-brand-300", label: "text-brand-200", value: "text-white" },
  income: { box: "bg-white border-slate-200/80", icon: "bg-emerald-50 text-emerald-600", label: "text-slate-500", value: "text-emerald-700" },
  expense: { box: "bg-white border-slate-200/80", icon: "bg-red-50 text-red-500", label: "text-slate-500", value: "text-red-600" },
  neutral: { box: "bg-white border-slate-200/80", icon: "bg-slate-100 text-slate-600", label: "text-slate-500", value: "text-slate-900" },
};

export function StatCard({
  label,
  value,
  icon: Icon,
  tone,
  hint,
  signed,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  tone: keyof typeof TONES;
  hint?: string;
  /** Si es true, el color depende del signo (verde positivo, rojo negativo) */
  signed?: boolean;
}) {
  const t = TONES[tone];
  const valueClass = signed ? (value < 0 ? "text-red-600" : "text-emerald-700") : t.value;
  return (
    <div className={`rounded-2xl border p-4 shadow-sm sm:p-5 ${t.box}`}>
      <div className="flex items-center justify-between">
        <span className={`text-xs font-medium sm:text-sm ${t.label}`}>{label}</span>
        <span className={`rounded-xl p-2 ${t.icon}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className={`mt-3 text-lg font-bold tracking-tight break-all sm:text-2xl ${valueClass}`}>{formatMoney(value)}</p>
      {hint && <p className={`mt-1 text-xs ${tone === "brand" ? "text-brand-300" : "text-slate-400"}`}>{hint}</p>}
    </div>
  );
}
