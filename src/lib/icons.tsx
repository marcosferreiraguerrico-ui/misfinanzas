import {
  ArrowDownLeft, Baby, Banknote, Bike, BookOpen, Briefcase, Bus, Car, Coffee, Coins, CreditCard, Dog,
  Dumbbell, Fuel, Gamepad2, Gift, GraduationCap, HeartPulse, Home, Landmark, Laptop, Music, PartyPopper,
  PiggyBank, Pill, Plane, Receipt, Scissors, Shirt, ShoppingBag, ShoppingCart, Smartphone, Store, Tag,
  TrendingUp, Tv, Utensils, Wallet, Wifi, Wrench, Zap, type LucideIcon,
} from "lucide-react";

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  utensils: Utensils,
  "shopping-cart": ShoppingCart,
  bus: Bus,
  fuel: Fuel,
  home: Home,
  zap: Zap,
  "party-popper": PartyPopper,
  "shopping-bag": ShoppingBag,
  "heart-pulse": HeartPulse,
  "graduation-cap": GraduationCap,
  tag: Tag,
  briefcase: Briefcase,
  store: Store,
  "arrow-down-left": ArrowDownLeft,
  wrench: Wrench,
  coins: Coins,
  car: Car,
  bike: Bike,
  coffee: Coffee,
  pill: Pill,
  plane: Plane,
  gift: Gift,
  shirt: Shirt,
  smartphone: Smartphone,
  wifi: Wifi,
  tv: Tv,
  music: Music,
  "gamepad-2": Gamepad2,
  dumbbell: Dumbbell,
  dog: Dog,
  baby: Baby,
  "book-open": BookOpen,
  scissors: Scissors,
  receipt: Receipt,
  laptop: Laptop,
  "credit-card": CreditCard,
  "piggy-bank": PiggyBank,
  "trending-up": TrendingUp,
};

export const ICON_KEYS = Object.keys(CATEGORY_ICONS);

export const CATEGORY_COLORS = [
  "#f97316", "#16a34a", "#2563eb", "#ca8a04", "#7c3aed", "#0891b2",
  "#db2777", "#e11d48", "#dc2626", "#4f46e5", "#0d9488", "#64748b",
];

export function CategoryIcon({ icon, className }: { icon: string; className?: string }) {
  const Icon = CATEGORY_ICONS[icon] ?? Tag;
  return <Icon className={className} aria-hidden />;
}

export const ACCOUNT_ICONS: Record<string, LucideIcon> = {
  cash: Banknote,
  mercadopago: Wallet,
  bank: Landmark,
};

export const ACCOUNT_COLORS: Record<string, string> = {
  cash: "#16a34a",
  mercadopago: "#0ea5e9",
  bank: "#11593c",
};

export function AccountIcon({ kind, className }: { kind: string; className?: string }) {
  const Icon = ACCOUNT_ICONS[kind] ?? Wallet;
  return <Icon className={className} aria-hidden />;
}
