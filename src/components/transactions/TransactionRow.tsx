"use client";

import { ArrowLeftRight, Pencil, Trash2 } from "lucide-react";
import { CategoryIcon } from "@/lib/icons";
import { formatARS, formatDate } from "@/lib/format";
import { TYPE_LABELS, type Account, type Category, type Transaction } from "@/lib/types";

export function TransactionRow({
  tx,
  categories,
  accounts,
  onEdit,
  onDelete,
  compact = false,
}: {
  tx: Transaction;
  categories: Map<string, Category>;
  accounts: Map<string, Account>;
  onEdit?: (t: Transaction) => void;
  onDelete?: (t: Transaction) => void;
  compact?: boolean;
}) {
  const cat = tx.category_id ? categories.get(tx.category_id) : undefined;
  const acc = accounts.get(tx.account_id);
  const toAcc = tx.to_account_id ? accounts.get(tx.to_account_id) : undefined;
  const isIncome = tx.type === "income";
  const isExpense = tx.type === "expense";
  const title =
    tx.description ||
    (tx.type === "transfer" ? `Transferencia a ${toAcc?.name ?? "otra cuenta"}` : cat?.name ?? TYPE_LABELS[tx.type]);

  return (
    <div className="group flex items-center gap-3 px-5 py-3 transition hover:bg-slate-50/70">
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
        style={
          tx.type === "transfer"
            ? { backgroundColor: "#e2e8f0", color: "#475569" }
            : { backgroundColor: (cat?.color ?? "#94a3b8") + "1a", color: cat?.color ?? "#64748b" }
        }
      >
        {tx.type === "transfer" ? <ArrowLeftRight className="h-5 w-5" /> : <CategoryIcon icon={cat?.icon ?? "tag"} className="h-5 w-5" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-900">{title}</p>
        <p className="truncate text-xs text-slate-500">
          {formatDate(tx.date)}
          {" · "}
          {tx.type === "transfer" ? `${acc?.name ?? "?"} → ${toAcc?.name ?? "?"}` : `${cat?.name ?? "Sin categoría"} · ${acc?.name ?? "?"}`}
        </p>
      </div>
      <div className="text-right">
        <p
          className={`whitespace-nowrap text-sm font-semibold tabular-nums ${
            isIncome ? "text-brand-600" : isExpense ? "text-expense-600" : "text-slate-600"
          }`}
        >
          {isIncome ? "+ " : isExpense ? "- " : ""}
          {formatARS(tx.amount)}
        </p>
        {!compact && <p className="text-[11px] text-slate-400">{TYPE_LABELS[tx.type]}</p>}
      </div>
      {(onEdit || onDelete) && (
        <div className="flex shrink-0 gap-0.5">
          {onEdit && (
            <button onClick={() => onEdit(tx)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Editar movimiento">
              <Pencil className="h-4 w-4" />
            </button>
          )}
          {onDelete && (
            <button onClick={() => onDelete(tx)} className="rounded-lg p-2 text-slate-400 hover:bg-expense-50 hover:text-expense-600" aria-label="Eliminar movimiento">
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
