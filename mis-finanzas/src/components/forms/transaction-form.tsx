"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowDown, Plus, TriangleAlert } from "lucide-react";
import { useFinance } from "@/components/providers/finance-provider";
import { useToast } from "@/components/providers/toast-provider";
import { MoneyInput } from "@/components/ui/money-input";
import { Spinner } from "@/components/ui/spinner";
import { AccountIcon, ACCOUNT_COLORS, CategoryIcon } from "@/lib/icons";
import { formatAmountInput, formatMoney, parseAmount, validateAmount } from "@/lib/format";
import { isValidISODate, todayAR } from "@/lib/dates";
import type { Account, Category, Transaction, TransactionType } from "@/lib/types";

function newRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // Respaldo para navegadores viejos
  return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (Number(c) ^ (Math.floor(Math.random() * 16) >> (Number(c) / 4))).toString(16)
  );
}

function readLast(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLast(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // sin acceso a localStorage: no pasa nada, es solo una comodidad
  }
}

const SUBMIT_LABEL: Record<TransactionType, string> = {
  gasto: "Guardar gasto",
  ingreso: "Guardar ingreso",
  transferencia: "Transferir",
};

const SUCCESS_MSG: Record<TransactionType, string> = {
  gasto: "Gasto registrado.",
  ingreso: "Ingreso registrado.",
  transferencia: "Transferencia realizada.",
};

interface Props {
  type: TransactionType;
  /** Si se pasa, el formulario edita ese movimiento */
  initial?: Transaction;
  onSaved?: () => void;
  autoFocus?: boolean;
}

export function TransactionForm({ type, initial, onSaved, autoFocus }: Props) {
  const { accounts, categories, balances, createTransaction, updateTransaction } = useFinance();
  const toast = useToast();
  const isEdit = !!initial;
  const amountRef = useRef<HTMLInputElement>(null);
  const lockRef = useRef(false);

  const [amount, setAmount] = useState(initial ? formatAmountInput(initial.amount) : "");
  const [date, setDate] = useState(initial?.date ?? todayAR());
  const [description, setDescription] = useState(initial?.description ?? "");
  const [categoryId, setCategoryId] = useState<string | null>(initial?.category_id ?? null);
  const [accountId, setAccountId] = useState<string>(initial?.account_id ?? "");
  const [toAccountId, setToAccountId] = useState<string>(initial?.to_account_id ?? "");
  const [requestId, setRequestId] = useState(newRequestId);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const typeCategories = useMemo(
    () => categories.filter((c) => c.type === (type === "ingreso" ? "ingreso" : "gasto")),
    [categories, type]
  );

  // Medio de pago por defecto: el último usado para este tipo de movimiento
  useEffect(() => {
    if (isEdit || accounts.length === 0) return;
    if (accountId && accounts.some((a) => a.id === accountId)) return;
    const last = readLast(`fin:last-account:${type}`);
    const first = accounts.find((a) => a.id === last) ?? accounts[0];
    setAccountId(first.id);
    if (type === "transferencia" && !toAccountId) {
      const other = accounts.find((a) => a.id !== first.id);
      if (other) setToAccountId(other.id);
    }
  }, [accounts, accountId, toAccountId, isEdit, type]);

  const parsed = parseAmount(amount);

  // Aviso (no bloqueante) si el saldo del medio quedaría negativo
  const negativeWarning = useMemo(() => {
    if (type === "ingreso" || !parsed || !accountId) return null;
    let available = balances[accountId] ?? 0;
    if (initial && initial.account_id === accountId) available += initial.amount;
    if (parsed > available + 0.001) {
      const acc = accounts.find((a) => a.id === accountId);
      return `El saldo de ${acc?.name ?? "este medio"} quedará en ${formatMoney(available - parsed)}.`;
    }
    return null;
  }, [type, parsed, accountId, balances, initial, accounts]);

  function validate(): boolean {
    const e: Record<string, string> = {};
    const amountErr = validateAmount(amount);
    if (amountErr) e.amount = amountErr;
    if (!isValidISODate(date)) e.date = "Elegí una fecha válida.";
    if (!accountId) e.account = "Elegí un medio de pago.";
    if (type === "transferencia") {
      if (!toAccountId) e.toAccount = "Elegí la cuenta de destino.";
      else if (toAccountId === accountId) e.toAccount = "El origen y el destino deben ser distintos.";
    } else if (!categoryId || !typeCategories.some((c) => c.id === categoryId)) {
      e.category = "Elegí una categoría.";
    }
    if (description.length > 200) e.description = "Máximo 200 caracteres.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    // Evita envíos repetidos (doble clic / doble toque)
    if (lockRef.current) return;
    if (!validate() || parsed === null) return;
    lockRef.current = true;
    setBusy(true);
    const input = {
      type,
      amount: parsed,
      date,
      description,
      category_id: type === "transferencia" ? null : categoryId,
      account_id: accountId,
      to_account_id: type === "transferencia" ? toAccountId : null,
    };
    try {
      if (isEdit && initial) {
        await updateTransaction(initial.id, input);
        toast.success("Movimiento actualizado. Los saldos se recalcularon.");
      } else {
        await createTransaction(input, requestId);
        toast.success(SUCCESS_MSG[type]);
        writeLast(`fin:last-account:${type}`, accountId);
        // Se deja listo para cargar el siguiente (misma fecha y medio)
        setAmount("");
        setDescription("");
        setCategoryId(null);
        setRequestId(newRequestId());
        setErrors({});
        setTimeout(() => amountRef.current?.focus(), 50);
      }
      onSaved?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo guardar. Intentá de nuevo.");
    } finally {
      lockRef.current = false;
      setBusy(false);
    }
  }

  const accentBtn =
    type === "gasto"
      ? "bg-red-500 hover:bg-red-600 focus-visible:ring-red-200"
      : type === "ingreso"
        ? "bg-brand-700 hover:bg-brand-800 focus-visible:ring-brand-200"
        : "bg-slate-800 hover:bg-slate-900 focus-visible:ring-slate-300";

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div>
        <label htmlFor={`amount-${type}`} className="label">
          {type === "ingreso" ? "Importe recibido" : type === "gasto" ? "Importe del gasto" : "Importe a transferir"}
        </label>
        <MoneyInput
          ref={amountRef}
          id={`amount-${type}`}
          value={amount}
          onChange={(v) => {
            setAmount(v);
            if (errors.amount) setErrors((e) => ({ ...e, amount: "" }));
          }}
          error={errors.amount}
          autoFocus={autoFocus}
          large
        />
      </div>

      {type === "transferencia" ? (
        <div className="space-y-2">
          <AccountPicker
            label="Desde"
            accounts={accounts}
            balances={balances}
            value={accountId}
            onChange={(id) => {
              // Si elegís como origen la cuenta destino, se invierten
              if (id === toAccountId) setToAccountId(accountId);
              setAccountId(id);
            }}
            error={errors.account}
          />
          <div className="flex justify-center text-slate-300">
            <ArrowDown className="h-5 w-5" />
          </div>
          <AccountPicker
            label="Hacia"
            accounts={accounts}
            balances={balances}
            value={toAccountId}
            onChange={setToAccountId}
            error={errors.toAccount}
            disabledId={accountId}
          />
        </div>
      ) : (
        <>
          <CategoryPicker
            categories={typeCategories}
            value={categoryId}
            onChange={(id) => {
              setCategoryId(id);
              if (errors.category) setErrors((e) => ({ ...e, category: "" }));
            }}
            error={errors.category}
          />
          <AccountPicker
            label={type === "ingreso" ? "¿Dónde recibiste el dinero?" : "Medio de pago"}
            accounts={accounts}
            balances={balances}
            value={accountId}
            onChange={setAccountId}
            error={errors.account}
          />
        </>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_1.4fr]">
        <div>
          <label htmlFor={`date-${type}`} className="label">Fecha</label>
          <input
            id={`date-${type}`}
            type="date"
            className="input"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            max="2100-12-31"
            min="2000-01-01"
          />
          {errors.date && <p className="mt-1 text-xs text-red-600">{errors.date}</p>}
        </div>
        <div>
          <label htmlFor={`desc-${type}`} className="label">
            {type === "ingreso" ? "Concepto" : "Descripción"} <span className="font-normal text-slate-400">(opcional)</span>
          </label>
          <input
            id={`desc-${type}`}
            type="text"
            className="input"
            maxLength={200}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={type === "gasto" ? "Ej: almuerzo" : type === "ingreso" ? "Ej: sueldo de noviembre" : "Ej: retiro para la semana"}
          />
          {errors.description && <p className="mt-1 text-xs text-red-600">{errors.description}</p>}
        </div>
      </div>

      {negativeWarning && (
        <p className="flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          {negativeWarning}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-base font-semibold text-white shadow-sm transition focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${accentBtn}`}
      >
        {busy && <Spinner className="h-5 w-5" />}
        {busy ? "Guardando..." : isEdit ? "Guardar cambios" : SUBMIT_LABEL[type]}
      </button>
    </form>
  );
}

function AccountPicker({
  label,
  accounts,
  balances,
  value,
  onChange,
  error,
  disabledId,
}: {
  label: string;
  accounts: Account[];
  balances: Record<string, number>;
  value: string;
  onChange: (id: string) => void;
  error?: string;
  disabledId?: string;
}) {
  return (
    <div>
      <span className="label">{label}</span>
      <div className="grid grid-cols-3 gap-2">
        {accounts.map((a) => {
          const selected = a.id === value;
          const disabled = a.id === disabledId;
          return (
            <button
              key={a.id}
              type="button"
              disabled={disabled}
              onClick={() => onChange(a.id)}
              aria-pressed={selected}
              className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-center transition disabled:cursor-not-allowed disabled:opacity-35 ${
                selected ? "border-brand-700 bg-brand-50 ring-1 ring-brand-700" : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <span className="rounded-lg p-1.5" style={{ backgroundColor: ACCOUNT_COLORS[a.kind] + "1a", color: ACCOUNT_COLORS[a.kind] }}>
                <AccountIcon kind={a.kind} className="h-4 w-4" />
              </span>
              <span className="text-xs font-semibold text-slate-800">{a.name}</span>
              <span className={`text-[10px] ${(balances[a.id] ?? 0) < 0 ? "text-red-500" : "text-slate-500"}`}>
                {formatMoney(balances[a.id] ?? 0)}
              </span>
            </button>
          );
        })}
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

function CategoryPicker({
  categories,
  value,
  onChange,
  error,
}: {
  categories: Category[];
  value: string | null;
  onChange: (id: string) => void;
  error?: string;
}) {
  return (
    <div>
      <span className="label">Categoría</span>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {categories.map((c) => {
          const selected = c.id === value;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onChange(c.id)}
              aria-pressed={selected}
              className={`flex flex-col items-center gap-1.5 rounded-xl border px-1.5 py-2.5 transition ${
                selected ? "border-transparent ring-2" : "border-slate-200 bg-white hover:border-slate-300"
              }`}
              style={selected ? { backgroundColor: c.color + "14", boxShadow: `0 0 0 2px ${c.color}` } : undefined}
            >
              <span className="rounded-full p-2" style={{ backgroundColor: c.color + "22", color: c.color }}>
                <CategoryIcon icon={c.icon} className="h-4 w-4" />
              </span>
              <span className="line-clamp-2 text-[11px] leading-tight font-medium text-slate-700">{c.name}</span>
            </button>
          );
        })}
        <Link
          href="/categorias"
          className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 px-1.5 py-2.5 text-slate-400 transition hover:border-brand-600 hover:text-brand-700"
        >
          <Plus className="h-5 w-5" />
          <span className="text-[11px] font-medium">Nueva</span>
        </Link>
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
