"use client";

import { useFinance } from "@/components/providers/FinanceProvider";
import { AccountIcon, ACCOUNT_COLORS } from "@/lib/icons";
import { formatARS } from "@/lib/format";

export function AccountBalances() {
  const { accounts, balances, total } = useFinance();
  return (
    <ul className="space-y-3">
      {accounts.map((a) => {
        const bal = balances[a.id] ?? 0;
        const pct = total > 0 && bal > 0 ? (bal / total) * 100 : 0;
        return (
          <li key={a.id}>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ backgroundColor: ACCOUNT_COLORS[a.kind] + "1a", color: ACCOUNT_COLORS[a.kind] }}>
                <AccountIcon kind={a.kind} className="h-5 w-5" />
              </span>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-700">{a.name}</span>
                  <span className={`text-sm font-semibold tabular-nums ${bal < 0 ? "text-expense-600" : "text-slate-900"}`}>{formatARS(bal)}</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: ACCOUNT_COLORS[a.kind] }} />
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
