"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { TransactionForm } from "./TransactionForm";
import { useFinance } from "@/components/providers/FinanceProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { friendlyError } from "@/lib/errors";
import { formatARS, formatDate } from "@/lib/format";
import { TYPE_LABELS, type Transaction } from "@/lib/types";

/** Maneja la edición (modal) y la eliminación (con confirmación) de movimientos. */
export function useTransactionActions() {
  const { deleteTransaction } = useFinance();
  const toast = useToast();
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);
  const [busy, setBusy] = useState(false);

  async function confirmDelete() {
    if (!deleting || busy) return;
    setBusy(true);
    try {
      await deleteTransaction(deleting.id);
      toast.success("Movimiento eliminado. Los saldos se recalcularon.");
      setDeleting(null);
    } catch (e) {
      toast.error(friendlyError(e));
    } finally {
      setBusy(false);
    }
  }

  const dialogs = (
    <>
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing ? `Editar ${TYPE_LABELS[editing.type].toLowerCase()}` : ""}>
        {editing && (
          <TransactionForm key={editing.id} type={editing.type} editing={editing} onSaved={() => setEditing(null)} onCancel={() => setEditing(null)} />
        )}
      </Modal>
      <ConfirmDialog
        open={!!deleting}
        title="¿Eliminar movimiento?"
        message={
          deleting
            ? `Vas a eliminar ${TYPE_LABELS[deleting.type].toLowerCase()} de ${formatARS(deleting.amount)} del ${formatDate(deleting.date)}${
                deleting.description ? ` ("${deleting.description}")` : ""
              }. Esta acción no se puede deshacer.`
            : ""
        }
        loading={busy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </>
  );

  return { onEdit: setEditing, onDelete: setDeleting, dialogs };
}
