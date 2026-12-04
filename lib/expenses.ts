export type ExpenseCategory =
  | "Alimentação"
  | "Moradia"
  | "Transporte"
  | "Saúde"
  | "Educação"
  | "Lazer"
  | "Assinaturas"
  | "Compras"
  | "Contas"
  | "Outros";

export interface Expense {
  id: string;
  user_id: string;
  amount: number;
  description: string;
  category: ExpenseCategory;
  date: string;
  location?: string;
  created_at: string;
  updated_at: string;
}

export interface ExpenseSummary {
  todayTotal: number;
  monthTotal: number;
  dailyAverage: number;
  topCategory: {
    category: ExpenseCategory;
    amount: number;
  } | null;
}

export interface ExpensesByCategory {
  category: ExpenseCategory;
  total: number;
  count: number;
}
