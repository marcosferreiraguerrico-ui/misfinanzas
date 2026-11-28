"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { LayoutDashboard, List, LogOut, Menu, Plus, Wallet, X, BarChart3 } from "lucide-react";
import { NAV_ITEMS, isActive } from "./nav";
import { Logo } from "./Logo";
import { QuickAddModal } from "./QuickAddModal";
import { useFinance } from "@/components/providers/FinanceProvider";
import { formatARS } from "@/lib/format";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, total, signOut, loading } = useFinance();
  const [drawer, setDrawer] = useState(false);
  const [quickAdd, setQuickAdd] = useState(false);

  useEffect(() => setDrawer(false), [pathname]);

  const navLinks = (
    <nav className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => {
        const active = isActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              active ? "bg-white/15 text-white" : "text-brand-100/80 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Icon className="h-[18px] w-[18px]" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  const userBox = (
    <div className="rounded-2xl bg-white/10 p-3">
      <p className="text-xs text-brand-100/70">Dinero disponible</p>
      <p className="mt-0.5 text-lg font-semibold tabular-nums text-white">{loading ? "..." : formatARS(total)}</p>
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
        <p className="truncate text-xs text-brand-100/80" title={user?.email ?? ""}>
          {user?.email}
        </p>
        <button onClick={signOut} className="rounded-lg p-1.5 text-brand-100/80 hover:bg-white/10 hover:text-white" title="Cerrar sesión" aria-label="Cerrar sesión">
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </div>
  );

  const bottomItems = [
    { href: "/", label: "Panel", icon: LayoutDashboard },
    { href: "/mi-dinero", label: "Mi dinero", icon: Wallet },
    null,
    { href: "/movimientos", label: "Movimientos", icon: List },
    { href: "/informes", label: "Informes", icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Menú lateral (computadora) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col justify-between bg-brand-900 px-4 py-6 lg:flex">
        <div className="space-y-8">
          <div className="px-2">
            <Logo light />
          </div>
          <button
            onClick={() => setQuickAdd(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-white py-2.5 text-sm font-semibold text-brand-800 shadow-sm transition hover:bg-brand-50"
          >
            <Plus className="h-4 w-4" /> Nuevo movimiento
          </button>
          {navLinks}
        </div>
        {userBox}
      </aside>

      {/* Barra superior (celular) */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
        <Logo />
        <button onClick={() => setDrawer(true)} className="rounded-xl p-2 text-slate-600 hover:bg-slate-100" aria-label="Abrir menú">
          <Menu className="h-6 w-6" />
        </button>
      </header>

      {/* Menú desplegable (celular) */}
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 right-0 flex w-72 max-w-[85vw] flex-col justify-between bg-brand-900 px-4 py-5">
            <div className="space-y-6">
              <div className="flex items-center justify-between px-2">
                <Logo light />
                <button onClick={() => setDrawer(false)} className="rounded-lg p-1 text-white/80 hover:bg-white/10" aria-label="Cerrar menú">
                  <X className="h-6 w-6" />
                </button>
              </div>
              {navLinks}
            </div>
            {userBox}
          </div>
        </div>
      )}

      <main className="pb-28 lg:pb-10 lg:pl-64">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
      </main>

      {/* Menú inferior (celular) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="grid grid-cols-5">
          {bottomItems.map((item, i) =>
            item === null ? (
              <div key={i} className="flex items-center justify-center">
                <button
                  onClick={() => setQuickAdd(true)}
                  className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-brand-700 text-white shadow-lg shadow-brand-900/30 transition active:scale-95"
                  aria-label="Nuevo movimiento"
                >
                  <Plus className="h-7 w-7" />
                </button>
              </div>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${
                  isActive(pathname, item.href) ? "text-brand-700" : "text-slate-500"
                }`}
              >
                <item.icon className="h-5 w-5" />
                {item.label}
              </Link>
            )
          )}
        </div>
      </nav>

      {quickAdd && <QuickAddModal open={quickAdd} onClose={() => setQuickAdd(false)} />}
    </div>
  );
}
