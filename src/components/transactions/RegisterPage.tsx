"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Receipt } from "lucide-react";
import { useFinance } from "@/components/providers/FinanceProvider";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { TransactionForm } from "./TransactionForm";
import { TransactionRow } from "./TransactionRow";
import { useTransactionActions } from "./TransactionActions";
import { sortByDateDesc, summarize } from "@/lib/calc";
import { formatARS } from "@/lib/format";
import { endOfMonth, startOfMonth, todayAR } from "@/lib/dates";
import type { TransactionType } from "@/lib/types";

const TEXT: Record<TransactionType, { title: string; subtitle: string; recent: string }> = {
  income: { title: "Registrar ingreso", subtitle: "Cargá el dinero que recibiste", recent: "Últimos ingresos" },
  expense: { title: "Registrar gasto", subtitle: "Cargá tus gastos en segundos", recent: "Últimos gastos" },
  transfer: {
    title: "Transferencias entre cuentas",
    subtitle: "Mové dinero entre tus cuentas. No cuenta como ingreso ni como gasto.",
    recent: "Últimas transferencias",
  },
};

export function RegisterPage({ type }: { type: TransactionType }) {
  const { transactions, categories, accounts } = useFinance();
  const { onEdit, onDelete, dialogs } = useTransactionActions();
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const accMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);
  const recent = useMemo(() => sortByDateDesc(transactions.filter((t) => t.type === type)).slice(0, 10), [transactions, type]);
  const today = todayAR();
  const month = useMemo(() => summarize(transactions, { from: startOfMonth(today), to: endOfMonth(today) }), [transactions, today]);
  const todaySum = useMemo(() => summarize(transactions, { from: today, to: today }), [transactions, today]);
  const t = TEXT[type];

  return (
    <div>
      <PageHeader title={t.title} subtitle={t.subtitle} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="p-5 sm:p-6 lg:col-span-3">
          <TransactionForm type={type} />
        </Card>
        <div className="space-y-6 lg:col-span-2">
          {type !== "transfer" && (
            <div className="grid grid-cols-2 gap-4">
              <Card className="p-4">
                <p className="text-xs text-slate-500">{type === "income" ? "Ingresado hoy" : "Gastado hoy"}</p>
                <p className={`mt-1 text-lg font-bold tabular-nums ${type === "income" ? "text-brand-600" : "text-expense-600"}`}>
                  {formatARS(type === "income" ? todaySum.income : todaySum.expense)}
                </p>
              </Card>
              <Card className="p-4">
                <p className="text-xs text-slate-500">{type === "income" ? "Ingresado este mes" : "Gastado este mes"}</p>
                <p className={`mt-1 text-lg font-bold tabular-nums ${type === "income" ? "text-brand-600" : "text-expense-600"}`}>
                  {formatARS(type === "income" ? month.income : month.expense)}
                </p>
              </Card>
            </div>
          )}
          <Card>
            <CardHeader
              title={t.recent}
              action={
                <Link href="/movimientos" className="text-sm font-medium text-brand-700 hover:underline">
                  Ver todos
                </Link>
              }
            />
            <div className="mt-2 divide-y divide-slate-100 pb-2">
              {recent.length === 0 ? (
                <EmptyState icon={<Receipt className="h-6 w-6" />} title="Nada por acá todavía" />
              ) : (
                recent.map((tx) => <TransactionRow key={tx.id} tx={tx} categories={catMap} accounts={accMap} onEdit={onEdit} onDelete={onDelete} compact />)
              )}
            </div>
          </Card>
        </div>
      </div>
      {dialogs}
    </div>
  );
}
