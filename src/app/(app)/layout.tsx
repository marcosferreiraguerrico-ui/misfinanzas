"use client";

import type { ReactNode } from "react";
import { FinanceProvider, useFinance } from "@/components/providers/FinanceProvider";
import { AppShell } from "@/components/layout/AppShell";
import { PageLoader } from "@/components/ui/Spinner";
import { Onboarding } from "@/components/auth/Onboarding";
import { Button } from "@/components/ui/Button";
import { friendlyError } from "@/lib/errors";
import { AlertCircle } from "lucide-react";

function Gate({ children }: { children: ReactNode }) {
  const { loading, error, profile, reload, accounts } = useFinance();

  if (loading) return <PageLoader />;

  if (error && accounts.length === 0) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
        <AlertCircle className="h-10 w-10 text-expense-500" />
        <h2 className="mt-3 text-lg font-semibold text-slate-900">No pudimos cargar tus datos</h2>
        <p className="mt-1 text-sm text-slate-500">{friendlyError(error)}</p>
        <Button className="mt-5" onClick={() => void reload()}>
          Reintentar
        </Button>
      </div>
    );
  }

  if (profile && !profile.onboarded) return <Onboarding />;

  return <>{children}</>;
}

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <FinanceProvider>
      <AppShell>
        <Gate>{children}</Gate>
      </AppShell>
    </FinanceProvider>
  );
}
