"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { ArrowLeftRight, Pencil, Wallet } from "lucide-react";
import { useFinance } from "@/components/providers/FinanceProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { AmountInput } from "@/components/ui/AmountInput";
import { AccountIcon, ACCOUNT_COLORS } from "@/lib/icons";
import { amountToInput, formatARS, parseAmount } from "@/lib/format";
import { friendlyError } from "@/lib/errors";
import { toCents, fromCents } from "@/lib/calc";

export default function MyMoneyPage() {
  const { accounts, balances, total, transactions, updateAccounts } = useFinance();
  const toast = useToast();
  const [editOpen, setEditOpen] = useState(false);
  const [names, setNames] = useState<Record<string, string>>({});
  const [initials, setInitials] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const stats = useMemo(() => {
    const out: Record<string, { income: number; expense: number; tin: number; tout: number }> = {};
    for (const a of accounts) out[a.id] = { income: 0, expense: 0, tin: 0, tout: 0 };
    for (const t of transactions) {
      const c = toCents(t.amount);
      if (t.type === "income" && out[t.account_id]) out[t.account_id].income += c;
      if (t.type === "expense" && out[t.account_id]) out[t.account_id].expense += c;
      if (t.type === "transfer") {
        if (out[t.account_id]) out[t.account_id].tout += c;
        if (t.to_account_id && out[t.to_account_id]) out[t.to_account_id].tin += c;
      }
    }
    return out;
  }, [accounts, transactions]);

  function openEdit() {
    setNames(Object.fromEntries(accounts.map((a) => [a.id, a.name])));
    setInitials(Object.fromEntries(accounts.map((a) => [a.id, amountToInput(a.initial_balance)])));
    setErrors({});
    setEditOpen(true);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    const errs: Record<string, string> = {};
    const changes = accounts.map((a) => {
      const raw = initials[a.id]?.trim() ?? "";
      const v = raw === "" ? 0 : parseAmount(raw);
      const name = (names[a.id] ?? "").trim();
      if (v === null) errs[a.id] = "Importe inválido";
      if (!name) errs[a.id + "-name"] = "Escribí un nombre";
      return { id: a.id, name, initial_balance: v ?? 0 };
    });
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      await updateAccounts(changes);
      toast.success("Saldos iniciales actualizados. Todo se recalculó.");
      setEditOpen(false);
    } catch (err) {
      toast.error(friendlyError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Mi dinero"
        subtitle="Cuánto tenés y dónde lo tenés"
        actions={
          <>
            <Link
              href="/transferencias"
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeftRight className="h-4 w-4" /> Transferir
            </Link>
            <Button onClick={openEdit} icon={<Pencil className="h-4 w-4" />}>
              Saldos iniciales
            </Button>
          </>
        }
      />

      <div className="relative mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-brand-800 to-brand-950 p-6 text-white shadow-card sm:p-8">
        <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10" />
        <div className="absolute -bottom-16 right-24 h-40 w-40 rounded-full bg-white/5" />
        <div className="relative flex items-center gap-2 text-brand-100/90">
          <Wallet className="h-5 w-5" /> Total disponible
        </div>
        <p className="relative mt-2 text-4xl font-bold tabular-nums tracking-tight sm:text-5xl">{formatARS(total)}</p>
        <p className="relative mt-2 text-sm text-brand-100/80">Efectivo + Mercado Pago + Cuenta bancaria</p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {accounts.map((a) => {
          const bal = balances[a.id] ?? 0;
          const s = stats[a.id] ?? { income: 0, expense: 0, tin: 0, tout: 0 };
          const color = ACCOUNT_COLORS[a.kind];
          return (
            <Card key={a.id} className="p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl" style={{ backgroundColor: color + "1a", color }}>
                  <AccountIcon kind={a.kind} className="h-6 w-6" />
                </span>
                <div>
                  <p className="font-semibold text-slate-900">{a.name}</p>
                  <p className="text-xs text-slate-500">Saldo disponible</p>
                </div>
              </div>
              <p className={`mt-4 text-3xl font-bold tabular-nums tracking-tight ${bal < 0 ? "text-expense-600" : "text-slate-900"}`}>{formatARS(bal)}</p>
              <dl className="mt-4 space-y-1.5 border-t border-slate-100 pt-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Saldo inicial</dt>
                  <dd className="tabular-nums text-slate-700">{formatARS(a.initial_balance)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">+ Ingresos</dt>
                  <dd className="tabular-nums text-brand-600">{formatARS(fromCents(s.income))}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">− Gastos</dt>
                  <dd className="tabular-nums text-expense-600">{formatARS(fromCents(s.expense))}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Transferencias (neto)</dt>
                  <dd className="tabular-nums text-slate-700">{formatARS(fromCents(s.tin - s.tout))}</dd>
                </div>
              </dl>
            </Card>
          );
        })}
      </div>

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Saldos iniciales">
        <form onSubmit={save} className="space-y-5">
          <p className="text-sm text-slate-500">
            Es el dinero que tenías en cada lugar cuando empezaste a usar la app. Al cambiarlo, todos los saldos se recalculan automáticamente.
          </p>
          {accounts.map((a) => (
            <div key={a.id} className="space-y-2 rounded-2xl border border-slate-100 p-3">
              <Field label="Nombre" error={errors[a.id + "-name"]}>
                <Input value={names[a.id] ?? ""} maxLength={60} onChange={(e) => setNames((s) => ({ ...s, [a.id]: e.target.value }))} />
              </Field>
              <Field label="Saldo inicial" error={errors[a.id]}>
                <AmountInput value={initials[a.id] ?? ""} onChange={(v) => setInitials((s) => ({ ...s, [a.id]: v }))} invalid={!!errors[a.id]} />
              </Field>
            </div>
          ))}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setEditOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              Guardar
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
