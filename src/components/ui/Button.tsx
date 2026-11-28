import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Spinner } from "./Spinner";

type Variant = "primary" | "secondary" | "danger" | "ghost" | "income" | "expense";

const styles: Record<Variant, string> = {
  primary: "bg-brand-700 text-white hover:bg-brand-800 focus-visible:ring-brand-500",
  income: "bg-brand-600 text-white hover:bg-brand-700 focus-visible:ring-brand-500",
  expense: "bg-expense-500 text-white hover:bg-expense-600 focus-visible:ring-expense-500",
  secondary: "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 focus-visible:ring-slate-300",
  danger: "bg-expense-600 text-white hover:bg-expense-700 focus-visible:ring-expense-500",
  ghost: "text-slate-600 hover:bg-slate-100 focus-visible:ring-slate-300",
};

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  loading?: boolean;
  icon?: ReactNode;
  size?: "sm" | "md" | "lg";
}

export function Button({
  variant = "primary",
  loading = false,
  icon,
  size = "md",
  className = "",
  children,
  disabled,
  ...rest
}: Props) {
  const sizes = { sm: "h-9 px-3 text-sm", md: "h-11 px-4 text-sm", lg: "h-12 px-5 text-base" };
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${sizes[size]} ${styles[variant]} ${className}`}
    >
      {loading ? <Spinner className="h-4 w-4" /> : icon}
      {children}
    </button>
  );
}
