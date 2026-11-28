import type { ReactNode } from "react";
import { Logo } from "@/components/layout/Logo";

export function AuthCard({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <div className="relative hidden w-[44%] flex-col justify-between overflow-hidden bg-brand-900 p-10 lg:flex">
        <Logo light />
        <div className="relative z-10">
          <h2 className="text-3xl font-bold leading-tight text-white">Tu dinero, claro y bajo control.</h2>
          <p className="mt-3 max-w-sm text-brand-100/80">
            Registrá ingresos y gastos en segundos, mirá cuánto tenés en efectivo, Mercado Pago y banco, y entendé en qué se va tu plata.
          </p>
        </div>
        <p className="text-xs text-brand-100/60">Tus datos son privados y se guardan de forma segura.</p>
        <div className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-brand-700/40" />
        <div className="absolute -right-10 top-24 h-40 w-40 rounded-full bg-brand-600/30" />
      </div>
      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
          <div className="mt-6">{children}</div>
          {footer && <div className="mt-6 text-center text-sm text-slate-500">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
