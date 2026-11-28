// Todos los cálculos financieros de la app. Se trabaja en centavos enteros
// para evitar errores de redondeo, y se devuelve el resultado en pesos.

import type { Account, Category, Transaction } from "./types";
import { daysBetween, daysList, endOfMonth, formatDayShort, formatMonthShort, monthsBetween, type DateRange } from "./dates";
import { fromCents, toCents } from "./format";

/** Efecto de un movimiento sobre el saldo de una cuenta, en centavos */
export function effectOnAccount(t: Transaction, accountId: string): number {
  const c = toCents(t.amount);
  if (t.type === "ingreso") return t.account_id === accountId ? c : 0;
  if (t.type === "gasto") return t.account_id === accountId ? -c : 0;
  // transferencia
  let e = 0;
  if (t.account_id === accountId) e -= c;
  if (t.to_account_id === accountId) e += c;
  return e;
}

/** Efecto sobre el dinero total (las transferencias no cambian el total) */
export function effectOnTotal(t: Transaction): number {
  if (t.type === "ingreso") return toCents(t.amount);
  if (t.type === "gasto") return -toCents(t.amount);
  return 0;
}

/** Saldo actual de cada cuenta = saldo inicial + todos los movimientos (hasta la fecha indicada si se pasa) */
export function accountBalances(accounts: Account[], txs: Transaction[], upTo?: string): Record<string, number> {
  const cents: Record<string, number> = {};
  for (const a of accounts) cents[a.id] = toCents(a.initial_balance);
  for (const t of txs) {
    if (upTo && t.date > upTo) continue;
    if (t.type === "transferencia") {
      if (t.account_id in cents) cents[t.account_id] -= toCents(t.amount);
      if (t.to_account_id && t.to_account_id in cents) cents[t.to_account_id] += toCents(t.amount);
    } else if (t.account_id in cents) {
      cents[t.account_id] += t.type === "ingreso" ? toCents(t.amount) : -toCents(t.amount);
    }
  }
  const out: Record<string, number> = {};
  for (const id of Object.keys(cents)) out[id] = fromCents(cents[id]);
  return out;
}

export function totalBalance(accounts: Account[], txs: Transaction[], upTo?: string): number {
  let c = 0;
  for (const a of accounts) c += toCents(a.initial_balance);
  for (const t of txs) {
    if (upTo && t.date > upTo) continue;
    c += effectOnTotal(t);
  }
  return fromCents(c);
}

export function inRange(t: Transaction, range: DateRange): boolean {
  return t.date >= range.from && t.date <= range.to;
}

export interface Summary {
  income: number;
  expense: number;
  balance: number;
  /** ahorro / ingresos (0 a 1). null si no hubo ingresos */
  savingsRate: number | null;
}

export function summarize(txs: Transaction[], range: DateRange): Summary {
  let inc = 0;
  let exp = 0;
  for (const t of txs) {
    if (!inRange(t, range)) continue;
    if (t.type === "ingreso") inc += toCents(t.amount);
    else if (t.type === "gasto") exp += toCents(t.amount);
  }
  return {
    income: fromCents(inc),
    expense: fromCents(exp),
    balance: fromCents(inc - exp),
    savingsRate: inc > 0 ? (inc - exp) / inc : null,
  };
}

export interface CategorySlice {
  categoryId: string;
  name: string;
  color: string;
  icon: string;
  total: number;
  count: number;
  share: number;
}

export function expensesByCategory(txs: Transaction[], categories: Category[], range: DateRange): CategorySlice[] {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const agg = new Map<string, { cents: number; count: number }>();
  let total = 0;
  for (const t of txs) {
    if (t.type !== "gasto" || !inRange(t, range) || !t.category_id) continue;
    const cur = agg.get(t.category_id) ?? { cents: 0, count: 0 };
    cur.cents += toCents(t.amount);
    cur.count += 1;
    agg.set(t.category_id, cur);
    total += toCents(t.amount);
  }
  return Array.from(agg.entries())
    .map(([id, v]) => {
      const c = byId.get(id);
      return {
        categoryId: id,
        name: c?.name ?? "Sin categoría",
        color: c?.color ?? "#94a3b8",
        icon: c?.icon ?? "circle-ellipsis",
        total: fromCents(v.cents),
        count: v.count,
        share: total > 0 ? v.cents / total : 0,
      };
    })
    .sort((a, b) => b.total - a.total);
}

export interface SeriesPoint {
  key: string;
  label: string;
  ingresos: number;
  gastos: number;
  balance: number;
  /** dinero total disponible al final de este tramo */
  saldo: number;
}

/**
 * Serie temporal para gráficos. Agrupa por día si el rango es corto (hasta 62 días)
 * o por mes si es más largo.
 */
export function buildSeries(accounts: Account[], txs: Transaction[], range: DateRange, forceMonthly = false): SeriesPoint[] {
  const monthly = forceMonthly || daysBetween(range.from, range.to) > 62;
  const keys = monthly ? monthsBetween(range.from, range.to) : daysList(range.from, range.to);
  const keyOf = (date: string) => (monthly ? date.slice(0, 7) : date);

  const inc = new Map<string, number>();
  const exp = new Map<string, number>();
  let running = 0;
  for (const a of accounts) running += toCents(a.initial_balance);

  for (const t of txs) {
    if (t.date < range.from) {
      running += effectOnTotal(t);
      continue;
    }
    if (t.date > range.to) continue;
    const k = keyOf(t.date);
    if (t.type === "ingreso") inc.set(k, (inc.get(k) ?? 0) + toCents(t.amount));
    else if (t.type === "gasto") exp.set(k, (exp.get(k) ?? 0) + toCents(t.amount));
  }

  return keys.map((k) => {
    const i = inc.get(k) ?? 0;
    const g = exp.get(k) ?? 0;
    running += i - g;
    return {
      key: k,
      label: monthly ? formatMonthShort(k) : formatDayShort(k),
      ingresos: fromCents(i),
      gastos: fromCents(g),
      balance: fromCents(i - g),
      saldo: fromCents(running),
    };
  });
}

/** Rango de los últimos N meses que terminan en el mes indicado ("YYYY-MM") */
export function lastMonthsRange(endMonth: string, n: number): DateRange {
  const [y, m] = endMonth.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - n, 1)).toISOString().slice(0, 10);
  return { from: start, to: endOfMonth(endMonth + "-01") };
}

/** Ordena por fecha (más nuevo primero) y luego por fecha de carga */
export function sortTransactions(txs: Transaction[]): Transaction[] {
  return [...txs].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : 0;
  });
}
