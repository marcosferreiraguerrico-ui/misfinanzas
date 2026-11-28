"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useFinance } from "@/components/providers/finance-provider";
import { Card, CardTitle, EmptyState, PageHeader } from "@/components/ui/card";
import { TransactionForm } from "@/components/forms/transaction-form";
import { TransactionRow } from "@/components/transaction-row";
import { useTransactionActions } from "@/components/transaction-actions";
import { summarize } from "@/lib/finance";
import { endOfMonth, startOfMonth, todayAR } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import type { TransactionType } from "@/lib/types";

const TEXT: Record<TransactionType, { title: string; subtitle: string; recent: string; empty: string }> = {
  gasto: {
    title: "Registrar gasto",
    subtitle: "Cargá lo que gastaste. Se descuenta solo del medio de pago elegido.",
    recent: "Últimos gastos",
    empty: "Todavía no registraste gastos.",
  },
  ingreso: {
    title: "Registrar ingreso",
    subtitle: "Cargá el dinero que recibiste. Se suma solo al medio elegido.",
    recent: "Últimos ingresos",
    empty: "Todavía no registraste ingresos.",
  },
  transferencia: {
    title: "Transferir entre cuentas",
    subtitle: "Mové dinero entre tus medios. No cuenta como ingreso ni como gasto.",
    recent: "Últimas transferencias",
    empty: "Todavía no hiciste transferencias.",
  },
};

export function RegisterPage({ type }: { type: TransactionType }) {
  const { transactions, categories, accounts } = useFinance();
  const actions = useTransactionActions();
  const today = todayAR();
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const accMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);
  const ofType = useMemo(() => transactions.filter((t) => t.type === type), [transactions, type]);
  const month = useMemo(() => summarize(transactions, { from: startOfMonth(today), to: endOfMonth(today) }), [transactions, today]);
  const t = TEXT[type];

  return (
    <div>
      <PageHeader title={t.title} subtitle={t.subtitle} />
      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <TransactionForm type={type} />
        </Card>
        <div className="space-y-5 lg:col-span-2">
          {type !== "transferencia" && (
            <Card>
              <p className="text-sm text-slate-500">{type === "gasto" ? "Gastado este mes" : "Ingresado este mes"}</p>
              <p className={`mt-1 text-2xl font-bold ${type === "gasto" ? "text-red-600" : "text-emerald-700"}`}>
                {formatMoney(type === "gasto" ? month.expense : month.income)}
              </p>
            </Card>
          )}
          <Card>
            <CardTitle
              action={
                <Link href="/movimientos" className="flex items-center text-xs font-medium text-brand-700 hover:underline">
                  Ver todos <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              }
            >
              {t.recent}
            </CardTitle>
            {ofType.length === 0 ? (
              <EmptyState title={t.empty} />
            ) : (
              <div className="divide-y divide-slate-100">
                {ofType.slice(0, 8).map((tx) => (
                  <TransactionRow
                    key={tx.id}
                    t={tx}
                    category={tx.category_id ? catMap.get(tx.category_id) : undefined}
                    accounts={accMap}
                    onEdit={() => actions.edit(tx)}
                    onDelete={() => actions.remove(tx)}
                  />
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
      {actions.modals}
    </div>
  );
}
