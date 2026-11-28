import { addMonths, startOfMonth, startOfWeek, startOfYear, todayAR, endOfMonth } from "./dates";

export type PeriodKey = "today" | "week" | "month" | "3months" | "year" | "custom";

export interface DateRange {
  from: string;
  to: string;
}

export const PERIOD_OPTIONS: { key: PeriodKey; label: string }[] = [
  { key: "today", label: "Hoy" },
  { key: "week", label: "Esta semana" },
  { key: "month", label: "Este mes" },
  { key: "3months", label: "Últimos 3 meses" },
  { key: "year", label: "Este año" },
  { key: "custom", label: "Personalizado" },
];

export function rangeForPeriod(key: PeriodKey, custom?: DateRange): DateRange {
  const today = todayAR();
  switch (key) {
    case "today":
      return { from: today, to: today };
    case "week":
      return { from: startOfWeek(today), to: today };
    case "month":
      return { from: startOfMonth(today), to: endOfMonth(today) };
    case "3months":
      return { from: startOfMonth(addMonths(today, -2)), to: today };
    case "year":
      return { from: startOfYear(today), to: today };
    case "custom":
      if (custom && custom.from && custom.to) {
        return custom.from <= custom.to ? custom : { from: custom.to, to: custom.from };
      }
      return { from: startOfMonth(today), to: today };
  }
}
