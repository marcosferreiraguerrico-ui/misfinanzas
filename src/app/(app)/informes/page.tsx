"use client";

import { useMemo, useState } from "react";
import { ArrowDownCircle, ArrowUpCircle, ChevronLeft, ChevronRight, PiggyBank, Receipt, TrendingDown, TrendingUp } from "lucide-react";
import { useFinance } from "@/components/providers/FinanceProvider";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCard } from "@/components/dashboard/StatCard";
import { IncomeExpenseChart } from "@/components/charts/IncomeExpenseChart";
import { BalanceChart } from "@/components/charts/BalanceChart";
import { CategoryDonut } from "@/components/charts/CategoryDonut";
import { CategoryIcon } from "@/lib/icons";
import { balanceEvolution, byCategory, incomeExpenseSeries, summarize, topExpenses } from "@/lib/calc";
import { formatARS, formatDate, formatMonthKey } from "@/lib/format";
import { addMonths, endOfMonth, startOfMonth, startOfYear, todayAR } from "@/lib/dates";
import type { DateRange } from "@/lib/periods";

type Mode = "month" | "year";

function pctChange(cur: number, prev: number): number | null {
  if (prev === 0) return null;
  return ((cur - prev) / Math.abs(prev)) * 100;
}

function Change({ cur, prev, goodWhenUp }: { cur: number; prev: number; goodWhenUp: boolean }) {
  const p = pctChange(cur, prev);
  if (p === null) return <span className="text-slate-400">Sin datos del período anterior</span>;
  const up = p >= 0;
  const good = up === goodWhenUp;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span className={`inline-flex items-center gap-1 ${good ? "text-brand-600" : "text-expense-600"}`}>
      <Icon className="h-3.5 w-3.5" />
      {up ? "+" : ""}
      {p.toFixed(1).replace(".", ",")}% vs. período anterior
    </span>
  );
}

export default function ReportsPage() {
  const { transactions, categories, accounts } = useFinance();
  const today = todayAR();
  const [mode, setMode] = useState<Mode>("month");
  const [anchor, setAnchor] = useState(startOfMonth(today)); // primer día del mes o del año elegido

  const range: DateRange = useMemo(() => {
    if (mode === "month") return { from: startOfMonth(anchor), to: endOfMonth(anchor) };
    const y = anchor.slice(0, 4);
    return { from: `${y}-01-01`, to: `${y}-12-31` };
  }, [mode, anchor]);

  const prevRange: DateRange = useMemo(() => {
    if (mode === "month") {
      const p = addMonths(startOfMonth(anchor), -1);
      return { from: p, to: endOfMonth(p) };
    }
    const y = Number(anchor.slice(0, 4)) - 1;
    return { from: `${y}-01-01`, to: `${y}-12-31` };
  }, [mode, anchor]);

  const label = mode === "month" ? formatMonthKey(anchor.slice(0, 7), true) : `Año ${anchor.slice(0, 4)}`;
  const isCurrent = mode === "month" ? anchor.slice(0, 7) === today.slice(0, 7) : anchor.slice(0, 4) === today.slice(0, 4);

  function move(delta: number) {
    setAnchor((a) => (mode === "month" ? addMonths(startOfMonth(a), delta) : `${Number(a.slice(0, 4)) + delta}-01-01`));
  }

  function changeMode(m: Mode) {
    setMode(m);
    setAnchor((a) => (m === "year" ? startOfYear(a) : a.slice(0, 4) === today.slice(0, 4) ? startOfMonth(today) : a));
  }

  const summary = useMemo(() => summarize(transactions, range), [transactions, range]);
  const prev = useMemo(() => summarize(transactions, prevRange), [transactions, prevRange]);
  const slices = useMemo(() => byCategory(transactions, categories, range, "expense"), [transactions, categories, range]);
  const incomeSlices = useMemo(() => byCategory(transactions, categories, range, "income"), [transactions, categories, range]);
  const top = useMemo(() => topExpenses(transactions, range, 10), [transactions, range]);
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const accMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);

  // Últimos 12 meses hasta el período elegido
  const trendRange: DateRange = useMemo(() => {
    const end = mode === "month" ? endOfMonth(anchor) : `${anchor.slice(0, 4)}-12-31`;
    return { from: startOfMonth(addMonths(startOfMonth(end), -11)), to: end };
  }, [mode, anchor]);
  const monthly = useMemo(() => incomeExpenseSeries(transactions, trendRange, "month"), [transactions, trendRange]);
  const evolution = useMemo(() => {
    const r = trendRange.to > today ? { from: trendRange.from, to: today } : trendRange;
    return balanceEvolution(accounts, transactions, r, "month");
  }, [accounts, transactions, trendRange, today]);

  const savingsRate = summary.income > 0 ? (summary.net / summary.income) * 100 : null;
  const maxCat = slices[0]?.value ?? 0;

  return (
    <div>
      <PageHeader title="Informes" subtitle="Analizá tus finanzas y compará con meses anteriores" />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex w-fit gap-1 rounded-xl border border-slate-200 bg-white p-1">
          {(["month", "year"] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => changeMode(m)}
              className={`rounded-lg px-4 py-1.5 text-sm font-medium ${mode === m ? "bg-brand-700 text-white" : "text-slate-600 hover:bg-slate-100"}`}
            >
              {m === "month" ? "Mensual" : "Anual"}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => move(-1)} className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50" aria-label="Período anterior">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <span className="min-w-[160px] text-center font-semibold text-slate-900">{label}</span>
          <button
            onClick={() => move(1)}
            disabled={isCurrent}
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            aria-label="Período siguiente"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <StatCard label="Dinero que ingresó" value={formatARS(summary.income)} tone="income" icon={<ArrowDownCircle className="h-5 w-5" />} />
          <p className="mt-1.5 px-1 text-xs">
            <Change cur={summary.income} prev={prev.income} goodWhenUp />
          </p>
        </div>
        <div>
          <StatCard label="Dinero que gastaste" value={formatARS(summary.expense)} tone="expense" icon={<ArrowUpCircle className="h-5 w-5" />} />
          <p className="mt-1.5 px-1 text-xs">
            <Change cur={summary.expense} prev={prev.expense} goodWhenUp={false} />
          </p>
        </div>
        <div>
          <StatCard
            label={summary.net >= 0 ? "Dinero que ahorraste" : "Gastaste de más"}
            value={formatARS(summary.net)}
            tone={summary.net >= 0 ? "income" : "expense"}
            icon={<PiggyBank className="h-5 w-5" />}
          />
          <p className="mt-1.5 px-1 text-xs text-slate-500">
            {savingsRate === null ? "Sin ingresos en el período" : `Ahorraste el ${savingsRate.toFixed(1).replace(".", ",")}% de lo que ingresó`}
          </p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="¿En qué categorías gastás más?" subtitle={label} />
          <div className="p-5 pt-4">
            {slices.length === 0 ? (
              <EmptyState icon={<Receipt className="h-6 w-6" />} title="Sin gastos en este período" />
            ) : (
              <CategoryDonut slices={slices} total={summary.expense} />
            )}
          </div>
        </Card>
        <Card>
          <CardHeader title="Mayores gastos" subtitle={`Los 10 gastos más grandes de ${label.toLowerCase()}`} />
          <div className="mt-2 divide-y divide-slate-100 pb-2">
            {top.length === 0 ? (
              <EmptyState icon={<Receipt className="h-6 w-6" />} title="Sin gastos en este período" />
            ) : (
              top.map((t, i) => {
                const cat = t.category_id ? catMap.get(t.category_id) : undefined;
                return (
                  <div key={t.id} className="flex items-center gap-3 px-5 py-2.5">
                    <span className="w-5 text-xs font-semibold text-slate-400">{i + 1}</span>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: (cat?.color ?? "#94a3b8") + "1a", color: cat?.color ?? "#64748b" }}>
                      <CategoryIcon icon={cat?.icon ?? "tag"} className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">{t.description || cat?.name || "Gasto"}</p>
                      <p className="text-xs text-slate-500">
                        {formatDate(t.date)} · {cat?.name ?? "Sin categoría"} · {accMap.get(t.account_id)?.name}
                      </p>
                    </div>
                    <span className="text-sm font-semibold tabular-nums text-expense-600">- {formatARS(t.amount)}</span>
                  </div>
                );
              })
            )}
          </div>
        </Card>
      </div>

      {slices.length > 0 && (
        <Card className="mt-6">
          <CardHeader title="Detalle de gastos por categoría" subtitle={label} />
          <ul className="space-y-3 p-5">
            {slices.map((s) => (
              <li key={s.id}>
                <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                  <span className="flex items-center gap-2 text-slate-700">
                    <span style={{ color: s.color }}>
                      <CategoryIcon icon={s.icon} className="h-4 w-4" />
                    </span>
                    {s.name}
                    <span className="text-xs text-slate-400">
                      ({s.count} gasto{s.count === 1 ? "" : "s"})
                    </span>
                  </span>
                  <span className="font-medium tabular-nums text-slate-900">
                    {formatARS(s.value)} <span className="text-xs text-slate-400">· {s.percent.toFixed(1).replace(".", ",")}%</span>
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full" style={{ width: `${maxCat > 0 ? (s.value / maxCat) * 100 : 0}%`, backgroundColor: s.color }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Ingresos vs. gastos por mes" subtitle="Últimos 12 meses" />
          <div className="p-5 pt-4">
            <IncomeExpenseChart data={monthly} granularity="month" />
          </div>
        </Card>
        <Card>
          <CardHeader title="Evolución del saldo total" subtitle="Dinero disponible al cierre de cada mes" />
          <div className="p-5 pt-4">
            <BalanceChart data={evolution} granularity="month" />
          </div>
        </Card>
      </div>

      <Card className="mt-6 overflow-hidden">
        <CardHeader title="Resumen mensual" subtitle="Últimos 12 meses" />
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Mes</th>
                <th className="px-3 py-3 text-right">Ingresos</th>
                <th className="px-3 py-3 text-right">Gastos</th>
                <th className="px-3 py-3 text-right">Ahorro</th>
                <th className="px-5 py-3 text-right">Saldo al cierre</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[...monthly].reverse().map((m) => {
                const ev = evolution.find((e) => e.key === m.key);
                return (
                  <tr key={m.key}>
                    <td className="whitespace-nowrap px-5 py-2.5 font-medium text-slate-700">{formatMonthKey(m.key, true)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-brand-600">{formatARS(m.income)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-expense-600">{formatARS(m.expense)}</td>
                    <td className={`whitespace-nowrap px-3 py-2.5 text-right font-medium tabular-nums ${m.net >= 0 ? "text-brand-700" : "text-expense-700"}`}>
                      {formatARS(m.net)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-2.5 text-right tabular-nums text-slate-900">{ev ? formatARS(ev.balance) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {incomeSlices.length > 0 && (
        <Card className="mt-6">
          <CardHeader title="Origen de tus ingresos" subtitle={label} />
          <div className="p-5 pt-4">
            <CategoryDonut slices={incomeSlices} total={summary.income} />
          </div>
        </Card>
      )}
    </div>
  );
}
