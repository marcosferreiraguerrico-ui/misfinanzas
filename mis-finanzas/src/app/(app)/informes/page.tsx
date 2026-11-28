"use client";

import { useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight, PiggyBank } from "lucide-react";
import { useFinance } from "@/components/providers/finance-provider";
import { Card, CardTitle, EmptyState, PageHeader } from "@/components/ui/card";
import { StatCard } from "@/components/stat-card";
import { IncomeExpenseChart } from "@/components/charts/income-expense-chart";
import { BalanceChart } from "@/components/charts/balance-chart";
import { CategoryChart } from "@/components/charts/category-chart";
import { TxBadge, txTitle } from "@/components/transaction-row";
import { buildSeries, expensesByCategory, lastMonthsRange, summarize } from "@/lib/finance";
import { addMonths, endOfMonth, formatDate, formatMonthLong, todayAR, type DateRange } from "@/lib/dates";
import { formatMoney, formatPercent } from "@/lib/format";

type Mode = "mes" | "anio";

export default function ReportsPage() {
  const { accounts, categories, transactions } = useFinance();
  const today = todayAR();
  const [mode, setMode] = useState<Mode>("mes");
  const [month, setMonth] = useState(today.slice(0, 7)); // "YYYY-MM"
  const [year, setYear] = useState(Number(today.slice(0, 4)));

  const range: DateRange = useMemo(() => {
    if (mode === "anio") return { from: `${year}-01-01`, to: `${year}-12-31` };
    return { from: `${month}-01`, to: endOfMonth(`${month}-01`) };
  }, [mode, month, year]);

  const label = mode === "anio" ? `Año ${year}` : formatMonthLong(month);
  const summary = useMemo(() => summarize(transactions, range), [transactions, range]);
  const byCategory = useMemo(() => expensesByCategory(transactions, categories, range), [transactions, categories, range]);
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const accMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);

  const topExpenses = useMemo(
    () =>
      transactions
        .filter((t) => t.type === "gasto" && t.date >= range.from && t.date <= range.to)
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 5),
    [transactions, range]
  );

  // Comparación mensual: últimos 12 meses hasta el mes elegido (o el año completo)
  const trendRange = useMemo(
    () => (mode === "anio" ? { from: `${year}-01-01`, to: `${year}-12-31` } : lastMonthsRange(month, 12)),
    [mode, month, year]
  );
  const monthly = useMemo(() => buildSeries(accounts, transactions, trendRange, true), [accounts, transactions, trendRange]);

  function shift(delta: number) {
    if (mode === "anio") setYear((y) => y + delta);
    else setMonth((m) => addMonths(`${m}-01`, delta).slice(0, 7));
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Informes" subtitle="Analizá tus ingresos, gastos y ahorro." />

      <div className="flex flex-wrap items-center gap-3">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-200/60 p-1 text-sm font-medium">
          {(["mes", "anio"] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`rounded-lg px-4 py-1.5 transition ${mode === m ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}
            >
              {m === "mes" ? "Mensual" : "Anual"}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
          <button onClick={() => shift(-1)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Anterior">
            <ChevronLeft className="h-4 w-4" />
          </button>
          {mode === "mes" ? (
            <input
              type="month"
              value={month}
              onChange={(e) => e.target.value && setMonth(e.target.value)}
              className="rounded-lg px-2 py-1 text-sm font-semibold text-slate-800 outline-none"
              aria-label="Mes"
            />
          ) : (
            <span className="min-w-24 px-2 text-center text-sm font-semibold text-slate-800">{year}</span>
          )}
          <button onClick={() => shift(1)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Siguiente">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <span className="text-sm text-slate-500">{label}</span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:gap-4">
        <StatCard label="Ingresó" value={summary.income} icon={ArrowUpRight} tone="income" />
        <StatCard label="Gastaste" value={summary.expense} icon={ArrowDownRight} tone="expense" />
        <StatCard
          label="Ahorraste"
          value={summary.balance}
          icon={PiggyBank}
          tone="neutral"
          signed
          hint={summary.savingsRate === null ? "Sin ingresos en el período" : `${formatPercent(summary.savingsRate)} de tus ingresos`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardTitle>¿En qué gastás más?</CardTitle>
          {byCategory.length === 0 ? <EmptyState title="No hay gastos en este período" /> : <CategoryChart data={byCategory} />}
        </Card>
        <Card className="lg:col-span-2">
          <CardTitle>Mayores gastos</CardTitle>
          {topExpenses.length === 0 ? (
            <EmptyState title="No hay gastos en este período" />
          ) : (
            <ol className="divide-y divide-slate-100">
              {topExpenses.map((t, i) => {
                const cat = t.category_id ? catMap.get(t.category_id) : undefined;
                return (
                  <li key={t.id} className="flex items-center gap-3 py-3">
                    <span className="w-4 text-xs font-bold text-slate-400">{i + 1}</span>
                    <TxBadge t={t} category={cat} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-800">{txTitle(t, cat, accMap)}</p>
                      <p className="text-xs text-slate-500">{formatDate(t.date)} · {cat?.name}</p>
                    </div>
                    <span className="text-sm font-semibold whitespace-nowrap text-red-500 tabular-nums">{formatMoney(t.amount)}</span>
                  </li>
                );
              })}
            </ol>
          )}
        </Card>
      </div>

      <Card>
        <CardTitle>Ingresos vs. gastos por mes</CardTitle>
        <IncomeExpenseChart data={monthly} height={300} />
      </Card>

      <Card>
        <CardTitle>Evolución del saldo total</CardTitle>
        <p className="-mt-2 mb-3 text-xs text-slate-500">Dinero disponible al cierre de cada mes.</p>
        <BalanceChart data={monthly} />
      </Card>

      <Card className="!p-0">
        <div className="p-5 pb-0">
          <CardTitle>Resumen mensual</CardTitle>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-y border-slate-100 text-left text-xs font-medium tracking-wide text-slate-500 uppercase">
                <th className="px-5 py-2.5">Mes</th>
                <th className="px-3 py-2.5 text-right">Ingresos</th>
                <th className="px-3 py-2.5 text-right">Gastos</th>
                <th className="px-3 py-2.5 text-right">Ahorro</th>
                <th className="px-5 py-2.5 text-right">Saldo al cierre</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {[...monthly].reverse().map((m) => (
                <tr key={m.key}>
                  <td className="px-5 py-2.5 font-medium whitespace-nowrap text-slate-700">{formatMonthLong(m.key)}</td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap text-emerald-700">{formatMoney(m.ingresos)}</td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap text-red-600">{formatMoney(m.gastos)}</td>
                  <td className={`px-3 py-2.5 text-right font-semibold whitespace-nowrap ${m.balance < 0 ? "text-red-600" : "text-slate-800"}`}>
                    {formatMoney(m.balance)}
                  </td>
                  <td className="px-5 py-2.5 text-right whitespace-nowrap text-slate-700">{formatMoney(m.saldo)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
