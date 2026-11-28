"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { TransactionForm } from "@/components/forms/transaction-form";
import { useFinance } from "@/components/providers/finance-provider";
import { useToast } from "@/components/providers/toast-provider";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import type { Transaction } from "@/lib/types";
import { TYPE_LABEL } from "./transaction-row";

/** Maneja los modales de edición y eliminación de un movimiento */
export function useTransactionActions() {
  const { deleteTransaction } = useFinance();
  const toast = useToast();
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);

  const modals = (
    <>
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing ? `Editar ${TYPE_LABEL[editing.type].toLowerCase()}` : ""}>
        {editing && <TransactionForm key={editing.id} type={editing.type} initial={editing} onSaved={() => setEditing(null)} />}
      </Modal>
      <ConfirmDialog
        open={!!deleting}
        title="Eliminar movimiento"
        message={
          deleting
            ? `¿Seguro que querés eliminar este ${TYPE_LABEL[deleting.type].toLowerCase()} de ${formatMoney(deleting.amount)} del ${formatDate(deleting.date)}? Los saldos se van a recalcular. Esta acción no se puede deshacer.`
            : ""
        }
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await deleteTransaction(deleting.id);
            toast.success("Movimiento eliminado.");
          } catch (e) {
            toast.error(e instanceof Error ? e.message : "No se pudo eliminar.");
            throw e;
          }
        }}
      />
    </>
  );

  return { edit: setEditing, remove: setDeleting, modals };
}
