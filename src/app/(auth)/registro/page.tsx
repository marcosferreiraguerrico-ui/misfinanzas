"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MailCheck } from "lucide-react";
import { AuthCard } from "@/components/auth/AuthCard";
import { Field, Input } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { getSupabase } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError("");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Ingresá un correo electrónico válido.");
    if (password.length < 8) return setError("La contraseña debe tener al menos 8 caracteres.");
    if (password !== confirm) return setError("Las contraseñas no coinciden.");
    setLoading(true);
    const { data, error: err } = await getSupabase().auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setLoading(false);
    if (err) return setError(friendlyError(err));
    if (data.session) {
      // La confirmación por correo está desactivada: entra directo
      router.replace("/");
      router.refresh();
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <AuthCard title="Revisá tu correo">
        <div className="rounded-2xl border border-brand-100 bg-brand-50 p-5 text-sm text-brand-900">
          <MailCheck className="mb-3 h-8 w-8 text-brand-600" />
          Te enviamos un correo a <strong>{email}</strong> con un enlace para confirmar tu cuenta. Abrilo y vas a poder ingresar. Si no
          lo ves, revisá la carpeta de spam.
        </div>
        <Link href="/login" className="mt-6 block text-center text-sm font-medium text-brand-700 hover:underline">
          Volver a iniciar sesión
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Crear cuenta"
      subtitle="Empezá a controlar tus finanzas hoy."
      footer={
        <>
          ¿Ya tenés cuenta?{" "}
          <Link href="/login" className="font-medium text-brand-700 hover:underline">
            Iniciá sesión
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Correo electrónico">
          <Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" />
        </Field>
        <Field label="Contraseña" hint="Mínimo 8 caracteres">
          <Input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <Field label="Repetir contraseña">
          <Input type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </Field>
        {error && <p className="rounded-xl bg-expense-50 px-3 py-2 text-sm text-expense-700">{error}</p>}
        <Button type="submit" loading={loading} size="lg" className="w-full">
          Crear cuenta
        </Button>
      </form>
    </AuthCard>
  );
}
