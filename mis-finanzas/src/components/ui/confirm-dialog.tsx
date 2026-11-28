"use client";

import { useState } from "react";
import { TriangleAlert } from "lucide-react";
import { Modal } from "./modal";
import { Spinner } from "./spinner";

export function ConfirmDialog({
  open,
  title,
  message,
  confirmText = "Eliminar",
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmText?: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);

  async function handleConfirm() {
    if (busy) return;
    setBusy(true);
    try {
      await onConfirm();
      onClose();
    } catch {
      // El error ya se informó; el diálogo queda abierto para reintentar
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={busy ? () => {} : onClose} title={title} size="sm">
      <div className="flex gap-3">
        <div className="h-fit rounded-full bg-red-50 p-2 text-red-500">
          <TriangleAlert className="h-5 w-5" />
        </div>
        <p className="text-sm text-slate-600">{message}</p>
      </div>
      <div className="mt-6 flex gap-3">
        <button className="btn-secondary flex-1" onClick={onClose} disabled={busy}>
          Cancelar
        </button>
        <button className="btn-danger flex-1" onClick={handleConfirm} disabled={busy}>
          {busy && <Spinner className="h-4 w-4" />}
          {confirmText}
        </button>
      </div>
    </Modal>
  );
}
