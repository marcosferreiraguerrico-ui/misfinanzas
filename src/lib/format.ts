export const TIME_ZONE = "America/Argentina/Buenos_Aires";

const currencyFormatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const compactFormatter = new Intl.NumberFormat("es-AR", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/** 150000 -> "$ 150.000,00" */
export function formatARS(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  // Normalizamos el espacio (Intl usa un espacio especial) y evitamos "-0".
  return currencyFormatter.format(Math.abs(safe) < 0.005 ? 0 : safe).replace(/ /g, " ");
}

/** Versión corta para ejes de gráficos: 1500000 -> "$1,5 M" */
export function formatCompactARS(value: number): string {
  return "$" + compactFormatter.format(value).replace(/ /g, " ");
}

/** "2026-11-28" -> "28/11/2026" */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-");
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

/** "2026-11-28" -> "28/11" */
export function formatShortDate(iso: string): string {
  const [, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}`;
}

const MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const MONTHS_LONG = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

/** "2026-11" -> "Nov 2026" */
export function formatMonthKey(key: string, long = false): string {
  const [y, m] = key.split("-");
  const idx = Number(m) - 1;
  return `${(long ? MONTHS_LONG : MONTHS)[idx] ?? m} ${y}`;
}

/** Interpreta importes escritos al estilo argentino: "1.500,50", "1500,5", "1500.50", "$ 2.000". */
export function parseAmount(input: string): number | null {
  let s = input.trim().replace(/\$/g, "").replace(/\s/g, "");
  if (!s) return null;
  if (s.includes(",")) {
    s = s.replace(/\./g, "").replace(",", ".");
  } else {
    const parts = s.split(".");
    // "1500.50" -> decimal ; "1.500" o "1.500.000" -> separador de miles
    if (!(parts.length === 2 && parts[1].length > 0 && parts[1].length <= 2)) {
      s = parts.join("");
    }
  }
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Muestra un número para editarlo en un campo: 1500.5 -> "1500,50" */
export function amountToInput(value: number): string {
  return value.toFixed(2).replace(".", ",");
}
