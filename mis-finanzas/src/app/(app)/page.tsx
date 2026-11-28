"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, ChevronRight, CircleMinus, CirclePlus, Receipt, Scale, Wallet } from "lucide-react";
import { useFinance } from "@/components/providers/finance-provider";
import { useQuickAdd } from "@/components/layout/app-shell";
import { Card, CardTitle, EmptyState } from "@/components/ui/card";
import { StatCard } from "@/components/stat-card";
import { PeriodSelector } from "@/components/period-selector";
import { IncomeExpenseChart } from "@/components/charts/income-expense-chart";
import { BalanceChart } from "@/components/charts/balance-chart";
import { CategoryChart } from "@/components/charts/category-chart";
import { TransactionRow } from "@/components/transaction-row";
import { useTransactionActions } from "@/components/transaction-actions";
import { buildSeries, expensesByCategory, summarize } from "@/lib/finance";
import { formatDate, PERIOD_LABELS, rangeForPeriod, startOfMonth, todayAR, type DateRange, type PeriodKey } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { AccountIcon, ACCOUNT_COLORS } from "@/lib/icons";

export default function DashboardPage() {
  const { accounts, categories, transactions, balances, total } = useFinance();
  const quick = useQuickAdd();
  const actions = useTransactionActions();
  const today = todayAR();
  const [period, setPeriod] = useState<PeriodKey>("mes");
  const [custom, setCustom] = useState<DateRange>({ from: startOfMonth(today), to: today });

  const range = useMemo(() => rangeForPeriod(period, today, custom), [period, today, custom]);
  const summary = useMemo(() => summarize(transactions, range), [transactions, range]);
  const series = useMemo(() => buildSeries(accounts, transactions, range), [accounts, transactions, range]);
  const byCategory = useMemo(() => expensesByCategory(transactions, categories, range), [transactions, categories, range]);
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const accMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);
  const recent = transactions.slice(0, 6);

  const periodText =
    period === "personalizado" ? `${formatDate(range.from)} al ${formatDate(range.to)}` : PERIOD_LABELS[period].toLowerCase();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Panel</h1>
          <p className="mt-1 text-sm text-slate-500">Tu situación financiera de un vistazo.</p>
        </div>
        <div className="hidden gap-2 sm:flex">
          <button onClick={() => quick.open("gasto")} className="btn-danger">
            <CircleMinus className="h-4 w-4" /> Gasto
          </button>
          <button onClick={() => quick.open("ingreso")} className="btn-primary">
            <CirclePlus className="h-4 w-4" /> Ingreso
          </button>
        </div>
      </div>

      <PeriodSelector period={period} onPeriod={setPeriod} custom={custom} onCustom={setCustom} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatCard label="Dinero disponible" value={total} icon={Wallet} tone="brand" hint="Total actual en tus 3 medios" />
        <StatCard label="Ingresos" value={summary.income} icon={ArrowUpRight} tone="income" hint={periodText} />
        <StatCard label="Gastos" value={summary.expense} icon={ArrowDownRight} tone="expense" hint={periodText} />
        <StatCard label="Balance" value={summary.balance} icon={Scale} tone="neutral" signed hint="Ingresos − gastos" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle>Ingresos y gastos</CardTitle>
          {summary.income === 0 && summary.expense === 0 ? (
            <EmptyState title="Sin movimientos en este período" text="Cuando cargues ingresos o gastos, los vas a ver acá." />
          ) : (
            <IncomeExpenseChart data={series} />
          )}
        </Card>
        <Card>
          <CardTitle>Evolución del dinero disponible</CardTitle>
          <BalanceChart data={series} />
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardTitle
            action={
              <Link href="/informes" className="flex items-center text-xs font-medium text-brand-700 hover:underline">
                Ver informes <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            }
          >
            Gastos por categoría
          </CardTitle>
          {byCategory.length === 0 ? (
            <EmptyState title="No hay gastos en este período" />
          ) : (
            <CategoryChart data={byCategory} limit={6} />
          )}
        </Card>
        <Card className="lg:col-span-2">
          <CardTitle
            action={
              <Link href="/dinero" className="flex items-center text-xs font-medium text-brand-700 hover:underline">
                Ver detalle <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            }
          >
            Saldo por medio de pago
          </CardTitle>
          <ul className="space-y-3">
            {accounts.map((a) => {
              const b = balances[a.id] ?? 0;
              const share = total > 0 && b > 0 ? b / total : 0;
              return (
                <li key={a.id}>
                  <div className="flex items-center gap-3">
                    <span className="rounded-xl p-2" style={{ backgroundColor: ACCOUNT_COLORS[a.kind] + "1a", color: ACCOUNT_COLORS[a.kind] }}>
                      <AccountIcon kind={a.kind} className="h-4 w-4" />
                    </span>
                    <span className="flex-1 text-sm font-medium text-slate-700">{a.name}</span>
                    <span className={`text-sm font-semibold tabular-nums ${b < 0 ? "text-red-600" : "text-slate-900"}`}>{formatMoney(b)}</span>
                  </div>
                  <div className="mt-2 ml-11 h-1.5 rounded-full bg-slate-100">
                    <div className="h-1.5 rounded-full" style={{ width: `${share * 100}%`, backgroundColor: ACCOUNT_COLORS[a.kind] }} />
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 flex justify-between border-t border-slate-100 pt-3 text-sm">
            <span className="font-medium text-slate-500">Total</span>
            <span className="font-bold text-slate-900">{formatMoney(total)}</span>
          </div>
        </Card>
      </div>

      <Card>
        <CardTitle
          action={
            <Link href="/movimientos" className="flex items-center text-xs font-medium text-brand-700 hover:underline">
              Ver todos <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          }
        >
          Últimos movimientos
        </CardTitle>
        {recent.length === 0 ? (
          <EmptyState
            icon={<Receipt className="h-6 w-6" />}
            title="Todavía no cargaste movimientos"
            text="Empezá cargando tu saldo inicial en Mi dinero y después registrá tus gastos e ingresos."
            action={
              <Link href="/dinero" className="btn-primary">
                Cargar saldos iniciales
              </Link>
            }
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {recent.map((t) => (
              <TransactionRow
                key={t.id}
                t={t}
                category={t.category_id ? catMap.get(t.category_id) : undefined}
                accounts={accMap}
                onEdit={() => actions.edit(t)}
                onDelete={() => actions.remove(t)}
              />
            ))}
          </div>
        )}
      </Card>
      {actions.modals}
    </div>
  );
}
