import type { Account, Category, Transaction } from "./types";
import type { DateRange } from "./periods";
import { addDays, daysBetween, eachDay, eachMonth, endOfMonth, monthKey } from "./dates";

/** Trabajamos en centavos enteros para evitar errores de redondeo. */
export const toCents = (n: number) => Math.round(Number(n) * 100);
export const fromCents = (c: number) => c / 100;

export function inRange(t: Transaction, range: DateRange): boolean {
  return t.date >= range.from && t.date <= range.to;
}

/** Efecto de un movimiento sobre una cuenta, en centavos. */
function effectOn(accountId: string, t: Transaction): number {
  const c = toCents(t.amount);
  if (t.type === "income") return t.account_id === accountId ? c : 0;
  if (t.type === "expense") return t.account_id === accountId ? -c : 0;
  // transferencia
  let e = 0;
  if (t.account_id === accountId) e -= c;
  if (t.to_account_id === accountId) e += c;
  return e;
}

/** Efecto sobre el total disponible (las transferencias no cambian el total). */
function effectOnTotal(t: Transaction): number {
  if (t.type === "income") return toCents(t.amount);
  if (t.type === "expense") return -toCents(t.amount);
  return 0;
}

/** Saldo actual de cada cuenta: saldo inicial + ingresos - gastos ± transferencias. */
export function accountBalances(accounts: Account[], txs: Transaction[]): Record<string, number> {
  const result: Record<string, number> = {};
  for (const a of accounts) {
    let cents = toCents(a.initial_balance);
    for (const t of txs) cents += effectOn(a.id, t);
    result[a.id] = fromCents(cents);
  }
  return result;
}

export function totalInitial(accounts: Account[]): number {
  return fromCents(accounts.reduce((s, a) => s + toCents(a.initial_balance), 0));
}

export function totalBalance(accounts: Account[], txs: Transaction[]): number {
  let cents = accounts.reduce((s, a) => s + toCents(a.initial_balance), 0);
  for (const t of txs) cents += effectOnTotal(t);
  return fromCents(cents);
}

export interface Summary {
  income: number;
  expense: number;
  net: number;
  incomeCount: number;
  expenseCount: number;
}

export function summarize(txs: Transaction[], range: DateRange): Summary {
  let inc = 0;
  let exp = 0;
  let incomeCount = 0;
  let expenseCount = 0;
  for (const t of txs) {
    if (!inRange(t, range)) continue;
    if (t.type === "income") {
      inc += toCents(t.amount);
      incomeCount++;
    } else if (t.type === "expense") {
      exp += toCents(t.amount);
      expenseCount++;
    }
  }
  return { income: fromCents(inc), expense: fromCents(exp), net: fromCents(inc - exp), incomeCount, expenseCount };
}

export type Granularity = "day" | "month";

export function granularityFor(range: DateRange): Granularity {
  return daysBetween(range.from, range.to) > 62 ? "month" : "day";
}

export interface FlowPoint {
  key: string;
  income: number;
  expense: number;
  net: number;
}

/** Ingresos y gastos agrupados por día o por mes. */
export function incomeExpenseSeries(txs: Transaction[], range: DateRange, gran = granularityFor(range)): FlowPoint[] {
  const keys = gran === "day" ? eachDay(range.from, range.to) : eachMonth(range.from, range.to);
  const map = new Map<string, { i: number; e: number }>();
  keys.forEach((k) => map.set(k, { i: 0, e: 0 }));
  for (const t of txs) {
    if (!inRange(t, range) || t.type === "transfer") continue;
    const k = gran === "day" ? t.date : monthKey(t.date);
    const b = map.get(k);
    if (!b) continue;
    if (t.type === "income") b.i += toCents(t.amount);
    else b.e += toCents(t.amount);
  }
  return keys.map((k) => {
    const b = map.get(k)!;
    return { key: k, income: fromCents(b.i), expense: fromCents(b.e), net: fromCents(b.i - b.e) };
  });
}

export interface BalancePoint {
  key: string;
  balance: number;
}

/** Evolución del dinero total disponible a lo largo del período (saldo al final de cada día/mes). */
export function balanceEvolution(
  accounts: Account[],
  txs: Transaction[],
  range: DateRange,
  gran = granularityFor(range)
): BalancePoint[] {
  let running = accounts.reduce((s, a) => s + toCents(a.initial_balance), 0);
  const sorted = [...txs].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  let idx = 0;
  // Todo lo anterior al período
  while (idx < sorted.length && sorted[idx].date < range.from) {
    running += effectOnTotal(sorted[idx]);
    idx++;
  }
  const points: BalancePoint[] = [];
  if (gran === "day") {
    for (const day of eachDay(range.from, range.to)) {
      while (idx < sorted.length && sorted[idx].date <= day) {
        running += effectOnTotal(sorted[idx]);
        idx++;
      }
      points.push({ key: day, balance: fromCents(running) });
    }
  } else {
    for (const m of eachMonth(range.from, range.to)) {
      let end = endOfMonth(m + "-01");
      if (end > range.to) end = range.to;
      while (idx < sorted.length && sorted[idx].date <= end) {
        running += effectOnTotal(sorted[idx]);
        idx++;
      }
      points.push({ key: m, balance: fromCents(running) });
    }
  }
  return points;
}

export interface CategorySlice {
  id: string;
  name: string;
  color: string;
  icon: string;
  value: number;
  percent: number;
  count: number;
}

/** Gastos (o ingresos) agrupados por categoría, de mayor a menor. */
export function byCategory(
  txs: Transaction[],
  categories: Category[],
  range: DateRange,
  type: "expense" | "income" = "expense"
): CategorySlice[] {
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const sums = new Map<string, { cents: number; count: number }>();
  let total = 0;
  for (const t of txs) {
    if (t.type !== type || !inRange(t, range)) continue;
    const id = t.category_id && catMap.has(t.category_id) ? t.category_id : "__none__";
    const cur = sums.get(id) ?? { cents: 0, count: 0 };
    cur.cents += toCents(t.amount);
    cur.count++;
    sums.set(id, cur);
    total += toCents(t.amount);
  }
  return [...sums.entries()]
    .map(([id, v]) => {
      const c = catMap.get(id);
      return {
        id,
        name: c?.name ?? "Sin categoría",
        color: c?.color ?? "#94a3b8",
        icon: c?.icon ?? "tag",
        value: fromCents(v.cents),
        percent: total > 0 ? (v.cents / total) * 100 : 0,
        count: v.count,
      };
    })
    .sort((a, b) => b.value - a.value);
}

export function topExpenses(txs: Transaction[], range: DateRange, limit = 5): Transaction[] {
  return txs
    .filter((t) => t.type === "expense" && inRange(t, range))
    .sort((a, b) => toCents(b.amount) - toCents(a.amount))
    .slice(0, limit);
}

/** Orden estándar: fecha descendente y luego fecha de carga. */
export function sortByDateDesc(txs: Transaction[]): Transaction[] {
  return [...txs].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return a.created_at < b.created_at ? 1 : -1;
  });
}

export function previousRange(range: DateRange): DateRange {
  const len = daysBetween(range.from, range.to);
  const to = addDays(range.from, -1);
  return { from: addDays(to, -len), to };
}
