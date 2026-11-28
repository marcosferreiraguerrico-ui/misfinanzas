// Utilidades de fechas. Todas las fechas de movimientos se manejan como
// texto "YYYY-MM-DD" (sin hora), así no hay problemas de zona horaria.

export const TIMEZONE = "America/Argentina/Buenos_Aires";

const MONTHS_SHORT = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const MONTHS_LONG = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

/** Fecha de hoy en Argentina, formato YYYY-MM-DD */
export function todayAR(): string {
  // en-CA da el formato YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function toUTC(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function fromUTC(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function isValidISODate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  return fromUTC(toUTC(iso)) === iso;
}

export function addDays(iso: string, days: number): string {
  const d = toUTC(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return fromUTC(d);
}

/** Suma meses; si el día no existe en el mes destino, usa el último día del mes. */
export function addMonths(iso: string, months: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return fromUTC(target);
}

export function startOfMonth(iso: string): string {
  return iso.slice(0, 8) + "01";
}

export function endOfMonth(iso: string): string {
  const [y, m] = iso.split("-").map(Number);
  return fromUTC(new Date(Date.UTC(y, m, 0)));
}

export function startOfYear(iso: string): string {
  return iso.slice(0, 4) + "-01-01";
}

/** Lunes de la semana de la fecha */
export function startOfWeek(iso: string): string {
  const d = toUTC(iso);
  const dow = d.getUTCDay(); // 0 = domingo
  const diff = dow === 0 ? -6 : 1 - dow;
  return addDays(iso, diff);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((toUTC(to).getTime() - toUTC(from).getTime()) / 86400000);
}

/** "2026-11-27" -> "27/11/2026" */
export function formatDate(iso: string): string {
  if (!iso) return "";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

/** "2026-11-27" -> "27/11" */
export function formatDayShort(iso: string): string {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
}

/** "2026-11" -> "Nov 26" */
export function formatMonthShort(ym: string): string {
  const [y, m] = ym.split("-");
  return `${MONTHS_SHORT[Number(m) - 1]} ${y.slice(2)}`;
}

/** "2026-11" -> "Noviembre 2026" */
export function formatMonthLong(ym: string): string {
  const [y, m] = ym.split("-");
  return `${MONTHS_LONG[Number(m) - 1]} ${y}`;
}

export type PeriodKey = "hoy" | "semana" | "mes" | "3meses" | "anio" | "personalizado";

export const PERIOD_LABELS: Record<PeriodKey, string> = {
  hoy: "Hoy",
  semana: "Esta semana",
  mes: "Este mes",
  "3meses": "Últimos 3 meses",
  anio: "Este año",
  personalizado: "Personalizado",
};

export interface DateRange {
  from: string;
  to: string;
}

export function rangeForPeriod(period: PeriodKey, today: string, custom?: DateRange): DateRange {
  switch (period) {
    case "hoy":
      return { from: today, to: today };
    case "semana":
      return { from: startOfWeek(today), to: today };
    case "mes":
      return { from: startOfMonth(today), to: endOfMonth(today) };
    case "3meses":
      return { from: addDays(addMonths(today, -3), 1), to: today };
    case "anio":
      return { from: startOfYear(today), to: today };
    case "personalizado": {
      const from = custom?.from && isValidISODate(custom.from) ? custom.from : startOfMonth(today);
      const to = custom?.to && isValidISODate(custom.to) ? custom.to : today;
      return from <= to ? { from, to } : { from: to, to: from };
    }
  }
}

/** Lista de meses "YYYY-MM" entre dos fechas (incluidas) */
export function monthsBetween(from: string, to: string): string[] {
  const out: string[] = [];
  let cur = startOfMonth(from);
  const last = to.slice(0, 7);
  while (cur.slice(0, 7) <= last) {
    out.push(cur.slice(0, 7));
    cur = addMonths(cur, 1);
  }
  return out;
}

/** Lista de días "YYYY-MM-DD" entre dos fechas (incluidas) */
export function daysList(from: string, to: string): string[] {
  const out: string[] = [];
  let cur = from;
  while (cur <= to) {
    out.push(cur);
    cur = addDays(cur, 1);
  }
  return out;
}
