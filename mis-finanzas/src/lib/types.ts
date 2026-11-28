export type AccountKind = "efectivo" | "mercadopago" | "banco";
export type TransactionType = "ingreso" | "gasto" | "transferencia";
export type CategoryType = "ingreso" | "gasto";

export interface Account {
  id: string;
  kind: AccountKind;
  name: string;
  initial_balance: number;
  position: number;
}

export interface Category {
  id: string;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  /** Fecha en formato YYYY-MM-DD */
  date: string;
  description: string;
  category_id: string | null;
  account_id: string;
  to_account_id: string | null;
  client_request_id: string;
  created_at: string;
  updated_at: string;
}

export interface TransactionInput {
  type: TransactionType;
  amount: number;
  date: string;
  description: string;
  category_id: string | null;
  account_id: string;
  to_account_id: string | null;
}
