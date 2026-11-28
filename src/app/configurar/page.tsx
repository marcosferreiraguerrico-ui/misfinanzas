import { Settings } from "lucide-react";

export const dynamic = "force-dynamic";

export default function ConfigurePage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-card">
        <Settings className="h-10 w-10 text-brand-600" />
        <h1 className="mt-4 text-xl font-bold text-slate-900">Falta conectar la base de datos</h1>
        <p className="mt-2 text-sm text-slate-600">
          La aplicación está publicada, pero todavía no tiene cargadas las claves de Supabase. Agregá estas dos variables de entorno y volvé a
          publicar:
        </p>
        <ul className="mt-4 space-y-2 rounded-xl bg-slate-50 p-4 font-mono text-xs text-slate-800">
          <li>NEXT_PUBLIC_SUPABASE_URL</li>
          <li>NEXT_PUBLIC_SUPABASE_ANON_KEY</li>
        </ul>
        <p className="mt-4 text-sm text-slate-600">
          En Vercel: <strong>Project → Settings → Environment Variables</strong>, y después <strong>Deployments → Redeploy</strong>. En tu
          computadora: creá el archivo <code>.env.local</code>. El paso a paso está en el README del proyecto.
        </p>
      </div>
    </div>
  );
}
