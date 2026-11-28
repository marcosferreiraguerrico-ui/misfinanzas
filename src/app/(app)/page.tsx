"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowDownCircle, ArrowUpCircle, Receipt, Scale, Wallet } from "lucide-react";
import { useFinance } from "@/components/providers/FinanceProvider";
import { Card, CardHeader } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { PeriodSelector } from "@/components/ui/PeriodSelector";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCard } from "@/components/dashboard/StatCard";
import { AccountBalances } from "@/components/dashboard/AccountBalances";
import { IncomeExpenseChart } from "@/components/charts/IncomeExpenseChart";
import { BalanceChart } from "@/components/charts/BalanceChart";
import { CategoryDonut } from "@/components/charts/CategoryDonut";
import { TransactionRow } from "@/components/transactions/TransactionRow";
import { useTransactionActions } from "@/components/transactions/TransactionActions";
import { rangeForPeriod, PERIOD_OPTIONS, type DateRange, type PeriodKey } from "@/lib/periods";
import { balanceEvolution, byCategory, granularityFor, incomeExpenseSeries, sortByDateDesc, summarize } from "@/lib/calc";
import { formatARS, formatDate } from "@/lib/format";
import { startOfMonth, todayAR } from "@/lib/dates";

export default function DashboardPage() {
  const { accounts, categories, transactions, total } = useFinance();
  const [period, setPeriod] = useState<PeriodKey>("month");
  const [custom, setCustom] = useState<DateRange>({ from: startOfMonth(todayAR()), to: todayAR() });
  const { onEdit, onDelete, dialogs } = useTransactionActions();

  const range = useMemo(() => rangeForPeriod(period, custom), [period, custom]);
  const gran = granularityFor(range);
  const summary = useMemo(() => summarize(transactions, range), [transactions, range]);
  const flow = useMemo(() => incomeExpenseSeries(transactions, range, gran), [transactions, range, gran]);
  // La evolución del saldo llega hasta hoy (no mostramos días futuros)
  const evolution = useMemo(() => {
    const today = todayAR();
    const r = range.to > today && range.from <= today ? { from: range.from, to: today } : range;
    return balanceEvolution(accounts, transactions, r, gran);
  }, [accounts, transactions, range, gran]);
  const slices = useMemo(() => byCategory(transactions, categories, range, "expense"), [transactions, categories, range]);
  const recent = useMemo(() => sortByDateDesc(transactions).slice(0, 8), [transactions]);
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const accMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);

  const periodLabel = PERIOD_OPTIONS.find((p) => p.key === period)?.label.toLowerCase() ?? "";
  const rangeText = range.from === range.to ? formatDate(range.from) : `${formatDate(range.from)} al ${formatDate(range.to)}`;
  const suffix = period === "custom" ? "del período" : period === "today" ? "de hoy" : period === "month" ? "del mes" : `(${periodLabel})`;

  return (
    <div>
      <PageHeader
        title="Panel principal"
        subtitle={`Resumen ${rangeText}`}
        actions={
          <>
            <Link href="/ingresos" className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-medium text-white hover:bg-brand-700">
              <ArrowDownCircle className="h-4 w-4" /> Ingreso
            </Link>
            <Link href="/gastos" className="inline-flex h-10 items-center gap-2 rounded-xl bg-expense-500 px-4 text-sm font-medium text-white hover:bg-expense-600">
              <ArrowUpCircle className="h-4 w-4" /> Gasto
            </Link>
          </>
        }
      />

      <div className="mb-6">
        <PeriodSelector period={period} custom={custom} onPeriodChange={setPeriod} onCustomChange={setCustom} />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <div className="col-span-2 sm:col-span-1">
        <StatCard highlight label="Dinero total disponible" value={formatARS(total)} icon={<Wallet className="h-5 w-5" />} hint="Suma de todas tus cuentas hoy" />
        </div>
        <StatCard
          label={`Ingresos ${suffix}`}
          value={formatARS(summary.income)}
          tone="income"
          icon={<ArrowDownCircle className="h-5 w-5" />}
          hint={`${summary.incomeCount} movimiento${summary.incomeCount === 1 ? "" : "s"}`}
        />
        <StatCard
          label={`Gastos ${suffix}`}
          value={formatARS(summary.expense)}
          tone="expense"
          icon={<ArrowUpCircle className="h-5 w-5" />}
          hint={`${summary.expenseCount} movimiento${summary.expenseCount === 1 ? "" : "s"}`}
        />
        <StatCard
          className="col-span-2 sm:col-span-1"
          label={`Balance ${suffix}`}
          value={formatARS(summary.net)}
          tone={summary.net >= 0 ? "income" : "expense"}
          icon={<Scale className="h-5 w-5" />}
          hint="Ingresos menos gastos"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Ingresos y gastos" subtitle={gran === "day" ? "Por día" : "Por mes"} />
          <div className="p-5 pt-4">
            <IncomeExpenseChart data={flow} granularity={gran} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Saldo por medio de pago" subtitle="Dinero disponible hoy" />
          <div className="p-5 pt-4">
            <AccountBalances />
          </div>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Evolución del dinero disponible" subtitle="Total de todas tus cuentas" />
          <div className="p-5 pt-4">
            <BalanceChart data={evolution} granularity={gran} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Gastos por categoría" subtitle={rangeText} />
          <div className="p-5 pt-4">
            {slices.length === 0 ? (
              <EmptyState icon={<Receipt className="h-6 w-6" />} title="Sin gastos en este período" description="Cuando registres gastos vas a ver en qué se va tu dinero." />
            ) : (
              <CategoryDonut slices={slices} total={summary.expense} />
            )}
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader
          title="Últimos movimientos"
          action={
            <Link href="/movimientos" className="text-sm font-medium text-brand-700 hover:underline">
              Ver todos
            </Link>
          }
        />
        <div className="mt-2 divide-y divide-slate-100 pb-2">
          {recent.length === 0 ? (
            <EmptyState
              icon={<Receipt className="h-6 w-6" />}
              title="Todavía no registraste movimientos"
              description="Usá los botones de Ingreso o Gasto para empezar."
            />
          ) : (
            recent.map((t) => <TransactionRow key={t.id} tx={t} categories={catMap} accounts={accMap} onEdit={onEdit} onDelete={onDelete} />)
          )}
        </div>
      </Card>
      {dialogs}
    </div>
  );
}
