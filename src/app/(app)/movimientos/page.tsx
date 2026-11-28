"use client";

import { useMemo, useState } from "react";
import { ArrowLeftRight, Pencil, Search, SearchX, Trash2, X } from "lucide-react";
import { useFinance } from "@/components/providers/FinanceProvider";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { TransactionRow } from "@/components/transactions/TransactionRow";
import { useTransactionActions } from "@/components/transactions/TransactionActions";
import { CategoryIcon } from "@/lib/icons";
import { sortByDateDesc, toCents, fromCents } from "@/lib/calc";
import { formatARS, formatDate } from "@/lib/format";
import { TYPE_LABELS, type TransactionType } from "@/lib/types";

const PAGE_SIZE = 50;

function normalize(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

export default function MovementsPage() {
  const { transactions, categories, accounts } = useFinance();
  const { onEdit, onDelete, dialogs } = useTransactionActions();
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [type, setType] = useState<"" | TransactionType>("");
  const [categoryId, setCategoryId] = useState("");
  const [accountId, setAccountId] = useState("");
  const [visible, setVisible] = useState(PAGE_SIZE);

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const accMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);

  const filtered = useMemo(() => {
    const q = normalize(search.trim());
    return sortByDateDesc(transactions).filter((t) => {
      if (type && t.type !== type) return false;
      if (from && t.date < from) return false;
      if (to && t.date > to) return false;
      if (categoryId && (categoryId === "__none__" ? t.category_id !== null || t.type === "transfer" : t.category_id !== categoryId)) return false;
      if (accountId && t.account_id !== accountId && t.to_account_id !== accountId) return false;
      if (q) {
        const cat = t.category_id ? catMap.get(t.category_id)?.name ?? "" : "";
        if (!normalize(`${t.description} ${cat}`).includes(q)) return false;
      }
      return true;
    });
  }, [transactions, search, from, to, type, categoryId, accountId, catMap]);

  const totals = useMemo(() => {
    let inc = 0;
    let exp = 0;
    for (const t of filtered) {
      if (t.type === "income") inc += toCents(t.amount);
      if (t.type === "expense") exp += toCents(t.amount);
    }
    return { income: fromCents(inc), expense: fromCents(exp) };
  }, [filtered]);

  const hasFilters = !!(search || from || to || type || categoryId || accountId);
  const clear = () => {
    setSearch("");
    setFrom("");
    setTo("");
    setType("");
    setCategoryId("");
    setAccountId("");
    setVisible(PAGE_SIZE);
  };

  const shown = filtered.slice(0, visible);
  const incomeCats = categories.filter((c) => c.type === "income");
  const expenseCats = categories.filter((c) => c.type === "expense");

  return (
    <div>
      <PageHeader title="Movimientos" subtitle={`${transactions.length} movimiento${transactions.length === 1 ? "" : "s"} registrados`} />

      <Card className="mb-6 p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-6">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por descripción..." className="pl-9" aria-label="Buscar" />
          </div>
          <Select value={type} onChange={(e) => setType(e.target.value as "" | TransactionType)} aria-label="Tipo">
            <option value="">Todos los tipos</option>
            <option value="income">Ingresos</option>
            <option value="expense">Gastos</option>
            <option value="transfer">Transferencias</option>
          </Select>
          <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} aria-label="Categoría">
            <option value="">Todas las categorías</option>
            <optgroup label="Gastos">
              {expenseCats.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Ingresos">
              {incomeCats.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </optgroup>
            <option value="__none__">Sin categoría</option>
          </Select>
          <Select value={accountId} onChange={(e) => setAccountId(e.target.value)} aria-label="Medio de pago">
            <option value="">Todos los medios</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>
          <div className="flex items-center gap-2 md:col-span-2 xl:col-span-1">
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="Desde" title="Desde" />
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="Hasta" title="Hasta" />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-slate-500">
            <span>
              {filtered.length} resultado{filtered.length === 1 ? "" : "s"}
            </span>
            <span>
              Ingresos: <strong className="tabular-nums text-brand-600">{formatARS(totals.income)}</strong>
            </span>
            <span>
              Gastos: <strong className="tabular-nums text-expense-600">{formatARS(totals.expense)}</strong>
            </span>
          </div>
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clear} icon={<X className="h-4 w-4" />}>
              Limpiar filtros
            </Button>
          )}
        </div>
      </Card>

      <Card className="overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<SearchX className="h-6 w-6" />}
            title={hasFilters ? "No hay movimientos con esos filtros" : "Todavía no hay movimientos"}
            description={hasFilters ? "Probá cambiar o limpiar los filtros." : "Registrá tu primer ingreso o gasto."}
          />
        ) : (
          <>
            {/* Tabla (computadora) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Fecha</th>
                    <th className="px-3 py-3">Descripción</th>
                    <th className="px-3 py-3">Categoría</th>
                    <th className="px-3 py-3">Tipo</th>
                    <th className="px-3 py-3">Medio de pago</th>
                    <th className="px-3 py-3 text-right">Importe</th>
                    <th className="px-5 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {shown.map((t) => {
                    const cat = t.category_id ? catMap.get(t.category_id) : undefined;
                    const acc = accMap.get(t.account_id);
                    const toAcc = t.to_account_id ? accMap.get(t.to_account_id) : undefined;
                    return (
                      <tr key={t.id} className="hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-5 py-3 tabular-nums text-slate-600">{formatDate(t.date)}</td>
                        <td className="max-w-[260px] truncate px-3 py-3 font-medium text-slate-900" title={t.description}>
                          {t.description || <span className="text-slate-400">—</span>}
                        </td>
                        <td className="px-3 py-3">
                          {t.type === "transfer" ? (
                            <span className="inline-flex items-center gap-1.5 text-slate-500">
                              <ArrowLeftRight className="h-4 w-4" /> —
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-slate-700">
                              <span style={{ color: cat?.color ?? "#94a3b8" }}>
                                <CategoryIcon icon={cat?.icon ?? "tag"} className="h-4 w-4" />
                              </span>
                              {cat?.name ?? "Sin categoría"}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                              t.type === "income" ? "bg-brand-50 text-brand-700" : t.type === "expense" ? "bg-expense-50 text-expense-700" : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {TYPE_LABELS[t.type]}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                          {t.type === "transfer" ? `${acc?.name ?? "?"} → ${toAcc?.name ?? "?"}` : acc?.name ?? "?"}
                        </td>
                        <td
                          className={`whitespace-nowrap px-3 py-3 text-right font-semibold tabular-nums ${
                            t.type === "income" ? "text-brand-600" : t.type === "expense" ? "text-expense-600" : "text-slate-600"
                          }`}
                        >
                          {t.type === "income" ? "+ " : t.type === "expense" ? "- " : ""}
                          {formatARS(t.amount)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-right">
                          <button onClick={() => onEdit(t)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Editar">
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button onClick={() => onDelete(t)} className="rounded-lg p-2 text-slate-400 hover:bg-expense-50 hover:text-expense-600" aria-label="Eliminar">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {/* Lista (celular) */}
            <div className="divide-y divide-slate-100 md:hidden">
              {shown.map((t) => (
                <TransactionRow key={t.id} tx={t} categories={catMap} accounts={accMap} onEdit={onEdit} onDelete={onDelete} compact />
              ))}
            </div>
            {visible < filtered.length && (
              <div className="border-t border-slate-100 p-4 text-center">
                <Button variant="secondary" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
                  Ver más ({filtered.length - visible} restantes)
                </Button>
              </div>
            )}
          </>
        )}
      </Card>
      {dialogs}
    </div>
  );
}
