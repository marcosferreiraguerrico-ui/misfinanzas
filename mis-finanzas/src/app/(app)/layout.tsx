"use client";

import type { ReactNode } from "react";
import { CircleAlert, RefreshCw } from "lucide-react";
import { FinanceProvider, useFinance } from "@/components/providers/finance-provider";
import { ToastProvider } from "@/components/providers/toast-provider";
import { AppShell } from "@/components/layout/app-shell";
import { PageLoader } from "@/components/ui/spinner";

function Gate({ children }: { children: ReactNode }) {
  const { loading, error, accounts, reload } = useFinance();
  if (loading) return <PageLoader />;
  if (error && accounts.length === 0) {
    return (
      <div className="mx-auto mt-16 max-w-md rounded-2xl border border-red-200 bg-white p-6 text-center">
        <CircleAlert className="mx-auto h-8 w-8 text-red-500" />
        <p className="mt-3 font-semibold text-slate-800">No pudimos cargar tus datos</p>
        <p className="mt-1 text-sm text-slate-500">{error}</p>
        <button onClick={() => void reload()} className="btn-primary mt-5">
          <RefreshCw className="h-4 w-4" /> Reintentar
        </button>
      </div>
    );
  }
  return <>{children}</>;
}

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <FinanceProvider>
        <AppShell>
          <Gate>{children}</Gate>
        </AppShell>
      </FinanceProvider>
    </ToastProvider>
  );
}
