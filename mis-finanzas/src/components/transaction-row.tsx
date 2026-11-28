"use client";

import { ArrowLeftRight, Pencil, Trash2 } from "lucide-react";
import { CategoryIcon } from "@/lib/icons";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import type { Account, Category, Transaction } from "@/lib/types";

export const TYPE_LABEL = { ingreso: "Ingreso", gasto: "Gasto", transferencia: "Transferencia" } as const;

export function txTitle(t: Transaction, category?: Category, accounts?: Map<string, Account>): string {
  if (t.description) return t.description;
  if (t.type === "transferencia") {
    const from = accounts?.get(t.account_id)?.name ?? "";
    const to = t.to_account_id ? accounts?.get(t.to_account_id)?.name ?? "" : "";
    return `Transferencia ${from} → ${to}`;
  }
  return category?.name ?? TYPE_LABEL[t.type];
}

export function TxAmount({ t, className = "" }: { t: Transaction; className?: string }) {
  const color = t.type === "ingreso" ? "text-emerald-600" : t.type === "gasto" ? "text-red-500" : "text-slate-600";
  const sign = t.type === "ingreso" ? "+ " : t.type === "gasto" ? "− " : "";
  return <span className={`font-semibold whitespace-nowrap tabular-nums ${color} ${className}`}>{sign}{formatMoney(t.amount)}</span>;
}

export function TxBadge({ t, category }: { t: Transaction; category?: Category }) {
  if (t.type === "transferencia") {
    return (
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <ArrowLeftRight className="h-4 w-4" />
      </span>
    );
  }
  const color = category?.color ?? "#94a3b8";
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: color + "22", color }}>
      <CategoryIcon icon={category?.icon ?? "circle-ellipsis"} className="h-4 w-4" />
    </span>
  );
}

/** Fila compacta para listas (dashboard y celular) */
export function TransactionRow({
  t,
  category,
  accounts,
  onEdit,
  onDelete,
}: {
  t: Transaction;
  category?: Category;
  accounts: Map<string, Account>;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const acc = accounts.get(t.account_id)?.name ?? "";
  const to = t.to_account_id ? accounts.get(t.to_account_id)?.name : null;
  return (
    <div className="flex items-center gap-3 py-3">
      <TxBadge t={t} category={category} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-800">{txTitle(t, category, accounts)}</p>
        <p className="truncate text-xs text-slate-500">
          {formatDate(t.date)} · {t.type === "transferencia" ? `${acc} → ${to ?? ""}` : `${category?.name ?? ""} · ${acc}`}
        </p>
      </div>
      <div className="flex flex-col items-end gap-1">
        <TxAmount t={t} className="text-sm" />
        {(onEdit || onDelete) && (
          <div className="flex gap-1">
            {onEdit && (
              <button onClick={onEdit} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Editar">
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}
            {onDelete && (
              <button onClick={onDelete} className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Eliminar">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
