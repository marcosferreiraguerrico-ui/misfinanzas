"use client";

import { forwardRef, type InputHTMLAttributes } from "react";

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> {
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  tone?: "income" | "expense" | "neutral";
}

/** Campo de importe grande, con teclado numérico en el celular. Acepta "1.500,50". */
export const AmountInput = forwardRef<HTMLInputElement, Props>(function AmountInput(
  { value, onChange, invalid, tone = "neutral", className = "", ...rest },
  ref
) {
  const color = tone === "income" ? "text-brand-700" : tone === "expense" ? "text-expense-600" : "text-slate-900";
  return (
    <div
      className={`flex items-center rounded-2xl border bg-white px-4 transition focus-within:ring-2 ${
        invalid ? "border-expense-500 focus-within:ring-expense-100" : "border-slate-200 focus-within:border-brand-500 focus-within:ring-brand-100"
      } ${className}`}
    >
      <span className={`text-2xl font-semibold ${color}`}>$</span>
      <input
        ref={ref}
        {...rest}
        inputMode="decimal"
        autoComplete="off"
        placeholder="0,00"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ""))}
        className={`h-16 w-full bg-transparent px-2 text-3xl font-semibold tabular-nums outline-none placeholder:text-slate-300 ${color}`}
      />
    </div>
  );
});
