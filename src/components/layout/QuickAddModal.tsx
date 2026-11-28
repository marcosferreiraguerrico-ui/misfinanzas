"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { TransactionForm } from "@/components/transactions/TransactionForm";
import type { TransactionType } from "@/lib/types";

const TABS: { key: TransactionType; label: string }[] = [
  { key: "expense", label: "Gasto" },
  { key: "income", label: "Ingreso" },
  { key: "transfer", label: "Transferencia" },
];

export function QuickAddModal({ open, onClose, initialType = "expense" }: { open: boolean; onClose: () => void; initialType?: TransactionType }) {
  const [type, setType] = useState<TransactionType>(initialType);

  return (
    <Modal open={open} onClose={onClose} title="Nuevo movimiento">
      <div className="mb-5 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setType(t.key)}
            className={`rounded-lg py-2 text-sm font-medium transition ${
              type === t.key
                ? t.key === "expense"
                  ? "bg-white text-expense-600 shadow-sm"
                  : t.key === "income"
                  ? "bg-white text-brand-700 shadow-sm"
                  : "bg-white text-slate-800 shadow-sm"
                : "text-slate-500"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <TransactionForm key={type} type={type} onSaved={onClose} />
    </Modal>
  );
}
