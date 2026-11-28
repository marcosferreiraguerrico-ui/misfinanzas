"use client";

import { useState, type FormEvent } from "react";
import { ArrowLeftRight, Pencil, Wallet } from "lucide-react";
import { useFinance } from "@/components/providers/finance-provider";
import { useToast } from "@/components/providers/toast-provider";
import { useQuickAdd } from "@/components/layout/app-shell";
import { Card, PageHeader } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { MoneyInput } from "@/components/ui/money-input";
import { Spinner } from "@/components/ui/spinner";
import { AccountIcon, ACCOUNT_COLORS } from "@/lib/icons";
import { formatAmountInput, formatMoney, MAX_AMOUNT, parseAmount, toCents } from "@/lib/format";
import type { Account } from "@/lib/types";

export default function MoneyPage() {
  const { accounts, balances, total, transactions } = useFinance();
  const quick = useQuickAdd();
  const [editing, setEditing] = useState<Account | null>(null);
  const initialTotal = accounts.reduce((s, a) => s + toCents(a.initial_balance), 0) / 100;
  const noSetup = accounts.every((a) => a.initial_balance === 0) && transactions.length === 0;

  return (
    <div>
      <PageHeader
        title="Mi dinero"
        subtitle="Cuánto tenés y dónde lo tenés."
        action={
          <button onClick={() => quick.open("transferencia")} className="btn-secondary">
            <ArrowLeftRight className="h-4 w-4" /> Transferir entre cuentas
          </button>
        }
      />

      {noSetup && (
        <div className="mb-5 rounded-2xl border border-brand-200 bg-brand-50 p-4 text-sm text-brand-900">
          <p className="font-semibold">¡Bienvenido! Primer paso: cargá cuánto tenés hoy.</p>
          <p className="mt-1 text-brand-800">Tocá “Saldo inicial” en cada tarjeta y escribí el dinero que tenés actualmente en cada medio.</p>
        </div>
      )}

      <div className="mb-5 rounded-2xl bg-brand-900 p-6 text-white shadow-sm">
        <div className="flex items-center gap-2 text-sm text-brand-200">
          <Wallet className="h-4 w-4" /> Total disponible
        </div>
        <p className={`mt-2 text-3xl font-bold tracking-tight sm:text-4xl ${total < 0 ? "text-red-300" : ""}`}>{formatMoney(total)}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {accounts.map((a) => {
          const b = balances[a.id] ?? 0;
          return (
            <Card key={a.id}>
              <div className="flex items-center gap-3">
                <span className="rounded-xl p-2.5" style={{ backgroundColor: ACCOUNT_COLORS[a.kind] + "1a", color: ACCOUNT_COLORS[a.kind] }}>
                  <AccountIcon kind={a.kind} className="h-5 w-5" />
                </span>
                <span className="font-semibold text-slate-800">{a.name}</span>
              </div>
              <p className="mt-4 text-xs text-slate-500">Saldo disponible</p>
              <p className={`text-2xl font-bold tracking-tight ${b < 0 ? "text-red-600" : "text-slate-900"}`}>{formatMoney(b)}</p>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                <span className="text-slate-500">
                  Saldo inicial: <span className="font-medium text-slate-700">{formatMoney(a.initial_balance)}</span>
                </span>
                <button onClick={() => setEditing(a)} className="flex items-center gap-1 rounded-lg px-2 py-1 font-medium text-brand-700 hover:bg-brand-50">
                  <Pencil className="h-3.5 w-3.5" /> Saldo inicial
                </button>
              </div>
            </Card>
          );
        })}
      </div>

      <p className="mt-5 text-xs text-slate-500">
        Saldo inicial total: {formatMoney(initialTotal)}. Los saldos se calculan solos: saldo inicial + ingresos − gastos ± transferencias.
      </p>

      <InitialBalanceModal account={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

function InitialBalanceModal({ account, onClose }: { account: Account | null; onClose: () => void }) {
  return (
    <Modal open={!!account} onClose={onClose} title={account ? `Saldo inicial — ${account.name}` : ""} size="sm">
      {account && <InitialBalanceForm key={account.id} account={account} onClose={onClose} />}
    </Modal>
  );
}

function InitialBalanceForm({ account, onClose }: { account: Account; onClose: () => void }) {
  const { updateAccount } = useFinance();
  const toast = useToast();
  const [value, setValue] = useState(formatAmountInput(account.initial_balance));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const n = value.trim() === "" ? 0 : parseAmount(value);
    if (n === null) return setError("El importe no es válido. Ejemplo: 100.000");
    if (n > MAX_AMOUNT) return setError("El importe es demasiado grande.");
    setBusy(true);
    try {
      await updateAccount(account.id, { initial_balance: n });
      toast.success(`Saldo inicial de ${account.name} actualizado.`);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo guardar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <p className="text-sm text-slate-500">
        Es el dinero que tenías en {account.name} al empezar a usar el sistema. Cambiarlo recalcula el saldo actual.
      </p>
      <MoneyInput value={value} onChange={(v) => { setValue(v); setError(null); }} error={error} autoFocus large />
      <div className="flex gap-3">
        <button type="button" className="btn-secondary flex-1" onClick={onClose} disabled={busy}>Cancelar</button>
        <button type="submit" className="btn-primary flex-1" disabled={busy}>
          {busy && <Spinner className="h-4 w-4" />} Guardar
        </button>
      </div>
    </form>
  );
}
