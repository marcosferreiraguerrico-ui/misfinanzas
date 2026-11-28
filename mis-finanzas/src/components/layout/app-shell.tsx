"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight, ChartColumn, CircleMinus, CirclePlus, House, LayoutGrid, List, LogOut, Plus, Tags,
  TrendingUp, Wallet, X,
} from "lucide-react";
import { useFinance } from "@/components/providers/finance-provider";
import { Modal } from "@/components/ui/modal";
import { TransactionForm } from "@/components/forms/transaction-form";
import type { TransactionType } from "@/lib/types";

const NAV = [
  { href: "/", label: "Panel", icon: House },
  { href: "/dinero", label: "Mi dinero", icon: Wallet },
  { href: "/gastos", label: "Gastos", icon: CircleMinus },
  { href: "/ingresos", label: "Ingresos", icon: CirclePlus },
  { href: "/transferencias", label: "Transferencias", icon: ArrowLeftRight },
  { href: "/movimientos", label: "Movimientos", icon: List },
  { href: "/informes", label: "Informes", icon: ChartColumn },
  { href: "/categorias", label: "Categorías", icon: Tags },
];

const QUICK_TITLES: Record<TransactionType, string> = {
  gasto: "Nuevo gasto",
  ingreso: "Nuevo ingreso",
  transferencia: "Nueva transferencia",
};

interface QuickAddValue {
  open: (type: TransactionType) => void;
}
const QuickAddContext = createContext<QuickAddValue | null>(null);

export function useQuickAdd() {
  const ctx = useContext(QuickAddContext);
  if (!ctx) throw new Error("useQuickAdd debe usarse dentro de AppShell");
  return ctx;
}

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, signOut } = useFinance();
  const [quickType, setQuickType] = useState<TransactionType | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [chooserOpen, setChooserOpen] = useState(false);

  const open = useCallback((type: TransactionType) => {
    setChooserOpen(false);
    setQuickType(type);
  }, []);
  const close = useCallback(() => setQuickType(null), []);

  return (
    <QuickAddContext.Provider value={{ open }}>
      <div className="min-h-dvh lg:pl-64">
        {/* ---------- Menú lateral (computadora) ---------- */}
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-brand-950 text-brand-100 lg:flex">
          <div className="flex items-center gap-2.5 px-6 py-6">
            <div className="rounded-xl bg-brand-800 p-2 text-brand-300">
              <TrendingUp className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold text-white">Mis Finanzas</span>
          </div>
          <div className="px-4 pb-4">
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => open("gasto")} className="flex items-center justify-center gap-1.5 rounded-xl bg-red-500/90 px-3 py-2 text-sm font-semibold text-white hover:bg-red-500">
                <CircleMinus className="h-4 w-4" /> Gasto
              </button>
              <button onClick={() => open("ingreso")} className="flex items-center justify-center gap-1.5 rounded-xl bg-brand-500 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-400">
                <CirclePlus className="h-4 w-4" /> Ingreso
              </button>
            </div>
          </div>
          <nav className="flex-1 space-y-1 overflow-y-auto px-3">
            {NAV.map((item) => {
              const active = isActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    active ? "bg-brand-800 text-white" : "text-brand-200/80 hover:bg-brand-900 hover:text-white"
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="border-t border-brand-900 p-4">
            <p className="truncate px-2 text-xs text-brand-300/70" title={user?.email ?? ""}>
              {user?.email}
            </p>
            <button onClick={signOut} className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-brand-200/80 hover:bg-brand-900 hover:text-white">
              <LogOut className="h-4 w-4" /> Cerrar sesión
            </button>
          </div>
        </aside>

        {/* ---------- Barra superior (celular) ---------- */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <Link href="/" className="flex items-center gap-2">
            <div className="rounded-lg bg-brand-800 p-1.5 text-brand-300">
              <TrendingUp className="h-4 w-4" />
            </div>
            <span className="font-bold text-brand-950">Mis Finanzas</span>
          </Link>
          <button onClick={signOut} className="rounded-full p-2 text-slate-500 hover:bg-slate-100" aria-label="Cerrar sesión">
            <LogOut className="h-5 w-5" />
          </button>
        </header>

        <main className="mx-auto max-w-6xl px-4 pt-5 pb-28 sm:px-6 lg:px-8 lg:pt-8 lg:pb-10">{children}</main>

        {/* ---------- Navegación inferior (celular) ---------- */}
        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
          <div className="grid grid-cols-5 items-end">
            <BottomLink href="/" label="Panel" icon={House} active={isActive(pathname, "/")} />
            <BottomLink href="/movimientos" label="Movimientos" icon={List} active={isActive(pathname, "/movimientos")} />
            <div className="flex justify-center">
              <button
                onClick={() => setChooserOpen(true)}
                className="-mt-6 mb-1 rounded-full bg-brand-800 p-4 text-white shadow-lg shadow-brand-900/30 active:scale-95"
                aria-label="Agregar movimiento"
              >
                <Plus className="h-6 w-6" />
              </button>
            </div>
            <BottomLink href="/dinero" label="Mi dinero" icon={Wallet} active={isActive(pathname, "/dinero")} />
            <button
              onClick={() => setMenuOpen(true)}
              className={`flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium ${menuOpen ? "text-brand-800" : "text-slate-500"}`}
            >
              <LayoutGrid className="h-5 w-5" />
              Más
            </button>
          </div>
        </nav>

        {/* Selector rápido (celular) */}
        {chooserOpen && (
          <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setChooserOpen(false)}>
            <div className="absolute inset-0 bg-slate-900/40" />
            <div className="absolute inset-x-4 bottom-24 space-y-2 animate-in" onClick={(e) => e.stopPropagation()}>
              <QuickOption onClick={() => open("gasto")} icon={CircleMinus} label="Registrar gasto" className="bg-red-500 text-white" />
              <QuickOption onClick={() => open("ingreso")} icon={CirclePlus} label="Registrar ingreso" className="bg-brand-700 text-white" />
              <QuickOption onClick={() => open("transferencia")} icon={ArrowLeftRight} label="Transferir entre cuentas" className="bg-white text-slate-800" />
              <button onClick={() => setChooserOpen(false)} className="mx-auto mt-3 flex rounded-full bg-white p-3 text-slate-600 shadow" aria-label="Cerrar">
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}

        {/* Menú "Más" (celular) */}
        <Modal open={menuOpen} onClose={() => setMenuOpen(false)} title="Menú">
          <div className="grid grid-cols-3 gap-3">
            {NAV.map((item) => {
              const Icon = item.icon;
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`flex flex-col items-center gap-2 rounded-2xl border p-3 text-center text-xs font-medium ${
                    active ? "border-brand-700 bg-brand-50 text-brand-800" : "border-slate-200 text-slate-700"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {item.label}
                </Link>
              );
            })}
          </div>
          <p className="mt-5 truncate text-center text-xs text-slate-400">{user?.email}</p>
        </Modal>

        {/* Formulario rápido */}
        <Modal open={quickType !== null} onClose={close} title={quickType ? QUICK_TITLES[quickType] : ""}>
          {quickType && (
            <>
              <div className="mb-5 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 text-sm font-medium">
                {(["gasto", "ingreso", "transferencia"] as TransactionType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setQuickType(t)}
                    className={`rounded-lg py-1.5 capitalize transition ${quickType === t ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}
                  >
                    {t === "transferencia" ? "Transferir" : t}
                  </button>
                ))}
              </div>
              <TransactionForm key={quickType} type={quickType} onSaved={close} autoFocus />
            </>
          )}
        </Modal>
      </div>
    </QuickAddContext.Provider>
  );
}

function BottomLink({ href, label, icon: Icon, active }: { href: string; label: string; icon: typeof House; active: boolean }) {
  return (
    <Link href={href} className={`flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium ${active ? "text-brand-800" : "text-slate-500"}`}>
      <Icon className="h-5 w-5" />
      {label}
    </Link>
  );
}

function QuickOption({ onClick, icon: Icon, label, className }: { onClick: () => void; icon: typeof House; label: string; className: string }) {
  return (
    <button onClick={onClick} className={`flex w-full items-center gap-3 rounded-2xl px-5 py-4 text-base font-semibold shadow-lg ${className}`}>
      <Icon className="h-5 w-5" />
      {label}
    </button>
  );
}
