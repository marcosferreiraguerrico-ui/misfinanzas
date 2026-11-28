"use client";

import { forwardRef } from "react";
import { formatAmountInput, parseAmount } from "@/lib/format";

interface Props {
  value: string;
  onChange: (v: string) => void;
  error?: string | null;
  id?: string;
  autoFocus?: boolean;
  large?: boolean;
  placeholder?: string;
}

/** Campo de importe con formato argentino (150.000,50) */
export const MoneyInput = forwardRef<HTMLInputElement, Props>(function MoneyInput(
  { value, onChange, error, id, autoFocus, large, placeholder = "0,00" },
  ref
) {
  return (
    <div>
      <div
        className={`flex items-center rounded-xl border bg-white px-3 transition focus-within:ring-2 ${
          error ? "border-red-300 focus-within:ring-red-200" : "border-slate-300 focus-within:border-brand-600 focus-within:ring-brand-100"
        }`}
      >
        <span className={`mr-1 font-semibold text-slate-400 ${large ? "text-2xl" : ""}`}>$</span>
        <input
          ref={ref}
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          autoFocus={autoFocus}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ""))}
          onBlur={() => {
            const n = parseAmount(value);
            if (n !== null && n > 0) onChange(formatAmountInput(n));
          }}
          className={`w-full bg-transparent py-2.5 font-semibold text-slate-900 outline-none placeholder:text-slate-300 ${
            large ? "text-3xl" : "text-base"
          }`}
          aria-invalid={!!error}
        />
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
});
