"use client";

import { useMemo, useState } from "react";
import { Pencil, Receipt, Search, SlidersHorizontal, Trash2, X } from "lucide-react";
import { useFinance } from "@/components/providers/finance-provider";
import { Card, EmptyState, PageHeader } from "@/components/ui/card";
import { TransactionRow, TxAmount, TxBadge, txTitle, TYPE_LABEL } from "@/components/transaction-row";
import { useTransactionActions } from "@/components/transaction-actions";
import { formatDate } from "@/lib/dates";
import { formatMoney, fromCents, toCents } from "@/lib/format";
import type { TransactionType } from "@/lib/types";

const PAGE = 50;

interface Filters {
  q: string;
  from: string;
  to: string;
  category: string;
  account: string;
  type: "" | TransactionType;
}

const EMPTY: Filters = { q: "", from: "", to: "", category: "", account: "", type: "" };

function normalize(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

export default function MovementsPage() {
  const { transactions, categories, accounts } = useFinance();
  const actions = useTransactionActions();
  const [f, setF] = useState<Filters>(EMPTY);
  const [showFilters, setShowFilters] = useState(false);
  const [limit, setLimit] = useState(PAGE);

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const accMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);

  const filtered = useMemo(() => {
    const q = normalize(f.q.trim());
    return transactions.filter((t) => {
      if (f.type && t.type !== f.type) return false;
      if (f.from && t.date < f.from) return false;
      if (f.to && t.date > f.to) return false;
      if (f.category && t.category_id !== f.category) return false;
      if (f.account && t.account_id !== f.account && t.to_account_id !== f.account) return false;
      if (q) {
        const cat = t.category_id ? catMap.get(t.category_id)?.name ?? "" : "";
        if (!normalize(t.description + " " + cat).includes(q)) return false;
      }
      return true;
    });
  }, [transactions, f, catMap]);

  const totals = useMemo(() => {
    let inc = 0;
    let exp = 0;
    for (const t of filtered) {
      if (t.type === "ingreso") inc += toCents(t.amount);
      else if (t.type === "gasto") exp += toCents(t.amount);
    }
    return { income: fromCents(inc), expense: fromCents(exp) };
  }, [filtered]);

  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => {
    setF((prev) => ({ ...prev, [k]: v }));
    setLimit(PAGE);
  };
  const activeCount = [f.from, f.to, f.category, f.account, f.type].filter(Boolean).length;
  const visible = filtered.slice(0, limit);

  return (
    <div>
      <PageHeader title="Movimientos" subtitle="Todo lo que registraste, con búsqueda y filtros." />

      <Card className="mb-4 !p-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              placeholder="Buscar por descripción..."
              className="input !pl-9"
              value={f.q}
              onChange={(e) => set("q", e.target.value)}
            />
          </div>
          <button onClick={() => setShowFilters((s) => !s)} className={`btn-secondary relative ${showFilters ? "!border-brand-700 !text-brand-800" : ""}`}>
            <SlidersHorizontal className="h-4 w-4" />
            <span className="hidden sm:inline">Filtros</span>
            {activeCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 rounded-full bg-brand-700 px-1.5 text-[10px] font-bold text-white">{activeCount}</span>
            )}
          </button>
        </div>

        {showFilters && (
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-5">
            <div>
              <label className="label !text-xs">Desde</label>
              <input type="date" className="input !py-2" value={f.from} onChange={(e) => set("from", e.target.value)} />
            </div>
            <div>
              <label className="label !text-xs">Hasta</label>
              <input type="date" className="input !py-2" value={f.to} onChange={(e) => set("to", e.target.value)} />
            </div>
            <div>
              <label className="label !text-xs">Tipo</label>
              <select className="input !py-2" value={f.type} onChange={(e) => set("type", e.target.value as Filters["type"])}>
                <option value="">Todos</option>
                <option value="ingreso">Ingresos</option>
                <option value="gasto">Gastos</option>
                <option value="transferencia">Transferencias</option>
              </select>
            </div>
            <div>
              <label className="label !text-xs">Categoría</label>
              <select className="input !py-2" value={f.category} onChange={(e) => set("category", e.target.value)}>
                <option value="">Todas</option>
                <optgroup label="Gastos">
                  {categories.filter((c) => c.type === "gasto").map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </optgroup>
                <optgroup label="Ingresos">
                  {categories.filter((c) => c.type === "ingreso").map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </optgroup>
              </select>
            </div>
            <div className="col-span-2 md:col-span-1">
              <label className="label !text-xs">Medio de pago</label>
              <select className="input !py-2" value={f.account} onChange={(e) => set("account", e.target.value)}>
                <option value="">Todos</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>
            {(activeCount > 0 || f.q) && (
              <button onClick={() => { setF(EMPTY); setLimit(PAGE); }} className="col-span-2 flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800 md:col-span-5">
                <X className="h-4 w-4" /> Limpiar filtros
              </button>
            )}
          </div>
        )}
      </Card>

      <div className="mb-3 flex flex-wrap gap-x-5 gap-y-1 px-1 text-sm">
        <span className="text-slate-500">{filtered.length} movimiento{filtered.length === 1 ? "" : "s"}</span>
        <span className="text-slate-500">Ingresos: <b className="text-emerald-700">{formatMoney(totals.income)}</b></span>
        <span className="text-slate-500">Gastos: <b className="text-red-600">{formatMoney(totals.expense)}</b></span>
      </div>

      <Card className="!p-0">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Receipt className="h-6 w-6" />}
            title={transactions.length === 0 ? "Todavía no hay movimientos" : "No hay movimientos con esos filtros"}
          />
        ) : (
          <>
            {/* Tabla (computadora) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-xs font-medium tracking-wide text-slate-500 uppercase">
                    <th className="px-5 py-3">Fecha</th>
                    <th className="px-3 py-3">Descripción</th>
                    <th className="px-3 py-3">Categoría</th>
                    <th className="px-3 py-3">Tipo</th>
                    <th className="px-3 py-3">Medio</th>
                    <th className="px-3 py-3 text-right">Importe</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visible.map((t) => {
                    const cat = t.category_id ? catMap.get(t.category_id) : undefined;
                    const acc = accMap.get(t.account_id)?.name ?? "";
                    const to = t.to_account_id ? accMap.get(t.to_account_id)?.name ?? "" : "";
                    return (
                      <tr key={t.id} className="hover:bg-slate-50/60">
                        <td className="px-5 py-3 whitespace-nowrap text-slate-600 tabular-nums">{formatDate(t.date)}</td>
                        <td className="max-w-[260px] px-3 py-3">
                          <div className="flex items-center gap-3">
                            <TxBadge t={t} category={cat} />
                            <span className="truncate font-medium text-slate-800">{txTitle(t, cat, accMap)}</span>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-slate-600">{cat?.name ?? "—"}</td>
                        <td className="px-3 py-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                              t.type === "ingreso"
                                ? "bg-emerald-50 text-emerald-700"
                                : t.type === "gasto"
                                  ? "bg-red-50 text-red-600"
                                  : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {TYPE_LABEL[t.type]}
                          </span>
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap text-slate-600">{t.type === "transferencia" ? `${acc} → ${to}` : acc}</td>
                        <td className="px-3 py-3 text-right"><TxAmount t={t} /></td>
                        <td className="px-5 py-3">
                          <div className="flex justify-end gap-1">
                            <button onClick={() => actions.edit(t)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Editar">
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button onClick={() => actions.remove(t)} className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Eliminar">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Lista (celular) */}
            <div className="divide-y divide-slate-100 px-4 md:hidden">
              {visible.map((t) => (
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

            {filtered.length > limit && (
              <div className="border-t border-slate-100 p-4 text-center">
                <button onClick={() => setLimit((l) => l + PAGE)} className="btn-secondary">
                  Ver más ({filtered.length - limit} restantes)
                </button>
              </div>
            )}
          </>
        )}
      </Card>
      {actions.modals}
    </div>
  );
}
