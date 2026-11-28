"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import type { Account, Category, CategoryType, Transaction, TransactionInput } from "@/lib/types";
import { accountBalances, sortTransactions, totalBalance } from "@/lib/finance";
import { friendlyError } from "@/lib/errors";

const PAGE_SIZE = 1000;

interface FinanceContextValue {
  user: User | null;
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  balances: Record<string, number>;
  total: number;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  createTransaction: (input: TransactionInput, requestId: string) => Promise<void>;
  updateTransaction: (id: string, input: TransactionInput) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  updateAccount: (id: string, patch: { initial_balance?: number; name?: string }) => Promise<void>;
  createCategory: (c: { name: string; type: CategoryType; icon: string; color: string }) => Promise<Category>;
  updateCategory: (id: string, patch: { name?: string; icon?: string; color?: string }) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

function normalizeTx(row: Record<string, unknown>): Transaction {
  return {
    id: String(row.id),
    type: row.type as Transaction["type"],
    amount: Number(row.amount),
    date: String(row.date).slice(0, 10),
    description: (row.description as string) ?? "",
    category_id: (row.category_id as string) ?? null,
    account_id: String(row.account_id),
    to_account_id: (row.to_account_id as string) ?? null,
    client_request_id: String(row.client_request_id),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function normalizeAccount(row: Record<string, unknown>): Account {
  return {
    id: String(row.id),
    kind: row.kind as Account["kind"],
    name: String(row.name),
    initial_balance: Number(row.initial_balance),
    position: Number(row.position ?? 0),
  };
}

function normalizeCategory(row: Record<string, unknown>): Category {
  return {
    id: String(row.id),
    name: String(row.name),
    type: row.type as CategoryType,
    icon: String(row.icon),
    color: String(row.color),
  };
}

function sortCategories(list: Category[]): Category[] {
  return [...list].sort((a, b) => {
    // "Otros" siempre al final
    const ao = a.name.toLowerCase().startsWith("otros") ? 1 : 0;
    const bo = b.name.toLowerCase().startsWith("otros") ? 1 : 0;
    if (ao !== bo) return ao - bo;
    return a.name.localeCompare(b.name, "es");
  });
}

function txPayload(input: TransactionInput) {
  const isTransfer = input.type === "transferencia";
  return {
    type: input.type,
    amount: Math.round(input.amount * 100) / 100,
    date: input.date,
    description: input.description.trim().slice(0, 200),
    category_id: isTransfer ? null : input.category_id,
    account_id: input.account_id,
    to_account_id: isTransfer ? input.to_account_id : null,
  };
}

export function FinanceProvider({ children }: { children: ReactNode }) {
  const supabase = useMemo(() => createClient(), []);
  const [user, setUser] = useState<User | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const reloadTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadingRef = useRef(false);
  const pendingRef = useRef(false);

  const reload = useCallback(async (): Promise<void> => {
    if (loadingRef.current) {
      // Ya hay una carga en curso: la repetimos al terminar para no perder cambios
      pendingRef.current = true;
      return;
    }
    loadingRef.current = true;
    try {
      const { data: auth, error: authErr } = await supabase.auth.getUser();
      if (authErr || !auth.user) {
        setUser(null);
        window.location.href = "/login";
        return;
      }
      setUser(auth.user);

      // Crea los medios de pago y categorías iniciales si todavía no existen
      const setup = await supabase.rpc("ensure_user_setup");
      if (setup.error) throw setup.error;

      const [accRes, catRes] = await Promise.all([
        supabase.from("accounts").select("*").order("position"),
        supabase.from("categories").select("*"),
      ]);
      if (accRes.error) throw accRes.error;
      if (catRes.error) throw catRes.error;

      // Movimientos: se traen de a páginas de 1000 (límite de Supabase)
      const all: Transaction[] = [];
      for (let from = 0; ; from += PAGE_SIZE) {
        const { data, error: txErr } = await supabase
          .from("transactions")
          .select("*")
          .order("date", { ascending: false })
          .order("created_at", { ascending: false })
          .order("id", { ascending: true })
          .range(from, from + PAGE_SIZE - 1);
        if (txErr) throw txErr;
        const rows = (data ?? []) as Record<string, unknown>[];
        all.push(...rows.map(normalizeTx));
        if (rows.length < PAGE_SIZE) break;
      }

      setAccounts(((accRes.data ?? []) as Record<string, unknown>[]).map(normalizeAccount));
      setCategories(sortCategories(((catRes.data ?? []) as Record<string, unknown>[]).map(normalizeCategory)));
      setTransactions(sortTransactions(all));
      setError(null);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      loadingRef.current = false;
      setLoading(false);
      if (pendingRef.current) {
        pendingRef.current = false;
        setTimeout(() => void reloadRef.current(), 0);
      }
    }
  }, [supabase]);
  const reloadRef = useRef(reload);
  reloadRef.current = reload;

  const scheduleReload = useCallback(() => {
    if (reloadTimer.current) clearTimeout(reloadTimer.current);
    reloadTimer.current = setTimeout(() => {
      void reload();
    }, 500);
  }, [reload]);

  // Carga inicial
  useEffect(() => {
    void reload();
  }, [reload]);

  // Tiempo real: si cargás algo desde otro dispositivo, se actualiza solo
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`finanzas-${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "transactions", filter: `user_id=eq.${user.id}` }, scheduleReload)
      .on("postgres_changes", { event: "*", schema: "public", table: "accounts", filter: `user_id=eq.${user.id}` }, scheduleReload)
      .on("postgres_changes", { event: "*", schema: "public", table: "categories", filter: `user_id=eq.${user.id}` }, scheduleReload)
      .subscribe();

    const onVisible = () => {
      if (document.visibilityState === "visible") scheduleReload();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      void supabase.removeChannel(channel);
    };
  }, [supabase, user, scheduleReload]);

  // Si se cierra la sesión en otra pestaña
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") window.location.href = "/login";
    });
    return () => data.subscription.unsubscribe();
  }, [supabase]);

  const createTransaction = useCallback(
    async (input: TransactionInput, requestId: string) => {
      const { data, error: err } = await supabase
        .from("transactions")
        .insert({ ...txPayload(input), client_request_id: requestId })
        .select("*")
        .single();
      if (err) {
        // 23505 = ya existe un movimiento con este mismo envío -> fue un doble clic; no duplicamos
        if (err.code === "23505" && err.message.includes("transactions_request_unique")) {
          scheduleReload();
          return;
        }
        throw new Error(friendlyError(err));
      }
      const tx = normalizeTx(data as Record<string, unknown>);
      setTransactions((prev) =>
        prev.some((t) => t.id === tx.id) ? prev : sortTransactions([tx, ...prev])
      );
    },
    [supabase, scheduleReload]
  );

  const updateTransaction = useCallback(
    async (id: string, input: TransactionInput) => {
      const { data, error: err } = await supabase
        .from("transactions")
        .update(txPayload(input))
        .eq("id", id)
        .select("*")
        .single();
      if (err) throw new Error(friendlyError(err));
      const tx = normalizeTx(data as Record<string, unknown>);
      setTransactions((prev) => sortTransactions(prev.map((t) => (t.id === id ? tx : t))));
    },
    [supabase]
  );

  const deleteTransaction = useCallback(
    async (id: string) => {
      const { error: err } = await supabase.from("transactions").delete().eq("id", id);
      if (err) throw new Error(friendlyError(err));
      setTransactions((prev) => prev.filter((t) => t.id !== id));
    },
    [supabase]
  );

  const updateAccount = useCallback(
    async (id: string, patch: { initial_balance?: number; name?: string }) => {
      const { data, error: err } = await supabase.from("accounts").update(patch).eq("id", id).select("*").single();
      if (err) throw new Error(friendlyError(err));
      const acc = normalizeAccount(data as Record<string, unknown>);
      setAccounts((prev) => prev.map((a) => (a.id === id ? acc : a)));
    },
    [supabase]
  );

  const createCategory = useCallback(
    async (c: { name: string; type: CategoryType; icon: string; color: string }) => {
      const { data, error: err } = await supabase
        .from("categories")
        .insert({ ...c, name: c.name.trim() })
        .select("*")
        .single();
      if (err) throw new Error(friendlyError(err));
      const cat = normalizeCategory(data as Record<string, unknown>);
      setCategories((prev) => sortCategories([...prev, cat]));
      return cat;
    },
    [supabase]
  );

  const updateCategory = useCallback(
    async (id: string, patch: { name?: string; icon?: string; color?: string }) => {
      const clean = { ...patch, ...(patch.name !== undefined ? { name: patch.name.trim() } : {}) };
      const { data, error: err } = await supabase.from("categories").update(clean).eq("id", id).select("*").single();
      if (err) throw new Error(friendlyError(err));
      const cat = normalizeCategory(data as Record<string, unknown>);
      setCategories((prev) => sortCategories(prev.map((x) => (x.id === id ? cat : x))));
    },
    [supabase]
  );

  const deleteCategory = useCallback(
    async (id: string) => {
      const { error: err } = await supabase.from("categories").delete().eq("id", id);
      if (err) throw new Error(friendlyError(err));
      setCategories((prev) => prev.filter((c) => c.id !== id));
    },
    [supabase]
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }, [supabase]);

  const balances = useMemo(() => accountBalances(accounts, transactions), [accounts, transactions]);
  const total = useMemo(() => totalBalance(accounts, transactions), [accounts, transactions]);

  const value: FinanceContextValue = {
    user,
    accounts,
    categories,
    transactions,
    balances,
    total,
    loading,
    error,
    reload,
    createTransaction,
    updateTransaction,
    deleteTransaction,
    updateAccount,
    createCategory,
    updateCategory,
    deleteCategory,
    signOut,
  };

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error("useFinance debe usarse dentro de FinanceProvider");
  return ctx;
}
