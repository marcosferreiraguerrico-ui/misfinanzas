import type { ReactNode } from "react";
import { TrendingUp } from "lucide-react";
import { ToastProvider } from "@/components/providers/toast-provider";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <div className="flex min-h-dvh flex-col items-center justify-center bg-gradient-to-b from-brand-50 to-slate-50 px-4 py-10">
        <div className="mb-8 flex items-center gap-3">
          <div className="rounded-2xl bg-brand-800 p-2.5 text-brand-200 shadow-md">
            <TrendingUp className="h-6 w-6" />
          </div>
          <span className="text-2xl font-bold tracking-tight text-brand-950">Mis Finanzas</span>
        </div>
        <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">{children}</div>
        <p className="mt-6 text-center text-xs text-slate-400">Tus datos son privados y se guardan de forma segura.</p>
      </div>
    </ToastProvider>
  );
}
