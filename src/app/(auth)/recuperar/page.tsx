"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { Field, Input } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { getSupabase } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";

export default function RecoverPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError("");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Ingresá un correo electrónico válido.");
    setLoading(true);
    const { error: err } = await getSupabase().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=/auth/nueva-clave`,
    });
    setLoading(false);
    if (err) return setError(friendlyError(err));
    setSent(true);
  }

  return (
    <AuthCard
      title="Recuperar contraseña"
      subtitle="Te enviamos un enlace para crear una nueva."
      footer={
        <Link href="/login" className="font-medium text-brand-700 hover:underline">
          Volver a iniciar sesión
        </Link>
      }
    >
      {sent ? (
        <p className="rounded-2xl border border-brand-100 bg-brand-50 p-4 text-sm text-brand-900">
          Si existe una cuenta con <strong>{email}</strong>, vas a recibir un correo con el enlace para cambiar tu contraseña.
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Correo electrónico">
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" />
          </Field>
          {error && <p className="rounded-xl bg-expense-50 px-3 py-2 text-sm text-expense-700">{error}</p>}
          <Button type="submit" loading={loading} size="lg" className="w-full">
            Enviar enlace
          </Button>
        </form>
      )}
    </AuthCard>
  );
}
