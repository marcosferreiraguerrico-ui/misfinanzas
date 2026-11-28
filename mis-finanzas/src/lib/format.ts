const moneyFormatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const compactFormatter = new Intl.NumberFormat("es-AR", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const plainFormatter = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 150000 -> "$ 150.000,00" */
export function formatMoney(value: number): string {
  const v = Object.is(value, -0) ? 0 : value;
  // Intl usa un espacio duro; lo normalizamos a "$ " para que se vea igual en todos lados
  return moneyFormatter.format(v).replace(/ /g, " ");
}

/** Para ejes de gráficos: 1500000 -> "$ 1,5 M" */
export function formatMoneyCompact(value: number): string {
  return "$ " + compactFormatter.format(value).replace(/ /g, " ");
}

/** 150000.5 -> "150.000,50" (para mostrar dentro de un input) */
export function formatAmountInput(value: number): string {
  return plainFormatter.format(value);
}

/**
 * Convierte lo que escribe el usuario a número.
 * Acepta formato argentino: "150.000,50", "150000,5", "$ 1.500"
 * y también "1500.50" (punto como decimal si hay 1 o 2 decimales).
 * Devuelve null si no es un número válido.
 */
export function parseAmount(raw: string): number | null {
  let s = raw.replace(/\$/g, "").replace(/\s/g, "").trim();
  if (!s) return null;
  if (s.includes(",")) {
    // coma = decimal, puntos = miles
    s = s.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    // 1.500 o 1.500.000 -> separador de miles
    s = s.replace(/\./g, "");
  }
  // Si queda más de un punto o algo raro, no es válido
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export const MAX_AMOUNT = 999_999_999_999.99;

/** Valida un importe y devuelve un mensaje de error comprensible, o null si está bien */
export function validateAmount(raw: string): string | null {
  if (!raw.trim()) return "Ingresá un importe.";
  const n = parseAmount(raw);
  if (n === null) return "El importe no es válido. Ejemplo: 15.000,50";
  if (n <= 0) return "El importe debe ser mayor a cero.";
  if (n > MAX_AMOUNT) return "El importe es demasiado grande.";
  return null;
}

/** Trabajamos con centavos enteros para que las sumas sean exactas */
export function toCents(n: number): number {
  return Math.round(Number(n) * 100);
}

export function fromCents(c: number): number {
  return c / 100;
}

export function formatPercent(value: number): string {
  return new Intl.NumberFormat("es-AR", { style: "percent", maximumFractionDigits: 1 }).format(value);
}
