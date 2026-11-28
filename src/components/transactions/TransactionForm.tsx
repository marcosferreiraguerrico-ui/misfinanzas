"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ArrowRight, Check, Plus } from "lucide-react";
import { useFinance, type TransactionInput } from "@/components/providers/FinanceProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { AmountInput } from "@/components/ui/AmountInput";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { CategoryIcon, AccountIcon } from "@/lib/icons";
import { amountToInput, formatARS, parseAmount } from "@/lib/format";
import { isValidISODate, todayAR } from "@/lib/dates";
import { friendlyError } from "@/lib/errors";
import type { Transaction, TransactionType } from "@/lib/types";
import { CategoryFormModal } from "@/components/transactions/CategoryFormModal";

function newRequestId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

const LAST_ACCOUNT_KEY = "finanzas:last-account";

interface Props {
  type: TransactionType;
  /** Si se pasa, el formulario edita ese movimiento */
  editing?: Transaction;
  onSaved?: () => void;
  onCancel?: () => void;
}

export function TransactionForm({ type, editing, onSaved, onCancel }: Props) {
  const { accounts, categories, balances, addTransaction, updateTransaction } = useFinance();
  const toast = useToast();
  const amountRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false);

  const typeCategories = useMemo(
    () =>
      categories
        .filter((c) => c.type === (type === "income" ? "income" : "expense"))
        .sort((a, b) => (a.name === "Otros" || a.name === "Otros ingresos" ? 1 : b.name === "Otros" || b.name === "Otros ingresos" ? -1 : a.name.localeCompare(b.name, "es"))),
    [categories, type]
  );

  const [amount, setAmount] = useState(editing ? amountToInput(editing.amount) : "");
  const [date, setDate] = useState(editing?.date ?? todayAR());
  const [description, setDescription] = useState(editing?.description ?? "");
  const [categoryId, setCategoryId] = useState<string | null>(editing?.category_id ?? null);
  const [accountId, setAccountId] = useState<string>(editing?.account_id ?? "");
  const [toAccountId, setToAccountId] = useState<string>(editing?.to_account_id ?? "");
  const [requestId, setRequestId] = useState(newRequestId);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showCatModal, setShowCatModal] = useState(false);

  // Cuenta por defecto: la última usada
  useEffect(() => {
    if (editing || accountId || accounts.length === 0) return;
    let last: string | null = null;
    try {
      last = localStorage.getItem(LAST_ACCOUNT_KEY);
    } catch {
      /* sin acceso a localStorage */
    }
    const found = accounts.find((a) => a.id === last);
    setAccountId(found ? found.id : accounts[0].id);
  }, [accounts, accountId, editing]);

  useEffect(() => {
    if (type !== "transfer" || editing || toAccountId || accounts.length < 2) return;
    const other = accounts.find((a) => a.id !== accountId);
    if (other) setToAccountId(other.id);
  }, [type, accounts, accountId, toAccountId, editing]);

  const parsed = parseAmount(amount);
  const fromBalance = accountId ? balances[accountId] ?? 0 : 0;
  // Si se edita, el saldo disponible incluye el importe original
  const availableFrom =
    editing && editing.account_id === accountId && editing.type !== "income" ? fromBalance + editing.amount : fromBalance;
  const exceeds = (type === "expense" || type === "transfer") && parsed !== null && parsed > availableFrom;

  function validate(): TransactionInput | null {
    const e: Record<string, string> = {};
    if (parsed === null) e.amount = "Ingresá un importe válido (por ejemplo: 1500 o 1.500,50).";
    else if (parsed <= 0) e.amount = "El importe tiene que ser mayor a cero.";
    else if (parsed >= 1e12) e.amount = "El importe es demasiado grande.";
    if (!isValidISODate(date)) e.date = "Elegí una fecha válida.";
    if (!accountId) e.account = "Elegí un medio de pago.";
    if (type === "expense" && !categoryId) e.category = "Elegí una categoría.";
    if (type === "transfer") {
      if (!toAccountId) e.toAccount = "Elegí la cuenta de destino.";
      else if (toAccountId === accountId) e.toAccount = "La cuenta de origen y la de destino deben ser distintas.";
    }
    if (description.length > 200) e.description = "La descripción puede tener hasta 200 caracteres.";
    setErrors(e);
    if (Object.keys(e).length > 0) return null;
    return {
      type,
      amount: parsed!,
      date,
      description: description.trim(),
      category_id: type === "transfer" ? null : categoryId,
      account_id: accountId,
      to_account_id: type === "transfer" ? toAccountId : null,
    };
  }

  async function handleSubmit(ev: FormEvent) {
    ev.preventDefault();
    if (submittingRef.current) return; // evita doble envío
    const input = validate();
    if (!input) return;
    submittingRef.current = true;
    setSaving(true);
    try {
      if (editing) {
        await updateTransaction(editing.id, input);
        toast.success("Movimiento actualizado. Los saldos se recalcularon.");
      } else {
        await addTransaction(input, requestId);
        try {
          localStorage.setItem(LAST_ACCOUNT_KEY, accountId);
        } catch {
          /* sin acceso a localStorage */
        }
        toast.success(
          type === "income"
            ? `Ingreso de ${formatARS(input.amount)} registrado.`
            : type === "expense"
            ? `Gasto de ${formatARS(input.amount)} registrado.`
            : `Transferencia de ${formatARS(input.amount)} realizada.`
        );
        // Listo para cargar el siguiente
        setAmount("");
        setDescription("");
        if (type === "expense") setCategoryId(null);
        setRequestId(newRequestId());
        setErrors({});
        amountRef.current?.focus();
      }
      onSaved?.();
    } catch (err) {
      toast.error(friendlyError(err));
    } finally {
      submittingRef.current = false;
      setSaving(false);
    }
  }

  const tone = type === "income" ? "income" : type === "expense" ? "expense" : "neutral";
  const submitLabel = editing
    ? "Guardar cambios"
    : type === "income"
    ? "Registrar ingreso"
    : type === "expense"
    ? "Registrar gasto"
    : "Transferir";

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <Field label={type === "income" ? "Importe recibido" : type === "expense" ? "Importe del gasto" : "Importe a transferir"} error={errors.amount}>
        <AmountInput ref={amountRef} value={amount} onChange={setAmount} invalid={!!errors.amount} tone={tone} autoFocus={!editing} />
      </Field>

      {type !== "transfer" && (
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-sm font-medium text-slate-700">{type === "income" ? "Tipo de ingreso" : "Categoría"}</span>
            <button type="button" onClick={() => setShowCatModal(true)} className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline">
              <Plus className="h-3.5 w-3.5" /> Nueva categoría
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {typeCategories.map((c) => {
              const active = categoryId === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategoryId(active && type === "income" ? null : c.id)}
                  className={`relative flex flex-col items-center gap-1.5 rounded-xl border px-1.5 py-2.5 text-center text-[11px] font-medium leading-tight transition sm:text-xs ${
                    active ? "border-brand-600 bg-brand-50 text-brand-900 ring-1 ring-brand-600" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                  }`}
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full" style={{ backgroundColor: c.color + "1a", color: c.color }}>
                    <CategoryIcon icon={c.icon} className="h-4 w-4" />
                  </span>
                  <span className="line-clamp-2">{c.name}</span>
                  {active && <Check className="absolute right-1.5 top-1.5 h-3.5 w-3.5 text-brand-600" />}
                </button>
              );
            })}
          </div>
          {errors.category && <span className="mt-1 block text-xs text-expense-600">{errors.category}</span>}
        </div>
      )}

      {type === "transfer" ? (
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
          <Field label="Desde" error={errors.account}>
            <Select value={accountId} onChange={(e) => setAccountId(e.target.value)} invalid={!!errors.account}>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </Select>
          </Field>
          <ArrowRight className="mb-3 h-5 w-5 text-slate-400" />
          <Field label="Hacia" error={errors.toAccount}>
            <Select value={toAccountId} onChange={(e) => setToAccountId(e.target.value)} invalid={!!errors.toAccount}>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      ) : (
        <div>
          <span className="mb-1.5 block text-sm font-medium text-slate-700">
            {type === "income" ? "¿Dónde recibiste el dinero?" : "Medio de pago"}
          </span>
          <div className="grid grid-cols-3 gap-2">
            {accounts.map((a) => {
              const active = accountId === a.id;
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setAccountId(a.id)}
                  className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-medium transition ${
                    active ? "border-brand-600 bg-brand-50 text-brand-900 ring-1 ring-brand-600" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                  }`}
                >
                  <AccountIcon kind={a.kind} className="h-5 w-5" />
                  <span className="text-center leading-tight">{a.name}</span>
                  <span className="text-[10px] font-normal tabular-nums text-slate-400">{formatARS(balances[a.id] ?? 0)}</span>
                </button>
              );
            })}
          </div>
          {errors.account && <span className="mt-1 block text-xs text-expense-600">{errors.account}</span>}
        </div>
      )}

      {exceeds && (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Atención: el importe supera el saldo disponible en esta cuenta ({formatARS(availableFrom)}). Podés guardarlo igual; el saldo quedará negativo.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-[1fr_170px]">
        <Field label={type === "income" ? "Concepto o descripción" : "Descripción"} error={errors.description} hint="Opcional">
          <Input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={200}
            placeholder={type === "income" ? "Ej: Sueldo de noviembre" : type === "expense" ? "Ej: Almuerzo" : "Ej: Retiro de efectivo"}
          />
        </Field>
        <Field label="Fecha" error={errors.date}>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} invalid={!!errors.date} />
        </Field>
      </div>

      <div className="flex gap-2 pt-1">
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel} disabled={saving} className="flex-1 sm:flex-none">
            Cancelar
          </Button>
        )}
        <Button
          type="submit"
          size="lg"
          loading={saving}
          variant={type === "income" ? "income" : type === "expense" ? "expense" : "primary"}
          className="flex-1"
        >
          {saving ? "Guardando..." : submitLabel}
        </Button>
      </div>

      <CategoryFormModal
        open={showCatModal}
        type={type === "income" ? "income" : "expense"}
        onClose={() => setShowCatModal(false)}
        onCreated={(c) => setCategoryId(c.id)}
      />
    </form>
  );
}
