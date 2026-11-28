"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import { useFinance } from "@/components/providers/finance-provider";
import { useToast } from "@/components/providers/toast-provider";
import { Card, CardTitle, PageHeader } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Spinner } from "@/components/ui/spinner";
import { CATEGORY_COLORS, CategoryIcon, ICON_KEYS } from "@/lib/icons";
import type { Category, CategoryType } from "@/lib/types";

type Editing = { mode: "new"; type: CategoryType } | { mode: "edit"; category: Category };

export default function CategoriesPage() {
  const { categories, transactions, deleteCategory } = useFinance();
  const toast = useToast();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);

  const usage = useMemo(() => {
    const m = new Map<string, number>();
    for (const t of transactions) if (t.category_id) m.set(t.category_id, (m.get(t.category_id) ?? 0) + 1);
    return m;
  }, [transactions]);

  const groups: { type: CategoryType; title: string }[] = [
    { type: "gasto", title: "Categorías de gastos" },
    { type: "ingreso", title: "Categorías de ingresos" },
  ];

  return (
    <div>
      <PageHeader title="Categorías" subtitle="Organizá tus gastos e ingresos. Podés crear las tuyas." />
      <div className="grid gap-5 lg:grid-cols-2">
        {groups.map((g) => (
          <Card key={g.type}>
            <CardTitle
              action={
                <button onClick={() => setEditing({ mode: "new", type: g.type })} className="btn-secondary !px-3 !py-1.5 !text-xs">
                  <Plus className="h-3.5 w-3.5" /> Nueva
                </button>
              }
            >
              {g.title}
            </CardTitle>
            <ul className="divide-y divide-slate-100">
              {categories
                .filter((c) => c.type === g.type)
                .map((c) => {
                  const count = usage.get(c.id) ?? 0;
                  return (
                    <li key={c.id} className="flex items-center gap-3 py-2.5">
                      <span className="rounded-full p-2" style={{ backgroundColor: c.color + "22", color: c.color }}>
                        <CategoryIcon icon={c.icon} className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-800">{c.name}</p>
                        <p className="text-xs text-slate-400">{count === 0 ? "Sin movimientos" : `${count} movimiento${count === 1 ? "" : "s"}`}</p>
                      </div>
                      <button onClick={() => setEditing({ mode: "edit", category: c })} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Editar">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (count > 0) {
                            toast.error(`No se puede eliminar "${c.name}" porque tiene ${count} movimiento(s). Cambiales la categoría primero.`);
                            return;
                          }
                          setDeleting(c);
                        }}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        aria-label="Eliminar"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  );
                })}
            </ul>
          </Card>
        ))}
      </div>

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.mode === "edit" ? "Editar categoría" : editing?.type === "ingreso" ? "Nueva categoría de ingreso" : "Nueva categoría de gasto"}
      >
        {editing && <CategoryForm key={editing.mode === "edit" ? editing.category.id : editing.type} editing={editing} onDone={() => setEditing(null)} />}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        title="Eliminar categoría"
        message={deleting ? `¿Seguro que querés eliminar la categoría "${deleting.name}"?` : ""}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await deleteCategory(deleting.id);
            toast.success("Categoría eliminada.");
          } catch (e) {
            toast.error(e instanceof Error ? e.message : "No se pudo eliminar.");
            throw e;
          }
        }}
      />
    </div>
  );
}

function CategoryForm({ editing, onDone }: { editing: Editing; onDone: () => void }) {
  const { categories, createCategory, updateCategory } = useFinance();
  const toast = useToast();
  const initial = editing.mode === "edit" ? editing.category : null;
  const type = editing.mode === "edit" ? editing.category.type : editing.type;
  const [name, setName] = useState(initial?.name ?? "");
  const [icon, setIcon] = useState(initial?.icon ?? "circle-ellipsis");
  const [color, setColor] = useState(initial?.color ?? CATEGORY_COLORS[0]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const clean = name.trim();
    if (!clean) return setError("Escribí un nombre.");
    if (clean.length > 40) return setError("Máximo 40 caracteres.");
    const dup = categories.some((c) => c.type === type && c.id !== initial?.id && c.name.toLowerCase() === clean.toLowerCase());
    if (dup) return setError("Ya tenés una categoría con ese nombre.");
    setBusy(true);
    try {
      if (initial) {
        await updateCategory(initial.id, { name: clean, icon, color });
        toast.success("Categoría actualizada.");
      } else {
        await createCategory({ name: clean, type, icon, color });
        toast.success("Categoría creada.");
      }
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div>
        <label htmlFor="cat-name" className="label">Nombre</label>
        <div className="flex items-center gap-3">
          <span className="rounded-full p-2.5" style={{ backgroundColor: color + "22", color }}>
            <CategoryIcon icon={icon} className="h-5 w-5" />
          </span>
          <input id="cat-name" className="input" value={name} maxLength={40} autoFocus onChange={(e) => { setName(e.target.value); setError(null); }} placeholder="Ej: Mascotas" />
        </div>
        {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      </div>
      <div>
        <span className="label">Ícono</span>
        <div className="grid grid-cols-7 gap-2">
          {ICON_KEYS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setIcon(k)}
              aria-pressed={icon === k}
              aria-label={k}
              className={`flex aspect-square items-center justify-center rounded-xl border transition ${
                icon === k ? "border-brand-700 bg-brand-50 text-brand-800" : "border-slate-200 text-slate-500 hover:border-slate-300"
              }`}
            >
              <CategoryIcon icon={k} className="h-4 w-4" />
            </button>
          ))}
        </div>
      </div>
      <div>
        <span className="label">Color</span>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              aria-label={`Color ${c}`}
              aria-pressed={color === c}
              className="flex h-8 w-8 items-center justify-center rounded-full text-white ring-offset-2 transition"
              style={{ backgroundColor: c, boxShadow: color === c ? `0 0 0 2px #fff, 0 0 0 4px ${c}` : undefined }}
            >
              {color === c && <Check className="h-4 w-4" />}
            </button>
          ))}
        </div>
      </div>
      <div className="flex gap-3">
        <button type="button" onClick={onDone} className="btn-secondary flex-1" disabled={busy}>Cancelar</button>
        <button type="submit" className="btn-primary flex-1" disabled={busy}>
          {busy && <Spinner className="h-4 w-4" />} Guardar
        </button>
      </div>
    </form>
  );
}
