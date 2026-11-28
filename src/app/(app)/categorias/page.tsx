"use client";

import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useFinance } from "@/components/providers/FinanceProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { CategoryFormModal } from "@/components/transactions/CategoryFormModal";
import { CategoryIcon } from "@/lib/icons";
import { friendlyError } from "@/lib/errors";
import type { Category, CategoryType } from "@/lib/types";

export default function CategoriesPage() {
  const { categories, transactions, deleteCategory } = useFinance();
  const toast = useToast();
  const [modal, setModal] = useState<{ type: CategoryType; editing: Category | null } | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [busy, setBusy] = useState(false);

  const usage = useMemo(() => {
    const m = new Map<string, number>();
    for (const t of transactions) if (t.category_id) m.set(t.category_id, (m.get(t.category_id) ?? 0) + 1);
    return m;
  }, [transactions]);

  async function confirmDelete() {
    if (!deleting || busy) return;
    setBusy(true);
    try {
      await deleteCategory(deleting.id);
      toast.success("Categoría eliminada.");
      setDeleting(null);
    } catch (e) {
      toast.error(friendlyError(e));
    } finally {
      setBusy(false);
    }
  }

  const section = (type: CategoryType, title: string) => {
    const list = categories.filter((c) => c.type === type).sort((a, b) => a.name.localeCompare(b.name, "es"));
    return (
      <Card>
        <CardHeader
          title={title}
          subtitle={`${list.length} categoría${list.length === 1 ? "" : "s"}`}
          action={
            <Button size="sm" variant="secondary" icon={<Plus className="h-4 w-4" />} onClick={() => setModal({ type, editing: null })}>
              Nueva
            </Button>
          }
        />
        <ul className="mt-3 divide-y divide-slate-100 pb-2">
          {list.map((c) => (
            <li key={c.id} className="flex items-center gap-3 px-5 py-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ backgroundColor: c.color + "1a", color: c.color }}>
                <CategoryIcon icon={c.icon} className="h-4 w-4" />
              </span>
              <div className="flex-1">
                <p className="text-sm font-medium text-slate-900">{c.name}</p>
                <p className="text-xs text-slate-400">
                  {usage.get(c.id) ?? 0} movimiento{(usage.get(c.id) ?? 0) === 1 ? "" : "s"}
                </p>
              </div>
              <button onClick={() => setModal({ type, editing: c })} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Editar categoría">
                <Pencil className="h-4 w-4" />
              </button>
              <button onClick={() => setDeleting(c)} className="rounded-lg p-2 text-slate-400 hover:bg-expense-50 hover:text-expense-600" aria-label="Eliminar categoría">
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      </Card>
    );
  };

  return (
    <div>
      <PageHeader title="Categorías" subtitle="Organizá tus ingresos y gastos con tus propias categorías" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {section("expense", "Categorías de gastos")}
        {section("income", "Categorías de ingresos")}
      </div>
      <CategoryFormModal open={!!modal} type={modal?.type ?? "expense"} editing={modal?.editing ?? null} onClose={() => setModal(null)} />
      <ConfirmDialog
        open={!!deleting}
        title="¿Eliminar categoría?"
        message={
          deleting
            ? (usage.get(deleting.id) ?? 0) > 0
              ? `"${deleting.name}" tiene ${usage.get(deleting.id)} movimiento(s). No se borran: quedan como "Sin categoría" y los saldos no cambian.`
              : `Vas a eliminar la categoría "${deleting.name}".`
            : ""
        }
        loading={busy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
