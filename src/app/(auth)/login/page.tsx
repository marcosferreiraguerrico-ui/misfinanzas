"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AuthCard } from "@/components/auth/AuthCard";
import { Field, Input } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { getSupabase } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("error") === "enlace") {
      setError("El enlace del correo no es válido o ya venció. Iniciá sesión o pedí uno nuevo.");
    }
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError("");
    if (!email.trim() || !password) return setError("Completá tu correo y tu contraseña.");
    setLoading(true);
    const { error: err } = await getSupabase().auth.signInWithPassword({ email: email.trim(), password });
    if (err) {
      setError(friendlyError(err));
      setLoading(false);
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <AuthCard
      title="Iniciar sesión"
      subtitle="Ingresá para ver tus finanzas."
      footer={
        <>
          ¿No tenés cuenta?{" "}
          <Link href="/registro" className="font-medium text-brand-700 hover:underline">
            Registrate
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Correo electrónico">
          <Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" />
        </Field>
        <Field label="Contraseña">
          <Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
        </Field>
        {error && <p className="rounded-xl bg-expense-50 px-3 py-2 text-sm text-expense-700">{error}</p>}
        <Button type="submit" loading={loading} size="lg" className="w-full">
          Ingresar
        </Button>
        <p className="text-center text-sm">
          <Link href="/recuperar" className="text-slate-500 hover:text-brand-700 hover:underline">
            Olvidé mi contraseña
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}
