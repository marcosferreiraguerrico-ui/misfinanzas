"use client";

import { useState, type FormEvent } from "react";
import { Sparkles } from "lucide-react";
import { useFinance } from "@/components/providers/FinanceProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { AmountInput } from "@/components/ui/AmountInput";
import { AccountIcon, ACCOUNT_COLORS } from "@/lib/icons";
import { formatARS, parseAmount } from "@/lib/format";
import { friendlyError } from "@/lib/errors";

export function Onboarding() {
  const { accounts, updateAccounts, completeOnboarding } = useFinance();
  const toast = useToast();
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const parsed = accounts.map((a) => ({ a, v: values[a.id]?.trim() ? parseAmount(values[a.id]) : 0 }));
  const total = parsed.reduce((s, p) => s + (p.v ?? 0), 0);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    const errs: Record<string, string> = {};
    parsed.forEach(({ a, v }) => {
      if (v === null) errs[a.id] = "Importe inválido";
    });
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      await updateAccounts(parsed.map(({ a, v }) => ({ id: a.id, name: a.name, initial_balance: v ?? 0 })));
      await completeOnboarding();
      toast.success("¡Listo! Tus saldos iniciales quedaron guardados.");
    } catch (err) {
      toast.error(friendlyError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl py-4">
      <div className="mb-6 text-center">
        <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
          <Sparkles className="h-6 w-6" />
        </span>
        <h1 className="text-2xl font-bold text-slate-900">¡Bienvenido/a!</h1>
        <p className="mt-1 text-sm text-slate-500">
          Para empezar, contanos cuánto dinero tenés hoy en cada lugar. Si no tenés nada en alguno, dejalo vacío. Podés cambiarlo después desde
          “Mi dinero”.
        </p>
      </div>
      <Card className="p-5 sm:p-6">
        <form onSubmit={submit} className="space-y-5">
          {accounts.map((a) => (
            <div key={a.id}>
              <div className="mb-1.5 flex items-center gap-2 text-sm font-medium text-slate-700">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg" style={{ backgroundColor: ACCOUNT_COLORS[a.kind] + "1a", color: ACCOUNT_COLORS[a.kind] }}>
                  <AccountIcon kind={a.kind} className="h-4 w-4" />
                </span>
                {a.name}
              </div>
              <AmountInput value={values[a.id] ?? ""} onChange={(v) => setValues((s) => ({ ...s, [a.id]: v }))} invalid={!!errors[a.id]} />
              {errors[a.id] && <span className="mt-1 block text-xs text-expense-600">{errors[a.id]}</span>}
            </div>
          ))}
          <div className="flex items-center justify-between rounded-xl bg-brand-50 px-4 py-3">
            <span className="text-sm font-medium text-brand-900">Total disponible</span>
            <span className="text-lg font-bold tabular-nums text-brand-800">{formatARS(total)}</span>
          </div>
          <Button type="submit" size="lg" loading={saving} className="w-full">
            Guardar y comenzar
          </Button>
        </form>
      </Card>
    </div>
  );
}
