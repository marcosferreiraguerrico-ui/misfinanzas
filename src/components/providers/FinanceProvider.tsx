"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase/client";
import type { Account, Category, CategoryType, Profile, Transaction, TransactionType } from "@/lib/types";
import { accountBalances, totalBalance } from "@/lib/calc";

export interface TransactionInput {
  type: TransactionType;
  amount: number;
  date: string;
  description: string;
  category_id: string | null;
  account_id: string;
  to_account_id: string | null;
}

export interface CategoryInput {
  name: string;
  icon: string;
  color: string;
  type: CategoryType;
}

interface FinanceContextValue {
  user: User | null;
  profile: Profile | null;
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  balances: Record<string, number>;
  total: number;
  loading: boolean;
  error: unknown;
  reload: () => Promise<void>;
  addTransaction: (input: TransactionInput, requestId: string) => Promise<void>;
  updateTransaction: (id: string, input: TransactionInput) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  updateAccounts: (changes: { id: string; name: string; initial_balance: number }[]) => Promise<void>;
  completeOnboarding: () => Promise<void>;
  addCategory: (input: CategoryInput) => Promise<Category>;
  updateCategory: (id: string, input: Omit<CategoryInput, "type">) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

const PAGE = 1000;

function normalizeTx(t: Transaction): Transaction {
  return { ...t, amount: Number(t.amount), description: t.description ?? "" };
}

function normalizeAccount(a: Account): Account {
  return { ...a, initial_balance: Number(a.initial_balance) };
}

/** Descarga todos los movimientos del usuario (paginando de a 1000). */
async function fetchAllTransactions(): Promise<Transaction[]> {
  const supabase = getSupabase();
  const all: Transaction[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("transactions")
      .select("*")
      .order("date", { ascending: false })
      .order("created_at", { ascending: false })
      .range(from, from + PAGE - 1);
    if (error) throw error;
    all.push(...(data as Transaction[]).map(normalizeTx));
    if (!data || data.length < PAGE) break;
  }
  return all;
}

export function FinanceProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const reloadTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadingRef = useRef(false);

  const load = useCallback(async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    const supabase = getSupabase();
    try {
      const {
        data: { user: u },
      } = await supabase.auth.getUser();
      setUser(u);
      if (!u) return;

      const fetchBase = () =>
        Promise.all([
          supabase.from("profiles").select("id, onboarded").eq("id", u.id).maybeSingle(),
          supabase.from("accounts").select("*").order("sort_order"),
          supabase.from("categories").select("*").order("name"),
        ]);

      let [p, a, c] = await fetchBase();
      if (a.error) throw a.error;

      // Usuario creado antes de ejecutar el esquema SQL: creamos sus cuentas y categorías.
      if (!a.data || a.data.length === 0 || !p.data) {
        const { error: rpcErr } = await supabase.rpc("initialize_my_data");
        if (rpcErr) throw rpcErr;
        [p, a, c] = await fetchBase();
        if (a.error) throw a.error;
      }
      if (p.error) throw p.error;
      if (c.error) throw c.error;

      const txs = await fetchAllTransactions();

      setProfile((p.data as Profile) ?? null);
      setAccounts((a.data as Account[]).map(normalizeAccount));
      setCategories(c.data as Category[]);
      setTransactions(txs);
      setError(null);
    } catch (e) {
      setError(e);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, []);

  const scheduleReload = useCallback(() => {
    if (reloadTimer.current) clearTimeout(reloadTimer.current);
    reloadTimer.current = setTimeout(() => void load(), 400);
  }, [load]);

  // Carga inicial + recarga al volver a la pestaña
  useEffect(() => {
    void load();
    const onFocus = () => scheduleReload();
    const onVisible = () => document.visibilityState === "visible" && scheduleReload();
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
      if (reloadTimer.current) clearTimeout(reloadTimer.current);
    };
  }, [load, scheduleReload]);

  // Tiempo real: si cargás un gasto en el celular, se ve en la computadora al instante
  useEffect(() => {
    if (!user) return;
    const supabase = getSupabase();
    const filter = `user_id=eq.${user.id}`;
    const channel = supabase
      .channel(`finanzas-${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "transactions", filter }, scheduleReload)
      .on("postgres_changes", { event: "*", schema: "public", table: "accounts", filter }, scheduleReload)
      .on("postgres_changes", { event: "*", schema: "public", table: "categories", filter }, scheduleReload)
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user, scheduleReload]);

  const requireUser = useCallback(() => {
    if (!user) throw new Error("Tu sesión expiró. Volvé a iniciar sesión.");
    return user;
  }, [user]);

  const addTransaction = useCallback(
    async (input: TransactionInput, requestId: string) => {
      const u = requireUser();
      const { data, error: err } = await getSupabase()
        .from("transactions")
        .insert({ ...input, user_id: u.id, client_request_id: requestId })
        .select()
        .single();
      if (err) {
        // Mismo formulario enviado dos veces: ya estaba guardado, no lo duplicamos.
        if (err.code === "23505") {
          await load();
          return;
        }
        throw err;
      }
      setTransactions((prev) => [normalizeTx(data as Transaction), ...prev.filter((t) => t.id !== data.id)]);
    },
    [requireUser, load]
  );

  const updateTransaction = useCallback(async (id: string, input: TransactionInput) => {
    const { data, error: err } = await getSupabase()
      .from("transactions")
      .update(input)
      .eq("id", id)
      .select()
      .single();
    if (err) throw err;
    setTransactions((prev) => prev.map((t) => (t.id === id ? normalizeTx(data as Transaction) : t)));
  }, []);

  const deleteTransaction = useCallback(async (id: string) => {
    const { error: err } = await getSupabase().from("transactions").delete().eq("id", id);
    if (err) throw err;
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const updateAccounts = useCallback(
    async (changes: { id: string; name: string; initial_balance: number }[]) => {
      const supabase = getSupabase();
      for (const ch of changes) {
        const { error: err } = await supabase
          .from("accounts")
          .update({ name: ch.name, initial_balance: ch.initial_balance })
          .eq("id", ch.id);
        if (err) throw err;
      }
      setAccounts((prev) =>
        prev.map((a) => {
          const ch = changes.find((c) => c.id === a.id);
          return ch ? { ...a, name: ch.name, initial_balance: ch.initial_balance } : a;
        })
      );
    },
    []
  );

  const completeOnboarding = useCallback(async () => {
    const u = requireUser();
    const { error: err } = await getSupabase().from("profiles").update({ onboarded: true }).eq("id", u.id);
    if (err) throw err;
    setProfile((p) => (p ? { ...p, onboarded: true } : { id: u.id, onboarded: true }));
  }, [requireUser]);

  const addCategory = useCallback(
    async (input: CategoryInput) => {
      const u = requireUser();
      const { data, error: err } = await getSupabase()
        .from("categories")
        .insert({ ...input, name: input.name.trim(), user_id: u.id })
        .select()
        .single();
      if (err) {
        if (err.code === "23505") throw new Error("Ya tenés una categoría con ese nombre.");
        throw err;
      }
      const cat = data as Category;
      setCategories((prev) => [...prev, cat].sort((a, b) => a.name.localeCompare(b.name, "es")));
      return cat;
    },
    [requireUser]
  );

  const updateCategory = useCallback(async (id: string, input: Omit<CategoryInput, "type">) => {
    const { data, error: err } = await getSupabase()
      .from("categories")
      .update({ ...input, name: input.name.trim() })
      .eq("id", id)
      .select()
      .single();
    if (err) {
      if (err.code === "23505") throw new Error("Ya tenés una categoría con ese nombre.");
      throw err;
    }
    setCategories((prev) => prev.map((c) => (c.id === id ? (data as Category) : c)));
  }, []);

  const deleteCategory = useCallback(async (id: string) => {
    const { error: err } = await getSupabase().from("categories").delete().eq("id", id);
    if (err) throw err;
    setCategories((prev) => prev.filter((c) => c.id !== id));
    setTransactions((prev) => prev.map((t) => (t.category_id === id ? { ...t, category_id: null } : t)));
  }, []);

  const signOut = useCallback(async () => {
    await getSupabase().auth.signOut();
    window.location.href = "/login";
  }, []);

  const balances = useMemo(() => accountBalances(accounts, transactions), [accounts, transactions]);
  const total = useMemo(() => totalBalance(accounts, transactions), [accounts, transactions]);

  const value: FinanceContextValue = {
    user,
    profile,
    accounts,
    categories,
    transactions,
    balances,
    total,
    loading,
    error,
    reload: load,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    updateAccounts,
    completeOnboarding,
    addCategory,
    updateCategory,
    deleteCategory,
    signOut,
  };

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error("useFinance debe usarse dentro de FinanceProvider");
  return ctx;
}
