import { ArrowDownCircle, ArrowLeftRight, ArrowUpCircle, BarChart3, LayoutDashboard, List, Tags, Wallet, type LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Panel principal", icon: LayoutDashboard },
  { href: "/mi-dinero", label: "Mi dinero", icon: Wallet },
  { href: "/ingresos", label: "Registrar ingreso", icon: ArrowDownCircle },
  { href: "/gastos", label: "Registrar gasto", icon: ArrowUpCircle },
  { href: "/transferencias", label: "Transferencias", icon: ArrowLeftRight },
  { href: "/movimientos", label: "Movimientos", icon: List },
  { href: "/informes", label: "Informes", icon: BarChart3 },
  { href: "/categorias", label: "Categorías", icon: Tags },
];

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}
