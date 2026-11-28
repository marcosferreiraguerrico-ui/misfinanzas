"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Modal } from "@/components/ui/Modal";
import { Field, Input } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { useFinance } from "@/components/providers/FinanceProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { CATEGORY_COLORS, CATEGORY_ICONS, ICON_KEYS } from "@/lib/icons";
import { friendlyError } from "@/lib/errors";
import type { Category, CategoryType } from "@/lib/types";

export function CategoryFormModal({
  open,
  type,
  editing,
  onClose,
  onCreated,
}: {
  open: boolean;
  type: CategoryType;
  editing?: Category | null;
  onClose: () => void;
  onCreated?: (c: Category) => void;
}) {
  const { addCategory, updateCategory } = useFinance();
  const toast = useToast();
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("tag");
  const [color, setColor] = useState(CATEGORY_COLORS[0]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setName(editing?.name ?? "");
    setIcon(editing?.icon ?? "tag");
    setColor(editing?.color ?? CATEGORY_COLORS[Math.floor(Math.random() * CATEGORY_COLORS.length)]);
    setError("");
  }, [open, editing]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    e.stopPropagation(); // no dispara el formulario que está "detrás"
    if (saving) return;
    const trimmed = name.trim();
    if (!trimmed) return setError("Escribí un nombre para la categoría.");
    if (trimmed.length > 40) return setError("El nombre puede tener hasta 40 caracteres.");
    setSaving(true);
    try {
      if (editing) {
        await updateCategory(editing.id, { name: trimmed, icon, color });
        toast.success("Categoría actualizada.");
      } else {
        const c = await addCategory({ name: trimmed, icon, color, type });
        toast.success(`Categoría "${c.name}" creada.`);
        onCreated?.(c);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error && !("code" in err) ? err.message : friendlyError(err));
    } finally {
      setSaving(false);
    }
  }

  const SelectedIcon = CATEGORY_ICONS[icon];

  return (
    <Modal open={open} onClose={onClose} title={editing ? "Editar categoría" : type === "income" ? "Nueva categoría de ingreso" : "Nueva categoría de gasto"}>
      <form onSubmit={submit} className="space-y-4">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl" style={{ backgroundColor: color + "1a", color }}>
            {SelectedIcon && <SelectedIcon className="h-6 w-6" />}
          </span>
          <div className="flex-1">
            <Field label="Nombre" error={error}>
              <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Ej: Mascotas" autoFocus />
            </Field>
          </div>
        </div>
        <div>
          <span className="mb-1.5 block text-sm font-medium text-slate-700">Ícono</span>
          <div className="grid grid-cols-8 gap-1.5">
            {ICON_KEYS.map((k) => {
              const I = CATEGORY_ICONS[k];
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setIcon(k)}
                  className={`flex aspect-square items-center justify-center rounded-lg border transition ${
                    icon === k ? "border-brand-600 bg-brand-50 text-brand-700" : "border-slate-200 text-slate-500 hover:bg-slate-50"
                  }`}
                  aria-label={k}
                >
                  <I className="h-4 w-4" />
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <span className="mb-1.5 block text-sm font-medium text-slate-700">Color</span>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={`h-8 w-8 rounded-full transition ${color === c ? "ring-2 ring-slate-900 ring-offset-2" : ""}`}
                style={{ backgroundColor: c }}
                aria-label={`Color ${c}`}
              />
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" loading={saving}>
            {editing ? "Guardar" : "Crear categoría"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
