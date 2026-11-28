"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AuthCard } from "@/components/auth/AuthCard";
import { Field, Input } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { getSupabase } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { useToast } from "@/components/providers/ToastProvider";

export default function NewPasswordPage() {
  const router = useRouter();
  const toast = useToast();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError("");
    if (password.length < 8) return setError("La contraseña debe tener al menos 8 caracteres.");
    if (password !== confirm) return setError("Las contraseñas no coinciden.");
    setLoading(true);
    const { error: err } = await getSupabase().auth.updateUser({ password });
    setLoading(false);
    if (err) return setError(friendlyError(err));
    toast.success("Contraseña actualizada.");
    router.replace("/");
  }

  return (
    <AuthCard title="Nueva contraseña" subtitle="Elegí una contraseña nueva para tu cuenta.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Nueva contraseña" hint="Mínimo 8 caracteres">
          <Input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <Field label="Repetir contraseña">
          <Input type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </Field>
        {error && <p className="rounded-xl bg-expense-50 px-3 py-2 text-sm text-expense-700">{error}</p>}
        <Button type="submit" loading={loading} size="lg" className="w-full">
          Guardar contraseña
        </Button>
      </form>
    </AuthCard>
  );
}
