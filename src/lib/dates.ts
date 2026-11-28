import { TIME_ZONE } from "./format";

/** Fecha de hoy en Argentina, formato AAAA-MM-DD. */
export function todayAR(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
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

export function addDays(iso: string, days: number): string {
  const d = toUTC(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return fromUTC(d);
}

export function addMonths(iso: string, months: number): string {
  const d = toUTC(iso);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return fromUTC(d);
}

export function startOfMonth(iso: string): string {
  return iso.slice(0, 8) + "01";
}

export function endOfMonth(iso: string): string {
  const d = toUTC(startOfMonth(iso));
  return fromUTC(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)));
}

/** Lunes de la semana de la fecha indicada. */
export function startOfWeek(iso: string): string {
  const d = toUTC(iso);
  const dow = (d.getUTCDay() + 6) % 7; // 0 = lunes
  return addDays(iso, -dow);
}

export function startOfYear(iso: string): string {
  return iso.slice(0, 4) + "-01-01";
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((toUTC(to).getTime() - toUTC(from).getTime()) / 86400000);
}

/** Lista de días entre dos fechas (inclusive). */
export function eachDay(from: string, to: string): string[] {
  const out: string[] = [];
  let cur = from;
  let guard = 0;
  while (cur <= to && guard < 4000) {
    out.push(cur);
    cur = addDays(cur, 1);
    guard++;
  }
  return out;
}

/** Lista de meses ("AAAA-MM") entre dos fechas (inclusive). */
export function eachMonth(from: string, to: string): string[] {
  const out: string[] = [];
  let cur = startOfMonth(from);
  let guard = 0;
  while (monthKey(cur) <= monthKey(to) && guard < 600) {
    out.push(monthKey(cur));
    cur = addMonths(cur, 1);
    guard++;
  }
  return out;
}

export function isValidISODate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const d = toUTC(iso);
  return !Number.isNaN(d.getTime()) && fromUTC(d) === iso;
}
