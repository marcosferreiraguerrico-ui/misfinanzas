export type AccountKind = "cash" | "mercadopago" | "bank";
export type TransactionType = "income" | "expense" | "transfer";
export type CategoryType = "income" | "expense";

export interface Account {
  id: string;
  user_id: string;
  kind: AccountKind;
  name: string;
  initial_balance: number;
  sort_order: number;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  icon: string;
  color: string;
  type: CategoryType;
}

export interface Transaction {
  id: string;
  user_id: string;
  type: TransactionType;
  amount: number;
  /** Fecha en formato AAAA-MM-DD (fecha local de Argentina) */
  date: string;
  description: string;
  category_id: string | null;
  account_id: string;
  to_account_id: string | null;
  client_request_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  onboarded: boolean;
}

export const TYPE_LABELS: Record<TransactionType, string> = {
  income: "Ingreso",
  expense: "Gasto",
  transfer: "Transferencia",
};
