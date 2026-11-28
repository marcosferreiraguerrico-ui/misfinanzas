import {
  ArrowDownLeft, Baby, Banknote, Briefcase, Bus, Car, CircleEllipsis, CirclePlus, Coffee, Dog,
  Dumbbell, Fuel, Gift, GraduationCap, Hammer, HeartPulse, House, Landmark, PartyPopper, PiggyBank,
  Plane, Shirt, ShoppingBag, ShoppingCart, Smartphone, Store, Utensils, Wallet, Wifi, Zap,
  type LucideIcon,
} from "lucide-react";
import type { AccountKind } from "./types";

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  utensils: Utensils,
  "shopping-cart": ShoppingCart,
  bus: Bus,
  fuel: Fuel,
  house: House,
  zap: Zap,
  "party-popper": PartyPopper,
  "shopping-bag": ShoppingBag,
  "heart-pulse": HeartPulse,
  "graduation-cap": GraduationCap,
  "circle-ellipsis": CircleEllipsis,
  briefcase: Briefcase,
  store: Store,
  "arrow-down-left": ArrowDownLeft,
  hammer: Hammer,
  "circle-plus": CirclePlus,
  gift: Gift,
  car: Car,
  plane: Plane,
  dog: Dog,
  baby: Baby,
  smartphone: Smartphone,
  wifi: Wifi,
  dumbbell: Dumbbell,
  coffee: Coffee,
  shirt: Shirt,
  "piggy-bank": PiggyBank,
  wallet: Wallet,
};

export const ICON_KEYS = Object.keys(CATEGORY_ICONS);

export function CategoryIcon({ icon, className }: { icon: string; className?: string }) {
  const Icon = CATEGORY_ICONS[icon] ?? CircleEllipsis;
  return <Icon className={className} aria-hidden="true" />;
}

export const ACCOUNT_ICONS: Record<AccountKind, LucideIcon> = {
  efectivo: Banknote,
  mercadopago: Smartphone,
  banco: Landmark,
};

export const ACCOUNT_COLORS: Record<AccountKind, string> = {
  efectivo: "#15803d",
  mercadopago: "#0284c7",
  banco: "#6d28d9",
};

export function AccountIcon({ kind, className }: { kind: AccountKind; className?: string }) {
  const Icon = ACCOUNT_ICONS[kind] ?? Wallet;
  return <Icon className={className} aria-hidden="true" />;
}

export const CATEGORY_COLORS = [
  "#f97316", "#eab308", "#3b82f6", "#64748b", "#8b5cf6", "#06b6d4", "#ec4899", "#a855f7",
  "#ef4444", "#0ea5e9", "#94a3b8", "#15803d", "#16a34a", "#65a30d", "#14b8a6", "#f43f5e",
];
