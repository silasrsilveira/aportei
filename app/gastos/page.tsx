"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getSupabaseClient } from "@/lib/supabase/client";
import { AddExpenseModal } from "@/app/components/add-expense-modal";
import type {
  Expense,
  ExpenseCategory,
  ExpenseSummary,
  ExpensesByCategory,
} from "@/lib/expenses";

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [summary, setSummary] = useState<ExpenseSummary>({
    todayTotal: 0,
    monthTotal: 0,
    dailyAverage: 0,
    topCategory: null,
  });
  const [byCategory, setByCategory] = useState<ExpensesByCategory[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [filterMonth, setFilterMonth] = useState("");
  const [filterCategory, setFilterCategory] = useState<ExpenseCategory | "">("");
  const [searchQuery, setSearchQuery] = useState("");
  const [user, setUser] = useState<string | null>(null);

  const supabase = getSupabaseClient();

  // Initialize default month on mount
  useEffect(() => {
    setFilterMonth(new Date().toISOString().slice(0, 7));
  }, []);

  // Load user
  useEffect(() => {
    const loadUser = async () => {
      const { data } = await supabase.auth.getUser();
      if (data?.user) {
        setUser(data.user.id);
      }
    };
    loadUser();
  }, []);

  // Load expenses
  useEffect(() => {
    if (!user) return;
    loadExpenses();
  }, [user, filterMonth, filterCategory, searchQuery]);

  const loadExpenses = async () => {
    if (!user) return;
    setIsLoading(true);

    try {
      // For now, we'll simulate empty data since Supabase table doesn't exist yet
      // In production, this would query the expenses table
      setExpenses([]);
      setSummary({
        todayTotal: 0,
        monthTotal: 0,
        dailyAverage: 0,
        topCategory: null,
      });
      setByCategory([]);
    } catch (error) {
      console.error("Erro ao carregar gastos:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddExpense = async (expense: {
    amount: number;
    description: string;
    category: ExpenseCategory;
    date: string;
    location?: string;
  }) => {
    if (!user) return;

    try {
      // For now, just simulate adding to local state
      // In production, this would insert into Supabase
      const newExpense: Expense = {
        id: Date.now().toString(),
        user_id: user,
        amount: expense.amount,
        description: expense.description,
        category: expense.category,
        date: expense.date,
        location: expense.location,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      setExpenses([newExpense, ...expenses]);
      await loadExpenses();
    } catch (error) {
      throw error instanceof Error
        ? error
        : new Error("Erro ao salvar gasto");
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (!confirm("Deseja excluir este gasto?")) return;

    try {
      setExpenses(expenses.filter((e) => e.id !== id));
      await loadExpenses();
    } catch (error) {
      console.error("Erro ao excluir gasto:", error);
      await loadExpenses();
    }
  };

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        <p className="text-gray-600">Você precisa estar autenticado.</p>
        <Link href="/login" className="text-blue-600 hover:underline">
          Faça login
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 py-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Meus Gastos</h1>
          <p className="text-sm text-gray-600">
            Acompanhe seus gastos diários
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="rounded-lg bg-green-600 px-6 py-3 font-medium text-white hover:bg-green-700"
        >
          + Registrar Gasto
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard
          title="Gastos Hoje"
          value={`R$ ${summary.todayTotal.toFixed(2)}`}
          color="blue"
        />
        <SummaryCard
          title="Gastos Este Mês"
          value={`R$ ${summary.monthTotal.toFixed(2)}`}
          color="green"
        />
        <SummaryCard
          title="Média Diária"
          value={`R$ ${summary.dailyAverage.toFixed(2)}`}
          color="purple"
        />
        <SummaryCard
          title="Maior Categoria"
          value={
            summary.topCategory
              ? summary.topCategory.category
              : "N/A"
          }
          subtitle={
            summary.topCategory
              ? `R$ ${summary.topCategory.amount.toFixed(2)}`
              : ""
          }
          color="orange"
        />
      </div>

      {/* Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Filters */}
          <div className="flex flex-col gap-4 rounded-lg border border-gray-200 bg-white p-4 md:flex-row">
            <div className="flex-1">
              <input
                type="text"
                placeholder="Buscar por descrição..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-green-600 focus:outline-none"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="month"
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
                className="rounded-lg border border-gray-300 px-3 py-2 focus:border-green-600 focus:outline-none"
              />
              <select
                value={filterCategory}
                onChange={(e) =>
                  setFilterCategory(e.target.value as ExpenseCategory | "")
                }
                className="rounded-lg border border-gray-300 px-3 py-2 focus:border-green-600 focus:outline-none"
              >
                <option value="">Todas as categorias</option>
                <option value="Alimentação">Alimentação</option>
                <option value="Moradia">Moradia</option>
                <option value="Transporte">Transporte</option>
                <option value="Saúde">Saúde</option>
                <option value="Educação">Educação</option>
                <option value="Lazer">Lazer</option>
                <option value="Assinaturas">Assinaturas</option>
                <option value="Compras">Compras</option>
                <option value="Contas">Contas</option>
                <option value="Outros">Outros</option>
              </select>
            </div>
          </div>

          {/* Recent Expenses */}
          <div className="rounded-lg border border-gray-200 bg-white p-4">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              Lançamentos Recentes
            </h2>
            {isLoading ? (
              <div className="text-center text-gray-500">Carregando...</div>
            ) : expenses.length === 0 ? (
              <div className="text-center text-gray-500">
                Nenhum gasto registrado
              </div>
            ) : (
              <div className="space-y-2">
                {expenses.map((expense) => (
                  <ExpenseRow
                    key={expense.id}
                    expense={expense}
                    onDelete={handleDeleteExpense}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* By Category */}
          <div className="rounded-lg border border-gray-200 bg-white p-4">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              Gastos por Categoria
            </h2>
            {byCategory.length === 0 ? (
              <div className="text-center text-sm text-gray-500">
                Sem dados
              </div>
            ) : (
              <div className="space-y-3">
                {byCategory.map((item) => (
                  <div key={item.category} className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-700">
                        {item.category}
                      </p>
                      <p className="text-xs text-gray-500">{item.count} gastos</p>
                    </div>
                    <p className="font-semibold text-gray-900">
                      R$ {item.total.toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal */}
      <AddExpenseModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleAddExpense}
      />
    </div>
  );
}

function SummaryCard({
  title,
  value,
  subtitle,
  color,
}: {
  title: string;
  value: string;
  subtitle?: string;
  color: "blue" | "green" | "purple" | "orange";
}) {
  const colorClasses = {
    blue: "bg-blue-50 text-blue-700",
    green: "bg-green-50 text-green-700",
    purple: "bg-purple-50 text-purple-700",
    orange: "bg-orange-50 text-orange-700",
  };

  return (
    <div className={`rounded-lg ${colorClasses[color]} p-4`}>
      <p className="text-sm font-medium opacity-75">{title}</p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
      {subtitle && <p className="mt-1 text-xs opacity-75">{subtitle}</p>}
    </div>
  );
}

function ExpenseRow({
  expense,
  onDelete,
}: {
  expense: Expense;
  onDelete: (id: string) => void;
}) {
  const date = new Date(expense.date).toLocaleDateString("pt-BR", {
    month: "short",
    day: "numeric",
  });

  return (
    <div className="flex items-center justify-between gap-3 border-b border-gray-100 py-3 last:border-b-0">
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <div>
            <p className="font-medium text-gray-900">{expense.description}</p>
            {expense.location && (
              <p className="text-xs text-gray-500">{expense.location}</p>
            )}
            <div className="flex gap-2 text-xs text-gray-500">
              <span>{date}</span>
              <span>•</span>
              <span>{expense.category}</span>
            </div>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <p className="whitespace-nowrap font-semibold text-gray-900">
          R$ {expense.amount.toFixed(2)}
        </p>
        <button
          onClick={() => onDelete(expense.id)}
          className="text-gray-400 hover:text-red-600"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
