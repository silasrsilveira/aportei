"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import {
  allocationClassKeys,
  calcularDistribuicaoAporte,
  calcularDistribuicaoPorAtivo,
  defaultAllocationGoals,
  getAllocationGoalTotal,
  type AllocationClass,
  type AllocationValues,
} from "@/lib/allocation-planner";
import {
  readLegacyAllocationGoals,
  removeLegacyAllocationGoals,
  removeLegacyLatestPlan,
} from "@/lib/allocation-planner-storage";
import {
  isExactTickerNotFoundError,
  matchesMarketTicker,
  normalizeMarketNumber,
  parseMarketFundamentals,
  type MarketFundamentals,
  type MarketQuoteResult,
} from "@/lib/market-data";
import { getSupabaseClient } from "@/lib/supabase/client";
import { LegalUpdateModal } from "./legal-update-modal";
import { checkLegalAcceptances, syncLegalAcceptancesAfterLogin } from "@/lib/legal/acceptance";
import { PlanBadge } from "./plan-badge";
import { usePlan, type UserPlan } from "@/app/providers/plan-provider";
import { validateAssetAddition } from "@/lib/plan-validation";
import { hasFeature, type PlanType } from "@/lib/plans";
import { UpgradePrompt } from "./upgrade-prompt";

type IconName =
  | "overview"
  | "wallet"
  | "assets"
  | "income"
  | "plan"
  | "goals"
  | "reports"
  | "settings"
  | "plus"
  | "arrow"
  | "calendar"
  | "bell"
  | "chevron"
  | "close"
  | "check"
  | "expenses";

function Icon({
  name,
  size = 20,
}: {
  name: IconName;
  size?: number;
}) {
  const paths: Record<IconName, ReactNode> = {
    overview: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="5" rx="1.5" />
        <rect x="14" y="12" width="7" height="9" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
      </>
    ),
    wallet: (
      <>
        <rect x="3" y="5" width="18" height="15" rx="2.5" />
        <path d="M3 9h18M16 15h.01M7 5V3h11" />
      </>
    ),
    assets: (
      <>
        <path d="M4 19V9m5 10V5m5 14v-7m5 7V3" />
        <path d="M2 19h20" />
      </>
    ),
    income: (
      <>
        <path d="M12 3v18m5-13c0-1.7-1.8-3-5-3s-5 1.3-5 3 1.6 2.7 5 3 5 1.3 5 3-1.8 3-5 3-5-1.3-5-3" />
      </>
    ),
    plan: (
      <>
        <path d="M12 8v8m-4-4h8" />
        <circle cx="12" cy="12" r="9" />
      </>
    ),
    goals: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1" />
      </>
    ),
    reports: (
      <>
        <path d="M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
        <path d="M14 3v5h5M9 13h6m-6 4h6" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="m19.4 15 .1.1 1.2.9-1.2 2.1-1.4-.5a8 8 0 0 1-1.7 1l-.2 1.5h-2.4l-.3-1.5a8 8 0 0 1-1.7-1l-1.4.5-1.2-2.1 1.2-.9a7 7 0 0 1 0-2l-1.2-.9 1.2-2.1 1.4.5a8 8 0 0 1 1.7-1l.3-1.5h2.4l.2 1.5a8 8 0 0 1 1.7 1l1.4-.5 1.2 2.1-1.2.9a7 7 0 0 1-.1 2Z" />
      </>
    ),
    plus: <path d="M12 5v14m-7-7h14" />,
    arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
      </>
    ),
    bell: (
      <>
        <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4" />
      </>
    ),
    chevron: <path d="m9 18 6-6-6-6" />,
    close: <path d="m18 6-12 12M6 6l12 12" />,
    check: <path d="m5 12 4 4L19 6" />,
    expenses: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M7 8h10M7 12h10M7 16h7" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

const navigation: { label: string; icon: IconName; href: string; section: string }[] = [
  // VISÃO GERAL
  { label: "Dashboard", icon: "overview", href: "/dashboard", section: "VISÃO GERAL" },
  // PATRIMÔNIO
  { label: "Minha Carteira", icon: "wallet", href: "/carteira", section: "PATRIMÔNIO" },
  { label: "Planejar Aporte", icon: "plan", href: "/planejar-aporte", section: "PATRIMÔNIO" },
  { label: "Metas", icon: "goals", href: "#goals", section: "PATRIMÔNIO" },
  { label: "Proventos", icon: "income", href: "#income", section: "PATRIMÔNIO" },
  // FINANÇAS
  { label: "Meus Gastos", icon: "expenses", href: "/gastos", section: "FINANÇAS" },
  // ANÁLISES
  { label: "Ativos", icon: "assets", href: "#assets", section: "ANÁLISES" },
  { label: "Relatórios", icon: "reports", href: "#reports", section: "ANÁLISES" },
  // CONTA
  { label: "Configurações", icon: "settings", href: "#settings", section: "CONTA" },
];

type AssetClass = "Ação" | "FII" | "ETF" | "Renda Fixa";
type MovementType = "compra" | "venda";

type PortfolioAsset = {
  ticker: string;
  name: string;
  assetClass: AssetClass;
  quantity: number;
  average: number;
  price: number | null;
};

type DisplayAsset = PortfolioAsset & {
  fundamentals?: MarketFundamentals;
  referenceDate: string | null;
  quoteError: string | null;
  quoteLoading: boolean;
};

const initialAssets: PortfolioAsset[] = [
  { ticker: "PETR4", name: "Petrobras", assetClass: "Ação", quantity: 120, average: 34.8, price: 38.42 },
  { ticker: "BBAS3", name: "Banco do Brasil", assetClass: "Ação", quantity: 200, average: 25.1, price: 28.76 },
  { ticker: "WEGE3", name: "WEG", assetClass: "Ação", quantity: 80, average: 36.4, price: 42.15 },
  { ticker: "ITSA4", name: "Itaúsa", assetClass: "Ação", quantity: 350, average: 9.85, price: 10.92 },
  { ticker: "HGLG11", name: "CSHG Logística", assetClass: "FII", quantity: 24, average: 158.2, price: 164.9 },
  { ticker: "MXRF11", name: "Maxi Renda", assetClass: "FII", quantity: 410, average: 10.12, price: 10.38 },
];

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function formatCurrency(value: number) {
  return Number.isFinite(value) ? currencyFormatter.format(value) : "—";
}

function formatSignedCurrency(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "—";
  return `${value >= 0 ? "+" : "−"}${formatCurrency(Math.abs(value))}`;
}

function formatQuantity(value: number) {
  return Number.isFinite(value)
    ? new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 8 }).format(value)
    : "—";
}

function formatPercentage(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "—";
  const formatted = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
  return `${value > 0 ? "+" : ""}${formatted}%`;
}

function formatSharePercentage(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "—";
  return `${new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 2,
  }).format(value)}%`;
}

function parseBrlAmount(value: string) {
  const normalized = value.trim().replace(/R\$/gi, "").replace(/\s/g, "");
  if (!normalized || !/^[\d.,]+$/.test(normalized)) return null;

  const parsedValue = normalized.includes(",")
    ? Number(normalized.replace(/\./g, "").replace(",", "."))
    : /^\d{1,3}(\.\d{3})+$/.test(normalized)
      ? Number(normalized.replace(/\./g, ""))
      : Number(normalized);
  return Number.isFinite(parsedValue) && parsedValue >= 0 ? parsedValue : null;
}

function formatBrlDraft(value: string) {
  const normalized = value.trim().replace(/R\$/gi, "").replace(/\s/g, "");
  if (!normalized) return "";

  const formatInteger = (digits: string) =>
    digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const commaIndex = normalized.indexOf(",");
  if (commaIndex >= 0) {
    const integerDigits = normalized
      .slice(0, commaIndex)
      .replace(/\D/g, "");
    const decimalDigits = normalized
      .slice(commaIndex + 1)
      .replace(/\D/g, "")
      .slice(0, 2);
    return `${formatInteger(integerDigits || "0")},${decimalDigits}`;
  }

  const dotDecimalMatch = /^(\d+)\.(\d{1,2})$/.exec(normalized);
  if (dotDecimalMatch && !/^\d{1,3}(\.\d{3})+$/.test(normalized)) {
    return `${formatInteger(dotDecimalMatch[1])},${dotDecimalMatch[2]}`;
  }

  const integerDigits = normalized.replace(/\D/g, "");
  return `${formatInteger(integerDigits)},00`;
}

function handleBrlInputChange(
  event: ChangeEvent<HTMLInputElement>,
  onChange: (value: string) => void,
) {
  const input = event.currentTarget;
  const rawValue = input.value;
  const selectionStart = input.selectionStart ?? rawValue.length;
  const rawCommaIndex = rawValue.indexOf(",");
  const dotDecimalMatch = /^(\d+)\.(\d{1,2})$/.exec(rawValue);
  const usesDotAsDecimal =
    rawCommaIndex < 0 &&
    dotDecimalMatch !== null &&
    !/^\d{1,3}(\.\d{3})+$/.test(rawValue);
  const decimalMode =
    (rawCommaIndex >= 0 && selectionStart > rawCommaIndex) ||
    (usesDotAsDecimal && selectionStart > rawValue.indexOf("."));
  const digitsBeforeCaret = rawValue
    .slice(0, selectionStart)
    .replace(/\D/g, "").length;
  const integerDigitsBeforeCaret =
    rawCommaIndex >= 0 && selectionStart > rawCommaIndex
      ? rawValue.slice(0, rawCommaIndex).replace(/\D/g, "").length
      : usesDotAsDecimal && selectionStart > rawValue.indexOf(".")
        ? dotDecimalMatch?.[1].length ?? digitsBeforeCaret
        : digitsBeforeCaret;
  const decimalDigitsBeforeCaret =
    rawCommaIndex >= 0 && selectionStart > rawCommaIndex
      ? rawValue.slice(rawCommaIndex + 1, selectionStart).replace(/\D/g, "").length
      : usesDotAsDecimal && selectionStart > rawValue.indexOf(".")
        ? rawValue.slice(rawValue.indexOf(".") + 1, selectionStart).replace(/\D/g, "").length
        : 0;
  const formattedValue = formatBrlDraft(rawValue);

  onChange(formattedValue);
  window.requestAnimationFrame(() => {
    let position = 0;
    let digitsSeen = 0;
    const formattedCommaIndex = formattedValue.indexOf(",");
    const integerEnd = formattedCommaIndex >= 0
      ? formattedCommaIndex
      : formattedValue.length;
    const targetDigits = decimalMode
      ? integerDigitsBeforeCaret + decimalDigitsBeforeCaret
      : integerDigitsBeforeCaret;
    while (
      position < formattedValue.length &&
      digitsSeen < targetDigits &&
      (decimalMode || position < integerEnd)
    ) {
      if (/\d/.test(formattedValue[position])) digitsSeen += 1;
      position += 1;
    }
    if (decimalMode && formattedCommaIndex >= 0) {
      position = Math.max(position, formattedCommaIndex + 1);
    }
    input.setSelectionRange(position, position);
  });
}

function toCurrencyCents(value: number) {
  return Math.round((value + Number.EPSILON) * 100);
}

function formatAmountInput(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatPercentagePoints(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "—";
  const formatted = new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 2,
  }).format(Math.abs(value));
  return `${value > 0 ? "+" : value < 0 ? "−" : ""}${formatted} p.p.`;
}

function calculateAssetValuation(asset: DisplayAsset, portfolioValue = 0) {
  const costValue = Number.isFinite(asset.quantity * asset.average)
    ? asset.quantity * asset.average
    : null;
  const marketValue =
    asset.price !== null &&
    Number.isFinite(asset.price) &&
    Number.isFinite(asset.quantity * asset.price)
      ? asset.quantity * asset.price
      : null;
  const performance =
    asset.price !== null &&
    Number.isFinite(asset.price) &&
    Number.isFinite(asset.average) &&
    asset.average > 0
      ? ((asset.price - asset.average) / asset.average) * 100
      : null;
  const unrealizedResult =
    marketValue !== null && costValue !== null
      ? marketValue - costValue
      : null;
  const weight =
    marketValue !== null && portfolioValue > 0
      ? (marketValue / portfolioValue) * 100
      : null;

  return { costValue, marketValue, performance, unrealizedResult, weight };
}

function formatReferenceDate(value: string | null) {
  if (!value) return null;
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (dateOnly) {
    const [, year, month, day] = dateOnly;
    const date = new Date(Number(year), Number(month) - 1, Number(day));
    if (
      date.getFullYear() !== Number(year) ||
      date.getMonth() !== Number(month) - 1 ||
      date.getDate() !== Number(day)
    ) {
      return null;
    }
    return date.toLocaleDateString("pt-BR");
  }

  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleDateString("pt-BR") : null;
}

function formatCompactCurrency(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatRatio(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatIndicatorPercentage(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "—";
  return `${new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)}%`;
}

async function fetchMarketQuote(ticker: string): Promise<MarketQuoteResult> {
  try {
    const response = await fetch(
      `/api/market/fundamentals/${encodeURIComponent(ticker)}`,
      { headers: { Accept: "application/json" } },
    );

    if (response.status === 404) {
      let payload: unknown = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }
      if (isExactTickerNotFoundError(payload)) {
        return {
          status: "error",
          reason: "ticker-mismatch",
          message: "Ticker não encontrado exatamente. Confira o código informado.",
        };
      }
      return {
        status: "error",
        reason: "not-found",
        message: "Ativo não encontrado",
      };
    }
    if (response.status === 429) {
      return {
        status: "error",
        reason: "rate-limit",
        message: "Limite diário de consultas atingido",
      };
    }
    if (!response.ok) {
      return {
        status: "error",
        reason: "unavailable",
        message: "Cotação temporariamente indisponível",
      };
    }

    const payload: unknown = await response.json();
    if (!matchesMarketTicker(payload, ticker)) {
      return {
        status: "error",
        reason: "ticker-mismatch",
        message: "Ticker não encontrado exatamente. Confira o código informado.",
      };
    }
    const data = parseMarketFundamentals(payload);
    if (!data) {
      return {
        status: "error",
        reason: "unavailable",
        message: "Cotação temporariamente indisponível",
      };
    }
    return { status: "available", data };
  } catch {
    return {
      status: "error",
      reason: "unavailable",
      message: "Cotação temporariamente indisponível",
    };
  }
}

function normalizeTicker(value: string) {
  return value.trim().toUpperCase();
}

function isValidTicker(value: string) {
  return /^[A-Z0-9]{1,12}$/.test(value);
}

function parseNumericInput(value: string) {
  const normalized = value.trim().replace(/\s/g, "");
  if (!normalized) return Number.NaN;

  const decimalValue = normalized.includes(",")
    ? normalized.replace(/\./g, "").replace(",", ".")
    : normalized;
  return Number(decimalValue);
}

function getToday() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isValidOperationDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [, year, month, day] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  return (
    date.getUTCFullYear() === Number(year) &&
    date.getUTCMonth() === Number(month) - 1 &&
    date.getUTCDate() === Number(day)
  );
}

function isAssetClass(value: unknown): value is AssetClass {
  return value === "Ação" || value === "FII" || value === "ETF" || value === "Renda Fixa";
}

type DatabaseAssetClass = "acao" | "fii" | "etf" | "renda_fixa";

type SupabaseMovementRow = {
  id: string;
  user_id: string;
  carteira_id: string;
  tipo: MovementType;
  classe: DatabaseAssetClass;
  ticker: string;
  data_operacao: string;
  quantidade: number | string;
  preco_unitario: number | string;
  taxas: number | string;
  corretora: string | null;
  created_at: string;
};

const databaseAssetClassByUi: Record<AssetClass, DatabaseAssetClass> = {
  "Ação": "acao",
  FII: "fii",
  ETF: "etf",
  "Renda Fixa": "renda_fixa",
};

function mapDatabaseAssetClass(value: DatabaseAssetClass): AssetClass {
  switch (value) {
    case "acao":
      return "Ação";
    case "fii":
      return "FII";
    case "etf":
      return "ETF";
    case "renda_fixa":
      return "Renda Fixa";
  }
}

function mapDatabaseMovement(row: SupabaseMovementRow): InvestmentMovement {
  const quantity = Number(row.quantidade);
  const unitPrice = Number(row.preco_unitario);
  const fees = Number(row.taxas);

  if (
    !Number.isFinite(quantity) ||
    !Number.isFinite(unitPrice) ||
    !Number.isFinite(fees)
  ) {
    throw new Error("Os dados de movimentação retornados são inválidos.");
  }

  const grossValue = quantity * unitPrice;
  return {
    id: row.id,
    type: row.tipo,
    assetClass: mapDatabaseAssetClass(row.classe),
    ticker: row.ticker,
    date: row.data_operacao,
    quantity,
    unitPrice,
    fees,
    broker: row.corretora ?? "",
    totalValue: row.tipo === "compra" ? grossValue + fees : grossValue - fees,
    createdAt: row.created_at,
  };
}

async function fetchMovements(
  userId: string,
  walletId: string,
): Promise<InvestmentMovement[]> {
  const { data, error } = await getSupabaseClient()
    .from("movimentacoes")
    .select(
      "id,user_id,carteira_id,tipo,classe,ticker,data_operacao,quantidade,preco_unitario,taxas,corretora,created_at",
    )
    .eq("user_id", userId)
    .eq("carteira_id", walletId)
    .order("data_operacao", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) throw error;
  return (data as SupabaseMovementRow[]).map(mapDatabaseMovement);
}

function applyInvestmentToPortfolio(
  portfolio: PortfolioAsset[],
  investment: InvestmentDetails,
): { portfolio: PortfolioAsset[]; error: string | null } {
  const existingAsset = portfolio.find((asset) => asset.ticker === investment.ticker);

  if (investment.type === "venda") {
    const availableQuantity = existingAsset?.quantity ?? 0;
    if (!existingAsset || investment.quantity > availableQuantity + Number.EPSILON) {
      return {
        portfolio,
        error: `Você possui apenas ${formatQuantity(availableQuantity)} unidades deste ativo.`,
      };
    }

    const remainingQuantity = existingAsset.quantity - investment.quantity;
    return {
      portfolio:
        remainingQuantity <= Number.EPSILON
          ? portfolio.filter((asset) => asset.ticker !== investment.ticker)
          : portfolio.map((asset) =>
              asset.ticker === investment.ticker
                ? { ...asset, quantity: remainingQuantity }
                : asset,
            ),
      error: null,
    };
  }

  if (!existingAsset) {
    return {
      portfolio: [
        ...portfolio,
        {
          ticker: investment.ticker,
          name: "",
          assetClass: investment.assetClass,
          quantity: investment.quantity,
          average: investment.unitPrice,
          price: null,
        },
      ],
      error: null,
    };
  }

  const totalQuantity = existingAsset.quantity + investment.quantity;
  const weightedAverage =
    (existingAsset.quantity * existingAsset.average +
      investment.quantity * investment.unitPrice) /
    totalQuantity;

  return {
    portfolio: portfolio.map((asset) =>
      asset.ticker === investment.ticker
        ? { ...asset, quantity: totalQuantity, average: weightedAverage }
        : asset,
    ),
    error: null,
  };
}

function recalculatePortfolio(movements: InvestmentMovement[]) {
  let portfolio: PortfolioAsset[] = [];
  const chronologicalMovements = [...movements].sort((a, b) =>
    a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt),
  );

  for (const movement of chronologicalMovements) {
    const result = applyInvestmentToPortfolio(portfolio, movement);
    if (result.error) {
      return { portfolio, error: result.error };
    }
    portfolio = result.portfolio;
  }

  return { portfolio, error: null };
}

const allocation = [
  { label: "Ações", value: "40%", color: "var(--green-600)", width: "40%" },
  { label: "FIIs", value: "30%", color: "var(--mint-500)", width: "30%" },
  { label: "Renda Fixa", value: "20%", color: "var(--gold-400)", width: "20%" },
  { label: "ETFs", value: "10%", color: "var(--blue-400)", width: "10%" },
];

function Brand() {
  return (
    <Link className="brand" href="/dashboard" aria-label="APORTEI, início">
      <span className="brand-mark" aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
      <span className="brand-name">aportei<span>.</span></span>
    </Link>
  );
}

function Sidebar({
  userName,
  userInitials,
  activeHref,
}: {
  userName: string;
  userInitials: string;
  activeHref: string;
}) {
  // Group items by section
  const sections: Record<string, typeof navigation> = {};
  navigation.forEach((item) => {
    if (!sections[item.section]) {
      sections[item.section] = [];
    }
    sections[item.section].push(item);
  });

  return (
    <>
      <aside className="sidebar">
        <Brand />
        {Object.entries(sections).map(([section, items]) => (
          <div key={section}>
            <div className="nav-caption">{section}</div>
            <nav className="navigation" aria-label={`Menu ${section}`}>
              {items.map((item) => (
                <Link
                  className={`nav-link${item.href === activeHref ? " active" : ""}`}
                  href={item.href}
                  key={item.label}
                  aria-current={item.href === activeHref ? "page" : undefined}
                >
                  <Icon name={item.icon} size={19} />
                  <span>{item.label}</span>
                </Link>
              ))}
            </nav>
          </div>
        ))}
        <div className="sidebar-bottom">
          <div className="help-card">
            <span className="help-icon">?</span>
            <div>
              <strong>Precisa de ajuda?</strong>
              <span>Acesse nossa central</span>
            </div>
            <Icon name="chevron" size={16} />
          </div>
          <div className="profile">
            <div className="avatar">{userInitials}</div>
            <div className="profile-copy">
              <strong>{userName || "Minha conta"}</strong>
              <PlanBadge />
            </div>
          </div>
        </div>
      </aside>
      <div className="mobile-navigation">
        <Brand />
        <nav aria-label="Menu principal">
          {Object.entries(sections)
            .flatMap(([, items]) => items)
            .slice(0, 5)
            .map((item) => (
              <Link
                className={`mobile-nav-link${item.href === activeHref ? " active" : ""}`}
                href={item.href}
                key={item.label}
                aria-label={item.label}
                aria-current={item.href === activeHref ? "page" : undefined}
              >
                <Icon name={item.icon} size={19} />
                <span>{item.label}</span>
              </Link>
            ))}
        </nav>
      </div>
    </>
  );
}

function MetricCard({
  label,
  value,
  note,
  icon,
  iconClass,
  trend,
  loading = false,
}: {
  label: string;
  value: string;
  note: ReactNode;
  icon: IconName;
  iconClass: string;
  trend?: string;
  loading?: boolean;
}) {
  return (
    <article className="metric-card">
      <div className="metric-top">
        <span className={`metric-icon ${iconClass}`}><Icon name={icon} size={19} /></span>
        {trend && <span className="metric-trend">{trend}</span>}
      </div>
      <p className="metric-label">{label}</p>
      <p className="metric-value">
        {loading ? <span className="metric-market-skeleton" aria-label="Carregando dados de mercado" /> : value}
      </p>
      <p className="metric-note">{note}</p>
    </article>
  );
}

function SectionHeading({
  id,
  title,
  description,
  action,
}: {
  id?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-heading">
      <div>
        <h2 id={id}>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}

type InvestmentFormState = {
  type: MovementType | "";
  assetClass: AssetClass | "";
  ticker: string;
  date: string;
  quantity: string;
  unitPrice: string;
  fees: string;
  broker: string;
};

type ValidatedTicker = {
  ticker: string;
  companyName: string | null;
  price: number | null;
  referenceDate: string | null;
};

type InvestmentDetails = {
  type: MovementType;
  assetClass: AssetClass;
  ticker: string;
  date: string;
  quantity: number;
  unitPrice: number;
  fees: number;
  broker: string;
};

type InvestmentMovement = InvestmentDetails & {
  id: string;
  totalValue: number;
  createdAt: string;
};

function useModalDismiss(onClose: () => void) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);
}

function InvestmentModal({
  onClose,
  onSubmit,
  onLookupTicker,
  getAvailableQuantity,
}: {
  onClose: () => void;
  onSubmit: (investment: InvestmentDetails) => Promise<string | null>;
  onLookupTicker: (
    ticker: string,
    retryUnavailable?: boolean,
  ) => Promise<MarketQuoteResult>;
  getAvailableQuantity: (ticker: string) => number;
}) {
  const [form, setForm] = useState<InvestmentFormState>({
    type: "",
    assetClass: "",
    ticker: "",
    date: getToday(),
    quantity: "",
    unitPrice: "",
    fees: "0,00",
    broker: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validatedTicker, setValidatedTicker] = useState<ValidatedTicker | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const lookupGeneration = useRef(0);

  useModalDismiss(onClose);

  const normalizedTicker = normalizeTicker(form.ticker);
  const isTickerValidated =
    isValidTicker(normalizedTicker) &&
    validatedTicker?.ticker === normalizedTicker;
  const quantity = parseNumericInput(form.quantity);
  const unitPrice = parseNumericInput(form.unitPrice);
  const fees = parseNumericInput(form.fees);
  const availableQuantity = getAvailableQuantity(normalizedTicker);
  const operationSubtotal =
    Number.isFinite(quantity) &&
    quantity > 0 &&
    Number.isFinite(unitPrice) &&
    unitPrice > 0 &&
    Number.isFinite(quantity * unitPrice)
      ? quantity * unitPrice
      : null;
  const calculatedOperationTotal =
    operationSubtotal !== null &&
    Boolean(form.type) &&
    Number.isFinite(fees) &&
    fees >= 0
      ? form.type === "venda"
        ? operationSubtotal - fees
        : operationSubtotal + fees
      : null;
  const operationTotal =
    calculatedOperationTotal !== null && Number.isFinite(calculatedOperationTotal)
      ? calculatedOperationTotal
      : null;
  const saleQuantityExceeded =
    form.type === "venda" &&
    isTickerValidated &&
    Number.isFinite(quantity) &&
    quantity > availableQuantity + Number.EPSILON;
  const canSubmit =
    Boolean(form.type) &&
    Boolean(form.assetClass) &&
    isTickerValidated &&
    operationSubtotal !== null &&
    operationTotal !== null &&
    Number.isFinite(fees) &&
    fees >= 0 &&
    isValidOperationDate(form.date) &&
    !saleQuantityExceeded;

  async function handleTickerLookup() {
    if (isLookingUp || isSubmitting) return;
    setLookupError(null);
    setError(null);

    const ticker = normalizeTicker(form.ticker);
    if (!isValidTicker(ticker)) {
      setValidatedTicker(null);
      setLookupError("Informe um ticker válido.");
      return;
    }
    if (validatedTicker?.ticker === ticker) return;

    const requestGeneration = ++lookupGeneration.current;
    setIsLookingUp(true);
    setForm((current) => ({ ...current, ticker }));

    try {
      const result = await onLookupTicker(ticker, true);
      if (lookupGeneration.current !== requestGeneration) return;

      if (result.status === "error") {
        const messages = {
          "not-found": "Ativo não encontrado. Confira o ticker informado.",
          "ticker-mismatch":
            "Ticker não encontrado exatamente. Confira o código informado.",
          "rate-limit":
            "Limite diário de consultas de mercado atingido. Tente novamente mais tarde.",
          unavailable: "Não foi possível consultar o ativo agora. Tente novamente.",
        } as const;
        setValidatedTicker(null);
        setLookupError(messages[result.reason]);
        return;
      }

      setValidatedTicker({
        ticker,
        companyName: result.data.corporate_name?.trim() || null,
        price: normalizeMarketNumber(result.data.close_price),
        referenceDate: result.data.reference_date ?? null,
      });
    } catch {
      if (lookupGeneration.current === requestGeneration) {
        setValidatedTicker(null);
        setLookupError("Não foi possível consultar o ativo agora. Tente novamente.");
      }
    } finally {
      if (lookupGeneration.current === requestGeneration) {
        setIsLookingUp(false);
      }
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setError(null);

    if (!form.type) return setError("Selecione o tipo de movimentação.");
    if (!form.assetClass) return setError("Selecione a classe do ativo.");
    const ticker = normalizeTicker(form.ticker);
    if (!isValidTicker(ticker)) return setError("Informe um ticker válido.");
    if (validatedTicker?.ticker !== ticker) {
      return setError("Clique em Buscar ativo e valide o ticker antes de registrar.");
    }
    if (!isValidOperationDate(form.date)) return setError("Informe uma data válida.");
    if (!Number.isFinite(quantity) || quantity <= 0) {
      return setError("A quantidade deve ser maior que zero.");
    }
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      return setError("O preço da operação deve ser maior que zero.");
    }
    if (!Number.isFinite(fees) || fees < 0) {
      return setError("As taxas não podem ser negativas.");
    }
    if (operationSubtotal === null || operationTotal === null) {
      return setError("Confira a quantidade, o preço da operação e as taxas.");
    }
    if (
      form.type === "venda" &&
      quantity > availableQuantity + Number.EPSILON
    ) {
      return setError(
        `Você possui apenas ${formatQuantity(availableQuantity)} unidades deste ativo.`,
      );
    }

    setIsSubmitting(true);
    try {
      const submitError = await onSubmit({
        type: form.type,
        assetClass: form.assetClass,
        ticker,
        date: form.date,
        quantity,
        unitPrice,
        fees,
        broker: form.broker.trim(),
      });
      if (submitError) setError(submitError);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="investment-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="investment-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="modal-header">
          <div>
            <span className="modal-kicker">MOVIMENTAÇÃO DA CARTEIRA</span>
            <h2 id="investment-modal-title">Registrar investimento</h2>
            <p>Preencha os dados da operação para atualizar sua carteira.</p>
          </div>
          <button className="modal-close" type="button" onClick={onClose} aria-label="Fechar modal" disabled={isSubmitting}>
            <Icon name="close" size={19} />
          </button>
        </header>

        <form className="investment-form" onSubmit={handleSubmit} noValidate>
          <fieldset className="form-fieldset movement-fieldset">
            <legend>Tipo de movimentação <span>*</span></legend>
            <div className="movement-options">
              <label className={`movement-option${form.type === "compra" ? " selected" : ""}`}>
                <input
                  type="radio"
                  name="movement-type"
                  value="compra"
                  required
                  checked={form.type === "compra"}
                  onChange={() => setForm((current) => ({ ...current, type: "compra" }))}
                />
                <span className="movement-symbol">+</span>
                <span>Compra</span>
              </label>
              <label className={`movement-option${form.type === "venda" ? " selected sale-selected" : ""}`}>
                <input
                  type="radio"
                  name="movement-type"
                  value="venda"
                  required
                  checked={form.type === "venda"}
                  onChange={() => setForm((current) => ({ ...current, type: "venda" }))}
                />
                <span className="movement-symbol">−</span>
                <span>Venda</span>
              </label>
            </div>
          </fieldset>

          <div className="form-grid">
            <label className="form-field">
              <span>Classe do ativo <b>*</b></span>
              <select
                required
                value={form.assetClass}
                onChange={(event) => {
                  const value = event.target.value;
                  if (value === "" || isAssetClass(value)) {
                    setForm((current) => ({ ...current, assetClass: value }));
                  }
                }}
              >
                <option value="">Selecione a classe</option>
                <option value="Ação">Ação</option>
                <option value="FII">FII</option>
                <option value="ETF">ETF</option>
                <option value="BDR" disabled>BDR — Em breve</option>
                <option value="Renda Fixa">Renda Fixa</option>
                <option value="Criptomoeda" disabled>Criptomoeda — Em breve</option>
                <option value="Outro" disabled>Outro — Em breve</option>
              </select>
              <small className="asset-class-help">
                Confirme a classe do ativo antes de registrar.
              </small>
            </label>
            <div className="form-field ticker-form-field">
              <label className="ticker-field-label" htmlFor="investment-ticker">
                Ativo / ticker <b>*</b>
              </label>
              <div className="ticker-search-row">
                <input
                  id="investment-ticker"
                  type="text"
                  required
                  autoFocus
                  autoCapitalize="characters"
                  autoComplete="off"
                  placeholder="Ex.: PETR4, BBAS3, HGLG11"
                  value={form.ticker}
                  aria-invalid={Boolean(lookupError)}
                  aria-describedby={
                    lookupError
                      ? "ticker-lookup-error"
                      : validatedTicker
                        ? "ticker-found-card"
                        : undefined
                  }
                  onChange={(event) => {
                    const value = event.target.value;
                    const nextTicker = normalizeTicker(value);
                    if (nextTicker !== normalizedTicker) {
                      lookupGeneration.current += 1;
                      setIsLookingUp(false);
                    }
                    if (validatedTicker?.ticker !== nextTicker) {
                      setValidatedTicker(null);
                    }
                    setLookupError(null);
                    setError(null);
                    setForm((current) => ({ ...current, ticker: value }));
                  }}
                />
                <button
                  className="ticker-search-button"
                  type="button"
                  disabled={isLookingUp || isSubmitting}
                  onClick={() => void handleTickerLookup()}
                >
                  {isLookingUp ? "Buscando..." : "Buscar ativo"}
                </button>
              </div>
              {lookupError && (
                <p className="ticker-lookup-error" id="ticker-lookup-error" role="alert">
                  {lookupError}
                </p>
              )}
              {validatedTicker && (
                <div className="ticker-found-card" id="ticker-found-card" role="status">
                  <strong>Ativo encontrado</strong>
                  <b>{validatedTicker.ticker}</b>
                  <span>{validatedTicker.companyName || "Nome não disponível"}</span>
                  <small>
                    Cotação de referência: {validatedTicker.price === null
                      ? "—"
                      : formatCurrency(validatedTicker.price)}
                  </small>
                  <small>
                    Data de referência: {formatReferenceDate(validatedTicker.referenceDate) ?? "—"}
                  </small>
                </div>
              )}
            </div>
            <label className="form-field">
              <span>Data da operação <b>*</b></span>
              <input
                type="date"
                required
                value={form.date}
                onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))}
              />
            </label>
            <div className="form-field">
              <label className="ticker-field-label" htmlFor="investment-quantity">
                Quantidade <b>*</b>
              </label>
              <input
                id="investment-quantity"
                type="text"
                inputMode="decimal"
                required
                placeholder="Ex.: 10 ou 1,5"
                value={form.quantity}
                aria-invalid={saleQuantityExceeded}
                aria-describedby={
                  form.type === "venda" && isTickerValidated
                    ? saleQuantityExceeded
                      ? "available-quantity-hint quantity-sale-error"
                      : "available-quantity-hint"
                    : undefined
                }
                onChange={(event) => setForm((current) => ({ ...current, quantity: event.target.value }))}
              />
              {form.type === "venda" && isTickerValidated && (
                <small className="available-quantity" id="available-quantity-hint">
                  Quantidade disponível: {formatQuantity(availableQuantity)}
                </small>
              )}
              {saleQuantityExceeded && (
                <p className="quantity-sale-error" id="quantity-sale-error" role="alert">
                  Você possui apenas {formatQuantity(availableQuantity)} unidades deste ativo.
                </p>
              )}
            </div>
            <label className="form-field">
              <span>Preço da operação <b>*</b></span>
              <span className="money-input">
                <span>R$</span>
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  placeholder="0,00"
                  value={form.unitPrice}
                  onChange={(event) => setForm((current) => ({ ...current, unitPrice: event.target.value }))}
                />
              </span>
              <small className="operation-price-help">
                Informe o preço efetivamente pago ou recebido nesta operação.
              </small>
            </label>
            <label className="form-field">
              <span>Taxas</span>
              <span className="money-input">
                <span>R$</span>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0,00"
                  value={form.fees}
                  onChange={(event) => setForm((current) => ({ ...current, fees: event.target.value }))}
                />
              </span>
            </label>
            <label className="form-field broker-field">
              <span>Corretora <small>Opcional</small></span>
              <input
                type="text"
                placeholder="Nome da corretora"
                value={form.broker}
                onChange={(event) => setForm((current) => ({ ...current, broker: event.target.value }))}
              />
            </label>
          </div>

          {error && <p className="form-error" role="alert">{error}</p>}

          <div className="total-highlight operation-summary-card" aria-live="polite">
            <div className="operation-summary-content">
              <span>Valor total da operação</span>
              {operationSubtotal === null ? (
                <small>Informe quantidade e preço da operação.</small>
              ) : (
                <div className="operation-breakdown">
                  <p className="operation-line">
                    <span>{formatQuantity(quantity)} × {formatCurrency(unitPrice)}</span>
                    <strong>{formatCurrency(operationSubtotal)}</strong>
                  </p>
                  <p className="operation-line">
                    <span>Taxas</span>
                    <strong>
                      {Number.isFinite(fees) && fees >= 0 ? formatCurrency(fees) : "—"}
                    </strong>
                  </p>
                  <p className="operation-line operation-total-line">
                    <span>Total da operação</span>
                    <strong>
                      {operationTotal === null ? "—" : formatCurrency(operationTotal)}
                    </strong>
                  </p>
                </div>
              )}
            </div>
          </div>

          <footer className="modal-actions">
            <button className="secondary-button" type="button" onClick={onClose} disabled={isSubmitting}>Cancelar</button>
            <button
              className="primary-button modal-submit"
              type="submit"
              disabled={!canSubmit || isSubmitting || isLookingUp}
            >
              <Icon name="plus" size={17} /> {isSubmitting ? "Salvando..." : "Registrar investimento"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

function EvolutionChart() {
  const points =
    "0,174 40,164 80,168 120,143 160,151 200,126 240,134 280,110 320,116 360,91 400,102 440,72 480,80 520,54 560,63 600,40 640,46 680,22";

  return (
    <div className="chart-wrap">
      <div className="chart-y-labels" aria-hidden="true">
        <span>R$ 140 mil</span><span>R$ 120 mil</span><span>R$ 100 mil</span><span>R$ 80 mil</span>
      </div>
      <svg className="evolution-chart" viewBox="0 0 680 200" role="img" aria-label="Gráfico ilustrativo da evolução do patrimônio ao longo do ano">
        <defs>
          <linearGradient id="chart-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#31a778" stopOpacity=".19" />
            <stop offset="100%" stopColor="#31a778" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path className="chart-grid" d="M0 25H680M0 75H680M0 125H680M0 175H680" />
        <polygon points={`0,200 ${points} 680,200`} fill="url(#chart-fill)" />
        <polyline points={points} fill="none" stroke="#21845f" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="680" cy="22" r="5" fill="#21845f" stroke="white" strokeWidth="3" />
      </svg>
      <div className="chart-x-labels" aria-hidden="true">
        <span>Jan</span><span>Fev</span><span>Mar</span><span>Abr</span><span>Mai</span><span>Jun</span><span>Jul</span><span>Ago</span><span>Set</span><span>Out</span><span>Nov</span><span>Dez</span>
      </div>
    </div>
  );
}

function AllocationCard({ isDemonstration }: { isDemonstration: boolean }) {
  if (!isDemonstration) {
    return (
      <section className="panel allocation-panel" aria-labelledby="allocation-title">
        <SectionHeading
          id="allocation-title"
          title="Alocação da carteira"
          description="Distribuição por classe de ativo"
        />
        <p className="portfolio-unavailable">
          A composição será exibida quando os dados da carteira estiverem disponíveis.
        </p>
      </section>
    );
  }

  return (
    <section className="panel allocation-panel" aria-labelledby="allocation-title">
      <SectionHeading
        id="allocation-title"
        title="Alocação da carteira"
        description="Distribuição por classe de ativo"
        action={<button className="icon-button" aria-label="Mais opções da alocação">···</button>}
      />
      <div className="allocation-content">
        <div className="donut-chart" role="img" aria-label="Ações 40%, FIIs 30%, Renda Fixa 20% e ETFs 10%">
          <div className="donut-center">
            <span>Total investido</span>
            <strong>R$ 108,5 mil</strong>
          </div>
        </div>
        <div className="allocation-legend">
          {allocation.map((item) => (
            <div className="allocation-item" key={item.label}>
              <span className="legend-name"><i style={{ backgroundColor: item.color }} />{item.label}</span>
              <strong>{item.value}</strong>
              <div className="allocation-track"><span style={{ width: item.width, backgroundColor: item.color }} /></div>
            </div>
          ))}
        </div>
      </div>
      <a className="text-link" href="#assets">Ver composição detalhada <Icon name="arrow" size={15} /></a>
    </section>
  );
}

function AssetDetailsModal({
  asset,
  onClose,
}: {
  asset: DisplayAsset;
  onClose: () => void;
}) {
  useModalDismiss(onClose);
  const fundamentals = asset.fundamentals;
  const indicatorValue = (
    value: number | null,
    formatter: (value: number | null) => string,
  ): ReactNode =>
    value === null && asset.quoteLoading ? (
      <span className="market-skeleton" aria-label="Carregando indicador" />
    ) : (
      formatter(value)
    );
  const indicators: [string, ReactNode][] = [
    ["P/L", indicatorValue(normalizeMarketNumber(fundamentals?.pl), formatRatio)],
    ["P/VP", indicatorValue(normalizeMarketNumber(fundamentals?.pvp), formatRatio)],
    [
      "ROE",
      indicatorValue(
        normalizeMarketNumber(fundamentals?.roe),
        formatIndicatorPercentage,
      ),
    ],
    [
      "ROIC",
      indicatorValue(
        normalizeMarketNumber(fundamentals?.roic),
        formatIndicatorPercentage,
      ),
    ],
    [
      "Dividend Yield",
      indicatorValue(
        normalizeMarketNumber(fundamentals?.dividend_yield),
        formatIndicatorPercentage,
      ),
    ],
    [
      "Margem líquida",
      indicatorValue(
        normalizeMarketNumber(fundamentals?.net_margin),
        formatIndicatorPercentage,
      ),
    ],
    [
      "Margem EBITDA",
      indicatorValue(
        normalizeMarketNumber(fundamentals?.ebitda_margin),
        formatIndicatorPercentage,
      ),
    ],
    [
      "Valor de mercado",
      indicatorValue(
        normalizeMarketNumber(fundamentals?.market_cap),
        formatCompactCurrency,
      ),
    ],
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="investment-modal asset-details-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="asset-details-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="modal-header">
          <div>
            <span className="modal-kicker">DETALHES DO ATIVO</span>
            <h2 id="asset-details-title">{asset.ticker}</h2>
            <p>{asset.name || asset.assetClass}</p>
          </div>
          <button
            className="modal-close"
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes do ativo"
          >
            <Icon name="close" size={19} />
          </button>
        </header>

        <div className="asset-quote-summary">
          <span>Cotação atual</span>
          <strong>
            {asset.quoteLoading && asset.price === null
              ? <span className="market-skeleton" aria-label="Carregando cotação" />
              : asset.price === null
                ? "—"
                : formatCurrency(asset.price)}
          </strong>
          <small>
            Data de referência: {asset.quoteLoading
              ? "Carregando..."
              : formatReferenceDate(asset.referenceDate) ?? "—"}
          </small>
        </div>
        {asset.quoteError && (
          <p className="asset-quote-error" role="status">{asset.quoteError}</p>
        )}

        <dl className="market-indicator-grid">
          {indicators.map(([label, value]) => (
            <div className="market-indicator" key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <p className="market-disclaimer">
          Indicadores fundamentalistas são informações para análise e não constituem
          recomendação de compra ou venda.
        </p>
      </section>
    </div>
  );
}

function PortfolioTable({
  assets,
  movementsCount,
  onShowMovements,
  onSelectAsset,
}: {
  assets: DisplayAsset[];
  movementsCount: number;
  onShowMovements: () => void;
  onSelectAsset: (ticker: string) => void;
}) {
  const referenceDates = [
    ...new Set(
      assets
        .map((asset) => formatReferenceDate(asset.referenceDate))
        .filter((date): date is string => date !== null),
    ),
  ];
  const referenceText = assets.some((asset) => asset.quoteLoading)
    ? "Carregando data de referência..."
    : referenceDates.length > 1
      ? "Datas de referência podem variar por ativo."
      : referenceDates.length === 1
        ? `Dados de mercado com referência em ${referenceDates[0]}.`
        : "Data de referência indisponível.";

  return (
    <section className="panel portfolio-panel" id="portfolio" aria-labelledby="portfolio-title">
      <SectionHeading
        id="portfolio-title"
        title="Minha carteira"
        description="Acompanhe o desempenho dos seus ativos"
        action={
          <button className="text-link movement-trigger" type="button" onClick={onShowMovements}>
            Ver movimentações
            {movementsCount > 0 && <span className="movement-count">{movementsCount}</span>}
            <Icon name="arrow" size={15} />
          </button>
        }
      />
      <p className="market-reference">{referenceText}</p>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Ativo</th>
              <th>Classe</th>
              <th>Quantidade</th>
              <th>Preço médio</th>
              <th>Cotação atual</th>
              <th>Rentabilidade</th>
              <th>Resultado não realizado</th>
              <th className="align-right">Valor atual</th>
            </tr>
          </thead>
          <tbody>
            {assets.map((asset, index) => {
              const { performance, marketValue, unrealizedResult } =
                calculateAssetValuation(asset);

              return (
                <tr key={asset.ticker}>
                  <td>
                    <div className="asset-name">
                      <span className={`asset-logo asset-logo-${index % 6}`}>{asset.ticker.slice(0, 1)}</span>
                      <span>
                        <button
                          className="asset-ticker-button"
                          type="button"
                          onClick={() => onSelectAsset(asset.ticker)}
                        >
                          {asset.ticker}
                        </button>
                        <small>{asset.name || asset.assetClass}</small>
                      </span>
                    </div>
                  </td>
                  <td>{asset.assetClass}</td>
                  <td>{formatQuantity(asset.quantity)}</td>
                  <td>{formatCurrency(asset.average)}</td>
                  <td>
                    {asset.quoteLoading && asset.price === null ? (
                      <span className="market-skeleton" aria-label="Carregando cotação" />
                    ) : asset.price === null ? (
                      <span>
                        —{asset.quoteError && <small className="market-row-error">{asset.quoteError}</small>}
                      </span>
                    ) : (
                      formatCurrency(asset.price)
                    )}
                  </td>
                  <td>
                    <span className={
                      performance === null
                        ? ""
                        : performance >= 0
                          ? "positive-return"
                          : "negative-return"
                    }>
                      {asset.quoteLoading
                        ? <span className="market-skeleton" aria-label="Carregando rentabilidade" />
                        : formatPercentage(performance)}
                    </span>
                  </td>
                  <td>
                    <span className={
                      unrealizedResult === null
                        ? ""
                        : unrealizedResult >= 0
                          ? "positive-return"
                          : "negative-return"
                    }>
                      {asset.quoteLoading
                        ? <span className="market-skeleton" aria-label="Carregando resultado" />
                        : formatSignedCurrency(unrealizedResult)}
                    </span>
                  </td>
                  <td className="align-right value-cell">
                    {asset.quoteLoading
                      ? <span className="market-skeleton" aria-label="Carregando valor atual" />
                      : marketValue === null
                        ? "—"
                        : formatCurrency(marketValue)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <button className="text-link table-mobile-link" type="button" onClick={onShowMovements}>
        Ver movimentações
        {movementsCount > 0 && <span className="movement-count">{movementsCount}</span>}
        <Icon name="arrow" size={15} />
      </button>
    </section>
  );
}

function MovementHistoryModal({
  movements,
  onClose,
  onDelete,
}: {
  movements: InvestmentMovement[];
  onClose: () => void;
  onDelete: (movementId: string) => Promise<string | null>;
}) {
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  useModalDismiss(onClose);
  const newestFirst = [...movements].sort((a, b) =>
    b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
  );

  async function confirmDelete(movementId: string) {
    setDeletingId(movementId);
    try {
      const deleteError = await onDelete(movementId);
      if (deleteError) {
        setError(deleteError);
        return;
      }

      setError(null);
      setConfirmingId(null);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="investment-modal movements-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="movement-history-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="modal-header">
          <div>
            <span className="modal-kicker">HISTÓRICO DA CARTEIRA</span>
            <h2 id="movement-history-title">Movimentações</h2>
            <p>Suas operações registradas, da mais recente para a mais antiga.</p>
          </div>
          <button className="modal-close" type="button" onClick={onClose} aria-label="Fechar histórico">
            <Icon name="close" size={19} />
          </button>
        </header>

        {error && <p className="form-error history-error" role="alert">{error}</p>}

        {newestFirst.length === 0 ? (
          <div className="history-empty">
            <span className="history-empty-icon"><Icon name="calendar" size={20} /></span>
            <strong>Nenhuma movimentação por enquanto</strong>
            <p>As operações registradas aparecerão aqui.</p>
          </div>
        ) : (
          <div className="history-table-scroll">
            <table className="history-table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Movimentação</th>
                  <th>Ativo</th>
                  <th>Quantidade</th>
                  <th>Preço unitário</th>
                  <th>Taxas</th>
                  <th className="align-right">Valor total</th>
                  <th><span className="sr-only">Ações</span></th>
                </tr>
              </thead>
              <tbody>
                {newestFirst.map((movement) => (
                  <Fragment key={movement.id}>
                    <tr key={movement.id}>
                      <td>{new Date(`${movement.date}T00:00:00`).toLocaleDateString("pt-BR")}</td>
                      <td>
                        <span className={`movement-badge ${movement.type}`}>
                          {movement.type === "compra" ? "Compra" : "Venda"}
                        </span>
                      </td>
                      <td className="history-ticker">{movement.ticker}</td>
                      <td>{formatQuantity(movement.quantity)}</td>
                      <td>{formatCurrency(movement.unitPrice)}</td>
                      <td>{formatCurrency(movement.fees)}</td>
                      <td className="align-right value-cell">{formatCurrency(movement.totalValue)}</td>
                      <td className="history-action-cell">
                        <button
                          className="delete-movement-button"
                          type="button"
                          aria-label={`Excluir movimentação de ${movement.ticker}`}
                          onClick={() => {
                            setError(null);
                            setConfirmingId(movement.id);
                          }}
                        >
                          Excluir
                        </button>
                      </td>
                    </tr>
                    {confirmingId === movement.id && (
                      <tr className="confirmation-row" key={`${movement.id}-confirmation`}>
                        <td colSpan={8}>
                          <div className="delete-confirmation" role="alert">
                            <span>Excluir esta movimentação? A carteira será recalculada com o histórico restante.</span>
                            <div>
                              <button type="button" className="secondary-button" disabled={deletingId === movement.id} onClick={() => setConfirmingId(null)}>
                                Manter
                              </button>
                              <button type="button" className="danger-button" disabled={deletingId === movement.id} onClick={() => void confirmDelete(movement.id)}>
                                {deletingId === movement.id ? "Excluindo..." : "Confirmar exclusão"}
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function NextContributionCard({ isDemonstration }: { isDemonstration: boolean }) {
  return (
    <section className="contribution-card" id="planning">
      <div className="contribution-decoration decoration-one" />
      <div className="contribution-decoration decoration-two" />
      <div className="contribution-copy">
        <span className="eyebrow"><span className="sparkle">✳</span> ORGANIZE SEU FUTURO</span>
        <h2>Seu próximo aporte</h2>
        <p>
          {isDemonstration ? (
            <>Você tem <strong>R$ 1.500 disponíveis</strong> para investir?</>
          ) : (
            <>Planeje seus próximos aportes com base na sua carteira.</>
          )}
        </p>
        <span className="contribution-detail">
          {isDemonstration
            ? "Veja quais partes da sua carteira estão abaixo das metas definidas por você."
            : "As cotações e metas serão disponibilizadas em uma próxima etapa."}
        </span>
        <a className="contribution-button" href="#goals">Planejar meu aporte <Icon name="arrow" size={16} /></a>
      </div>
      <div className="contribution-art" aria-hidden="true">
        <div className="art-glow" />
        <div className="coin coin-back">R$</div>
        <div className="coin coin-front">R$</div>
        <div className="art-line art-line-one" />
        <div className="art-line art-line-two" />
        <div className="art-dot" />
      </div>
    </section>
  );
}

function SuccessToast({
  investment,
  onClose,
}: {
  investment: InvestmentDetails;
  onClose: () => void;
}) {
  const movementLabel = investment.type === "compra" ? "Compra" : "Venda";

  return (
    <div className="success-toast" role="status" aria-live="polite">
      <span className="toast-check"><Icon name="check" size={17} /></span>
      <span className="toast-copy">
        <strong>Investimento registrado com sucesso!</strong>
        <small>
          {movementLabel} de {formatQuantity(investment.quantity)} {investment.ticker} registrada.
        </small>
      </span>
      <button type="button" className="toast-close" aria-label="Fechar notificação" onClick={onClose}>
        <Icon name="close" size={16} />
      </button>
    </div>
  );
}

const walletClasses: {
  assetClass: AssetClass;
  label: string;
  color: string;
}[] = [
  { assetClass: "Ação", label: "Ações", color: "var(--green-600)" },
  { assetClass: "FII", label: "FIIs", color: "var(--mint-500)" },
  { assetClass: "ETF", label: "ETFs", color: "var(--blue-400)" },
  { assetClass: "Renda Fixa", label: "Renda Fixa", color: "var(--gold-400)" },
];

const plannerClasses: {
  key: AllocationClass;
  label: string;
  assetClass: AssetClass;
  color: string;
}[] = [
  { key: "acao", label: "Ações", assetClass: "Ação", color: "var(--green-600)" },
  { key: "fii", label: "FIIs", assetClass: "FII", color: "var(--mint-500)" },
  { key: "etf", label: "ETFs", assetClass: "ETF", color: "var(--blue-400)" },
  { key: "renda_fixa", label: "Renda Fixa", assetClass: "Renda Fixa", color: "var(--gold-400)" },
];

const plannerClassKeyByAssetClass: Record<AssetClass, AllocationClass> = {
  "Ação": "acao",
  FII: "fii",
  ETF: "etf",
  "Renda Fixa": "renda_fixa",
};

function allocationInputsFromGoals(goals: AllocationValues) {
  return {
    acao: String(goals.acao),
    fii: String(goals.fii),
    etf: String(goals.etf),
    renda_fixa: String(goals.renda_fixa),
  };
}

function parseAllocationInputs(
  inputs: Record<AllocationClass, string>,
): AllocationValues | null {
  const acao = parseBrlAmount(inputs.acao);
  const fii = parseBrlAmount(inputs.fii);
  const etf = parseBrlAmount(inputs.etf);
  const rendaFixa = parseBrlAmount(inputs.renda_fixa);
  const values = [acao, fii, etf, rendaFixa];
  if (values.some((value) => value === null || value < 0 || value > 100)) {
    return null;
  }

  return {
    acao: acao ?? 0,
    fii: fii ?? 0,
    etf: etf ?? 0,
    renda_fixa: rendaFixa ?? 0,
  };
}

type AllocationDistribution = {
  classes: AllocationValues;
  assets?: Partial<Record<AllocationClass, Record<string, number>>>;
};

type AllocationPlan = {
  id: string;
  amount: number;
  goals: AllocationValues;
  distribution: AllocationDistribution;
  createdAt: string;
};

const allocationClassByDatabaseKey: Record<string, AllocationClass> = {
  acao: "acao",
  fii: "fii",
  etf: "etf",
  renda_fixa: "renda_fixa",
};

function allocationValuesFromUnknown(value: unknown): AllocationValues | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const record = value as Record<string, unknown>;
  const values = allocationClassKeys.map((assetClass) => record[assetClass]);
  if (
    values.some(
      (item) =>
        typeof item !== "number" || !Number.isFinite(item) || item < 0,
    )
  ) {
    return null;
  }
  return {
    acao: record.acao as number,
    fii: record.fii as number,
    etf: record.etf as number,
    renda_fixa: record.renda_fixa as number,
  };
}

function allocationDistributionFromUnknown(
  value: unknown,
): AllocationDistribution | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const record = value as Record<string, unknown>;
  const nestedClasses = allocationValuesFromUnknown(record.classes);
  if (nestedClasses) {
    const rawAssets = record.assets;
    if (
      rawAssets !== undefined &&
      (typeof rawAssets !== "object" ||
        rawAssets === null ||
        Array.isArray(rawAssets))
    ) {
      return null;
    }

    const assets: Partial<Record<AllocationClass, Record<string, number>>> = {};
    for (const assetClass of allocationClassKeys) {
      const classAssets = (rawAssets as Record<string, unknown> | undefined)?.[
        assetClass
      ];
      if (classAssets === undefined) continue;
      if (
        typeof classAssets !== "object" ||
        classAssets === null ||
        Array.isArray(classAssets)
      ) {
        return null;
      }
      const normalizedAssets: Record<string, number> = {};
      for (const [ticker, amount] of Object.entries(
        classAssets as Record<string, unknown>,
      )) {
        if (
          !ticker ||
          typeof amount !== "number" ||
          !Number.isFinite(amount) ||
          amount < 0
        ) {
          return null;
        }
        normalizedAssets[ticker] = amount;
      }
      assets[assetClass] = normalizedAssets;
    }
    return { classes: nestedClasses, assets };
  }

  const legacyClasses = allocationValuesFromUnknown(record);
  return legacyClasses ? { classes: legacyClasses } : null;
}

function mapDatabaseGoals(
  rows: { classe: string; percentual: number | string }[],
): AllocationValues | null {
  const goals: AllocationValues = { acao: 0, fii: 0, etf: 0, renda_fixa: 0 };
  for (const row of rows) {
    const key = allocationClassByDatabaseKey[row.classe];
    const percentage = Number(row.percentual);
    if (
      !key ||
      !Number.isFinite(percentage) ||
      percentage < 0 ||
      percentage > 100
    ) {
      return null;
    }
    goals[key] = percentage;
  }
  return goals;
}

function mapDatabasePlan(row: {
  id: string;
  valor_aporte: number | string;
  metas: unknown;
  distribuicao: unknown;
  created_at: string;
}): AllocationPlan | null {
  const amount = Number(row.valor_aporte);
  const goals = allocationValuesFromUnknown(row.metas);
  const distribution = allocationDistributionFromUnknown(row.distribuicao);
  if (
    !row.id ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    !goals ||
    !distribution ||
    !row.created_at
  ) {
    return null;
  }
  return { id: row.id, amount, goals, distribution, createdAt: row.created_at };
}

function parseAssetGoalInput(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (!normalized) return null;
  if (!/^(?:\d{1,2}(?:\.\d{0,2})?|100(?:\.0{0,2})?)$/.test(normalized)) {
    return Number.NaN;
  }
  const parsed = Number(normalized);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 100
    ? parsed
    : Number.NaN;
}

const assetClassGoalKey: Record<AssetClass, AllocationClass> = {
  "Ação": "acao",
  FII: "fii",
  ETF: "etf",
  "Renda Fixa": "renda_fixa",
};

const assetClassDisplayName: Record<AllocationClass, string> = {
  acao: "Ações",
  fii: "FIIs",
  etf: "ETFs",
  renda_fixa: "Renda Fixa",
};

function AssetGoalsSection({
  assets,
  currentMarketValue,
  userId,
  walletId,
  userPlan,
}: {
  assets: DisplayAsset[];
  currentMarketValue: number;
  userId: string;
  walletId: string;
  userPlan?: UserPlan | null;
}) {
  const [classGoals, setClassGoals] = useState<
    Partial<Record<AllocationClass, number>>
  >({});
  const [classGoalsExist, setClassGoalsExist] = useState(false);
  const [assetGoals, setAssetGoals] = useState<Record<string, number>>({});
  const [goalInputs, setGoalInputs] = useState<Record<string, string>>({});
  const [loadStatus, setLoadStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let active = true;
    void Promise.resolve()
      .then(async () => {
        const supabase = getSupabaseClient();
        const [classResult, assetResult] = await Promise.all([
          supabase
            .from("metas_alocacao")
            .select("classe, percentual")
            .eq("user_id", userId)
            .eq("carteira_id", walletId),
          supabase
            .from("metas_ativos")
            .select("ticker, percentual")
            .eq("user_id", userId)
            .eq("carteira_id", walletId),
        ]);
        if (!active) return;
        if (classResult.error || assetResult.error) {
          setLoadStatus("error");
          setLoadError("Não foi possível carregar as metas da carteira.");
          return;
        }

        const mappedClassGoals: Partial<Record<AllocationClass, number>> = {};
        for (const row of (classResult.data ?? []) as {
          classe: string;
          percentual: number | string;
        }[]) {
          const key = allocationClassByDatabaseKey[row.classe];
          const percentage = Number(row.percentual);
          if (
            !key ||
            !Number.isFinite(percentage) ||
            percentage < 0 ||
            percentage > 100
          ) {
            setLoadStatus("error");
            setLoadError("Não foi possível interpretar as metas por classe.");
            return;
          }
          mappedClassGoals[key] = percentage;
        }

        const mappedAssetGoals: Record<string, number> = {};
        for (const row of (assetResult.data ?? []) as {
          ticker: string;
          percentual: number | string;
        }[]) {
          const ticker = row.ticker.trim().toUpperCase();
          const percentage = Number(row.percentual);
          if (
            !ticker ||
            !Number.isFinite(percentage) ||
            percentage < 0 ||
            percentage > 100
          ) {
            setLoadStatus("error");
            setLoadError("Não foi possível interpretar as metas por ativo.");
            return;
          }
          mappedAssetGoals[ticker] = percentage;
        }

        setClassGoals(mappedClassGoals);
        setClassGoalsExist((classResult.data ?? []).length > 0);
        setAssetGoals(mappedAssetGoals);
        setGoalInputs(
          Object.fromEntries(
            Object.entries(mappedAssetGoals).map(([ticker, percentage]) => [
              ticker,
              String(percentage),
            ]),
          ),
        );
        setLoadStatus("ready");
      })
      .catch(() => {
        if (!active) return;
        setLoadStatus("error");
        setLoadError("Não foi possível carregar as metas da carteira.");
      });

    return () => {
      active = false;
    };
  }, [userId, walletId]);

  const currentAssets = assets.filter((asset) => asset.quantity > 0);
  const heldClasses = [...new Set(currentAssets.map((asset) => asset.assetClass))];
  const hasMissingClassGoals = heldClasses.some(
    (assetClass) => classGoals[assetClassGoalKey[assetClass]] === undefined,
  );
  const invalidAssetGoal = currentAssets.some((asset) => {
    const parsed = parseAssetGoalInput(goalInputs[asset.ticker] ?? "");
    return Number.isNaN(parsed);
  });

  const classTotals = new Map<AllocationClass, number>();
  for (const asset of currentAssets) {
    const key = assetClassGoalKey[asset.assetClass];
    const parsed = parseAssetGoalInput(goalInputs[asset.ticker] ?? "");
    if (parsed !== null && Number.isFinite(parsed)) {
      classTotals.set(key, (classTotals.get(key) ?? 0) + parsed);
    }
  }
  const exceededClass = heldClasses
    .map((assetClass) => {
      const key = assetClassGoalKey[assetClass];
      const target = classGoals[key];
      const total = classTotals.get(key) ?? 0;
      return target !== undefined && total > target + 0.000001
        ? { key, target, total }
        : null;
    })
    .find((item) => item !== null);
  const hasUnsavedChanges = currentAssets.some((asset) => {
    const currentGoal = parseAssetGoalInput(goalInputs[asset.ticker] ?? "");
    const savedGoal = assetGoals[asset.ticker.toUpperCase()];
    if (Number.isNaN(currentGoal)) return true;
    return currentGoal !== (savedGoal === undefined ? null : savedGoal);
  });
  const canSave =
    loadStatus === "ready" &&
    classGoalsExist &&
    !hasMissingClassGoals &&
    !invalidAssetGoal &&
    !exceededClass &&
    hasUnsavedChanges &&
    !isSaving;

  async function handleSaveAssetGoals() {
    if (!canSave) return;
    setIsSaving(true);
    setSaveError("");
    setSaveSuccess("");

    const records = currentAssets.flatMap((asset) => {
      const parsed = parseAssetGoalInput(goalInputs[asset.ticker] ?? "");
      return parsed === null
        ? []
        : [{
            user_id: userId,
            carteira_id: walletId,
            ticker: asset.ticker.trim().toUpperCase(),
            percentual: parsed,
          }];
    });
    const tickersToClear = currentAssets
      .filter(
        (asset) =>
          (goalInputs[asset.ticker] ?? "").trim() === "" &&
          assetGoals[asset.ticker.toUpperCase()] !== undefined,
      )
      .map((asset) => asset.ticker.trim().toUpperCase());

    try {
      const supabase = getSupabaseClient();
      if (records.length > 0) {
        const { error } = await supabase
          .from("metas_ativos")
          .upsert(records, { onConflict: "carteira_id,ticker" });
        if (error) {
          setSaveError("Não foi possível salvar as metas por ativo. Tente novamente.");
          return;
        }
      }
      if (tickersToClear.length > 0) {
        const { error } = await supabase
          .from("metas_ativos")
          .delete()
          .eq("user_id", userId)
          .eq("carteira_id", walletId)
          .in("ticker", tickersToClear);
        if (error) {
          setSaveError(
            "Algumas metas foram salvas, mas não foi possível remover as metas apagadas. Tente salvar novamente.",
          );
          return;
        }
      }

      const updatedGoals = Object.fromEntries(
        records.map((record) => [record.ticker, record.percentual]),
      );
      setAssetGoals(updatedGoals);
      setGoalInputs(
        Object.fromEntries(
          Object.entries(updatedGoals).map(([ticker, percentage]) => [
            ticker,
            String(percentage),
          ]),
        ),
      );
      setSaveSuccess("Metas por ativo salvas com sucesso.");
    } catch {
      setSaveError("Não foi possível salvar as metas por ativo. Tente novamente.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="panel wallet-asset-goals-panel" aria-labelledby="asset-goals-title">
      <div className="wallet-section-heading">
        <div>
          <h2 id="asset-goals-title">Metas por ativo</h2>
          <p>Defina quanto cada ativo deve representar na sua estratégia.</p>
        </div>
      </div>
      
      {userPlan && userPlan !== null && !hasFeature(userPlan.plan, "metas_por_ativo") && (
        <UpgradePrompt
          feature="Metas por ativo"
          description="Com o Plus, você pode definir metas individuais para cada ativo e detalhamento de planejamentos."
          plan="plus"
        />
      )}
      
      {(!userPlan || userPlan === null || hasFeature(userPlan.plan, "metas_por_ativo")) && (
        <>
          <p className="wallet-asset-goals-notice" role="note">
            As metas são definidas por você e servem apenas para acompanhamento e simulações.
          </p>
          {loadStatus === "loading" && (
            <p className="wallet-asset-goals-feedback" role="status">
              Carregando metas...
            </p>
          )}
          {loadError && (
            <p className="wallet-asset-goals-error" role="alert">{loadError}</p>
          )}
          {loadStatus === "ready" && !classGoalsExist && (
            <div className="wallet-asset-goals-empty">
              <p>Defina primeiro suas metas por classe.</p>
              <Link className="secondary-button" href="/planejar-aporte">
                Definir minha estratégia
              </Link>
            </div>
          )}
          {loadStatus === "ready" && classGoalsExist && (
            <>
              {currentAssets.length === 0 ? (
                <p className="wallet-asset-goals-feedback">
                  Não há ativos em carteira para configurar metas.
                </p>
              ) : (
                <>
                  <div className="wallet-asset-goals-table-wrap">
                    <table className="wallet-asset-goals-table">
                      <thead>
                    <tr>
                      <th>Ativo</th>
                      <th>Classe</th>
                      <th className="align-right">Peso atual</th>
                      <th>Minha meta</th>
                      <th className="align-right">Diferença</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentAssets.map((asset) => {
                      const ticker = asset.ticker.trim().toUpperCase();
                      const currentWeight =
                        asset.price !== null &&
                        Number.isFinite(asset.price) &&
                        currentMarketValue > 0
                          ? (asset.quantity * asset.price / currentMarketValue) * 100
                          : null;
                      const goal = parseAssetGoalInput(goalInputs[asset.ticker] ?? "");
                      const difference =
                        currentWeight !== null &&
                        goal !== null &&
                        Number.isFinite(goal)
                          ? currentWeight - goal
                          : null;
                      return (
                        <tr key={ticker}>
                          <td>
                            <strong>{ticker}</strong>
                            <span className="wallet-asset-goal-name">
                              {asset.name || "Nome não disponível"}
                            </span>
                          </td>
                          <td>{asset.assetClass}</td>
                          <td className="align-right">
                            {asset.quoteLoading && asset.price === null
                              ? <span className="market-skeleton" aria-label="Carregando peso atual" />
                              : formatSharePercentage(currentWeight)}
                          </td>
                          <td>
                            <label className="wallet-asset-goal-field">
                              <span className="sr-only">Minha meta para {ticker}</span>
                              <input
                                type="text"
                                inputMode="decimal"
                                placeholder={
                                  assetGoals[ticker] === undefined
                                    ? "Não definida"
                                    : "0 a 100"
                                }
                                value={goalInputs[asset.ticker] ?? ""}
                                aria-label={`Minha meta percentual para ${ticker}`}
                                aria-invalid={Number.isNaN(goal)}
                                disabled={isSaving}
                                onChange={(event) => {
                                  const inputValue = event.target.value;
                                  if (!/^[\d.,]*$/.test(inputValue)) return;
                                  setGoalInputs((current) => ({
                                    ...current,
                                    [asset.ticker]: inputValue,
                                  }));
                                  setSaveError("");
                                  setSaveSuccess("");
                                }}
                              />
                              <span>%</span>
                            </label>
                          </td>
                          <td className="align-right">
                            {formatPercentagePoints(difference)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="wallet-asset-goal-cards">
                {currentAssets.map((asset) => {
                  const ticker = asset.ticker.trim().toUpperCase();
                  const currentWeight =
                    asset.price !== null &&
                    Number.isFinite(asset.price) &&
                    currentMarketValue > 0
                      ? (asset.quantity * asset.price / currentMarketValue) * 100
                      : null;
                  const goal = parseAssetGoalInput(goalInputs[asset.ticker] ?? "");
                  const difference =
                    currentWeight !== null &&
                    goal !== null &&
                    Number.isFinite(goal)
                      ? currentWeight - goal
                      : null;
                  return (
                    <article className="wallet-asset-goal-card" key={ticker}>
                      <header>
                        <div>
                          <strong>{ticker}</strong>
                          <span>{asset.name || "Nome não disponível"}</span>
                        </div>
                        <span>{asset.assetClass}</span>
                      </header>
                      <div className="wallet-asset-goal-card-values">
                        <span>Peso atual <strong>{formatSharePercentage(currentWeight)}</strong></span>
                        <span>Diferença <strong>{formatPercentagePoints(difference)}</strong></span>
                      </div>
                      <label className="wallet-asset-goal-field">
                        <span>Minha meta</span>
                        <span className="wallet-asset-goal-input">
                          <input
                            type="text"
                            inputMode="decimal"
                            placeholder={
                              assetGoals[ticker] === undefined
                                ? "Não definida"
                                : "0 a 100"
                            }
                            value={goalInputs[asset.ticker] ?? ""}
                            aria-label={`Minha meta percentual para ${ticker}`}
                            aria-invalid={Number.isNaN(goal)}
                            disabled={isSaving}
                            onChange={(event) => {
                              const inputValue = event.target.value;
                              if (!/^[\d.,]*$/.test(inputValue)) return;
                              setGoalInputs((current) => ({
                                ...current,
                                [asset.ticker]: inputValue,
                              }));
                              setSaveError("");
                              setSaveSuccess("");
                            }}
                          />
                          <span>%</span>
                        </span>
                      </label>
                    </article>
                  );
                })}
              </div>

              {heldClasses.map((assetClass) => {
                const key = assetClassGoalKey[assetClass];
                const target = classGoals[key];
                if (target === undefined) return null;
                const allocated = classTotals.get(key) ?? 0;
                const remaining = Math.max(0, target - allocated);
                return (
                  <p className="wallet-asset-class-summary" key={key}>
                    <strong>{assetClassDisplayName[key]}</strong>
                    <span>Meta da classe: {formatSharePercentage(target)}</span>
                    <span>Distribuído entre ativos: {formatSharePercentage(allocated)}</span>
                    <span>Ainda não distribuído: {formatSharePercentage(remaining)}</span>
                  </p>
                );
              })}

              {hasMissingClassGoals && (
                <p className="wallet-asset-goals-error" role="alert">
                  Defina uma meta para cada classe dos ativos antes de salvar.
                  {" "}<Link href="/planejar-aporte">Definir minha estratégia</Link>
                </p>
              )}
              {invalidAssetGoal && (
                <p className="wallet-asset-goals-error" role="alert">
                  Informe metas entre 0% e 100%, com até duas casas decimais.
                </p>
              )}
              {exceededClass && (
                <p className="wallet-asset-goals-error" role="alert">
                  As metas dos ativos de {assetClassDisplayName[exceededClass.key]} somam{" "}
                  {formatSharePercentage(exceededClass.total)}, mas sua meta para{" "}
                  {assetClassDisplayName[exceededClass.key]} é{" "}
                  {formatSharePercentage(exceededClass.target)}.
                </p>
              )}
              {hasUnsavedChanges && (
                <p className="wallet-asset-goals-unsaved" role="status">
                  Alterações não salvas
                </p>
              )}
              {saveError && (
                <p className="wallet-asset-goals-error" role="alert">{saveError}</p>
              )}
              {saveSuccess && (
                <p className="wallet-asset-goals-success" role="status">
                  {saveSuccess}
                </p>
              )}
              <button
                className="primary-button"
                type="button"
                disabled={!canSave}
                onClick={() => void handleSaveAssetGoals()}
              >
                {isSaving ? "Salvando metas..." : "Salvar metas"}
              </button>
                </>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}

function WalletPageContent({
  assets,
  movements,
  userId,
  walletId,
  totalInvested,
  currentMarketValue,
  quotedCost,
  totalMarketReturn,
  missingQuoteCount,
  marketFieldsLoading,
  marketStatus,
  onRegister,
  onShowMovements,
  onSelectAsset,
  userPlan,
}: {
  assets: DisplayAsset[];
  movements: InvestmentMovement[];
  userId: string;
  walletId: string;
  totalInvested: number;
  currentMarketValue: number;
  quotedCost: number;
  totalMarketReturn: number | null;
  missingQuoteCount: number;
  marketFieldsLoading: boolean;
  marketStatus: "idle" | "loading" | "ready";
  onRegister: () => void;
  onShowMovements: () => void;
  onSelectAsset: (ticker: string) => void;
  userPlan?: UserPlan | null;
}) {
  const isEmpty = movements.length === 0;
  const positions = assets.map((asset) => {
    return {
      asset,
      ...calculateAssetValuation(asset, currentMarketValue),
    };
  });
  const referenceDates = [
    ...new Set(
      assets
        .map((asset) => formatReferenceDate(asset.referenceDate))
        .filter((date): date is string => date !== null),
    ),
  ];
  const referenceText = assets.some((asset) => asset.quoteLoading)
    ? "Carregando datas de referência..."
    : referenceDates.length > 1
      ? "As datas de referência podem variar por ativo."
      : referenceDates.length === 1
        ? `Dados de mercado com referência em ${referenceDates[0]}.`
        : "Data de referência indisponível.";
  const latestMovements = [...movements]
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);
  const quotedPositions = positions.filter((position) => position.marketValue !== null);
  const distribution = walletClasses.map((item) => {
    const classPositions = positions.filter(
      (position) => position.asset.assetClass === item.assetClass,
    );
    const classQuotedPositions = classPositions.filter(
      (position) => position.marketValue !== null,
    );
    const value = classQuotedPositions.reduce(
      (total, position) => total + (position.marketValue ?? 0),
      0,
    );
    const percentage =
      classQuotedPositions.length > 0 && currentMarketValue > 0
        ? (value / currentMarketValue) * 100
        : classPositions.length === 0
          ? 0
          : null;

    return {
      ...item,
      value: classPositions.length > 0 && classQuotedPositions.length === 0
        ? null
        : value,
      percentage,
      partial: classQuotedPositions.length > 0 &&
        classQuotedPositions.length < classPositions.length,
    };
  });
  const concentration = [...quotedPositions].sort(
    (a, b) => (b.marketValue ?? 0) - (a.marketValue ?? 0),
  );

  return (
    <>
      <section className="wallet-page-heading">
        <div>
          <p className="wallet-eyebrow">CARTEIRA DE INVESTIMENTOS</p>
          <h1>Minha Carteira</h1>
          <p className="wallet-page-subtitle">
            Acompanhe suas posições, resultados e distribuição.
          </p>
        </div>
        <button className="primary-button" onClick={onRegister} type="button">
          <Icon name="plus" size={18} /> Registrar investimento
        </button>
      </section>

      {isEmpty ? (
        <section className="wallet-empty-state panel">
          <span className="wallet-empty-icon"><Icon name="wallet" size={25} /></span>
          <h2>Sua carteira ainda está vazia.</h2>
          <p>Registre seu primeiro investimento para começar a acompanhar sua evolução.</p>
          <button className="primary-button" onClick={onRegister} type="button">
            <Icon name="plus" size={17} /> Registrar primeiro investimento
          </button>
        </section>
      ) : (
        <>
          {marketStatus === "ready" && missingQuoteCount > 0 && (
            <p className="market-warning wallet-market-warning" role="status">
              {missingQuoteCount === 1
                ? "1 ativo está sem dados de mercado."
                : `${missingQuoteCount} ativos estão sem dados de mercado.`}
            </p>
          )}

          <section className="metrics-grid wallet-metrics" aria-label="Resumo da carteira">
            <MetricCard
              label="Patrimônio atual"
              value={quotedPositions.length > 0 ? formatCurrency(currentMarketValue) : "—"}
              note="Soma das posições com cotação disponível"
              icon="wallet"
              iconClass="metric-icon-green"
              loading={marketFieldsLoading}
            />
            <MetricCard
              label="Total investido"
              value={formatCurrency(totalInvested)}
              note="Custo das posições atuais"
              icon="assets"
              iconClass="metric-icon-blue"
            />
            <MetricCard
              label="Resultado não realizado"
              value={
                quotedPositions.length > 0
                  ? formatSignedCurrency(currentMarketValue - quotedCost)
                  : "—"
              }
              note="Considera ativos com cotação disponível"
              icon="overview"
              iconClass="metric-icon-purple"
              loading={marketFieldsLoading}
            />
            <MetricCard
              label="Rentabilidade da carteira"
              value={formatPercentage(totalMarketReturn)}
              note="Sobre o custo dos ativos cotados"
              icon="overview"
              iconClass="metric-icon-gold"
              loading={marketFieldsLoading}
            />
            <Link
              href="/gastos"
              className="metric-card metric-card-cta"
              style={{ textDecoration: "none" }}
            >
              <div className="metric-card-content">
                <div className="metric-card-label">Gastos do mês</div>
                <div className="metric-card-value">—</div>
                <div className="metric-card-note">Acompanhe seus gastos</div>
              </div>
              <div className="metric-card-action">Ver gastos →</div>
            </Link>
          </section>

          <section className="panel wallet-positions-panel" aria-labelledby="wallet-positions-title">
            <div className="wallet-section-heading">
              <div>
                <h2 id="wallet-positions-title">Posições</h2>
                <p>Resultados calculados com base nas cotações disponíveis.</p>
              </div>
              <span className="wallet-position-count">
                {assets.length} {assets.length === 1 ? "ativo" : "ativos"}
              </span>
            </div>
            <p className="market-reference wallet-reference">{referenceText}</p>
            {assets.length === 0 ? (
              <p className="wallet-no-positions">
                Não há posições abertas. Suas movimentações continuam disponíveis no histórico.
              </p>
            ) : (
              <>
                <div className="wallet-positions-table-wrap">
                  <table className="wallet-positions-table">
                    <thead>
                      <tr>
                        <th>Ativo</th>
                        <th>Nome</th>
                        <th>Classe</th>
                        <th className="align-right">Quantidade</th>
                        <th className="align-right">Preço médio</th>
                        <th className="align-right">Custo total</th>
                        <th className="align-right">Cotação atual</th>
                        <th className="align-right">Valor atual</th>
                        <th className="align-right">Resultado</th>
                        <th className="align-right">Rentabilidade</th>
                        <th className="align-right">Peso</th>
                      </tr>
                    </thead>
                    <tbody>
                      {positions.map((position) => {
                        const { asset } = position;
                        const resultClass =
                          position.unrealizedResult === null
                            ? ""
                            : position.unrealizedResult >= 0
                              ? "positive-return"
                              : "negative-return";
                        return (
                          <tr key={asset.ticker}>
                            <td>
                              <button
                                className="asset-ticker-button"
                                type="button"
                                onClick={() => onSelectAsset(asset.ticker)}
                              >
                                {asset.ticker}
                              </button>
                            </td>
                            <td className="wallet-company-name">{asset.name || "—"}</td>
                            <td>{asset.assetClass}</td>
                            <td className="align-right">{formatQuantity(asset.quantity)}</td>
                            <td className="align-right">{formatCurrency(asset.average)}</td>
                            <td className="align-right">
                              {position.costValue === null ? "—" : formatCurrency(position.costValue)}
                            </td>
                            <td className="align-right">
                              {asset.quoteLoading && asset.price === null ? (
                                <span className="market-skeleton" aria-label="Carregando cotação" />
                              ) : asset.price === null ? "—" : formatCurrency(asset.price)}
                            </td>
                            <td className="align-right">
                              {asset.quoteLoading ? (
                                <span className="market-skeleton" aria-label="Carregando valor atual" />
                              ) : position.marketValue === null
                                ? "—"
                                : formatCurrency(position.marketValue)}
                            </td>
                            <td className={`align-right ${resultClass}`}>
                              {asset.quoteLoading ? (
                                <span className="market-skeleton" aria-label="Carregando resultado" />
                              ) : formatSignedCurrency(position.unrealizedResult)}
                            </td>
                            <td className={`align-right ${resultClass}`}>
                              {asset.quoteLoading ? (
                                <span className="market-skeleton" aria-label="Carregando rentabilidade" />
                              ) : formatPercentage(position.performance)}
                            </td>
                            <td className="align-right">
                              {asset.quoteLoading ? (
                                <span className="market-skeleton" aria-label="Carregando peso" />
                              ) : asset.price === null
                                ? "—"
                                : formatSharePercentage(position.weight)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="wallet-position-cards">
                  {positions.map((position) => {
                    const { asset } = position;
                    const resultClass =
                      position.unrealizedResult === null
                        ? ""
                        : position.unrealizedResult >= 0
                          ? "positive-return"
                          : "negative-return";
                    return (
                      <article className="wallet-position-card" key={asset.ticker}>
                        <header>
                          <div>
                            <button
                              className="asset-ticker-button"
                              type="button"
                              onClick={() => onSelectAsset(asset.ticker)}
                            >
                              {asset.ticker}
                            </button>
                            <span>{asset.name || "Nome não disponível"}</span>
                          </div>
                          <span className="wallet-position-class">{asset.assetClass}</span>
                        </header>
                        <dl>
                          <div><dt>Quantidade</dt><dd>{formatQuantity(asset.quantity)}</dd></div>
                          <div><dt>Preço médio</dt><dd>{formatCurrency(asset.average)}</dd></div>
                          <div><dt>Custo total</dt><dd>{position.costValue === null ? "—" : formatCurrency(position.costValue)}</dd></div>
                          <div>
                            <dt>Cotação atual</dt>
                            <dd>{asset.quoteLoading && asset.price === null
                              ? <span className="market-skeleton" aria-label="Carregando cotação" />
                              : asset.price === null ? "—" : formatCurrency(asset.price)}</dd>
                          </div>
                          <div>
                            <dt>Valor atual</dt>
                            <dd>{asset.quoteLoading
                              ? <span className="market-skeleton" aria-label="Carregando valor atual" />
                              : position.marketValue === null ? "—" : formatCurrency(position.marketValue)}</dd>
                          </div>
                          <div>
                            <dt>Resultado</dt>
                            <dd className={resultClass}>{asset.quoteLoading
                              ? <span className="market-skeleton" aria-label="Carregando resultado" />
                              : formatSignedCurrency(position.unrealizedResult)}</dd>
                          </div>
                          <div>
                            <dt>Rentabilidade</dt>
                            <dd className={resultClass}>{asset.quoteLoading
                              ? <span className="market-skeleton" aria-label="Carregando rentabilidade" />
                              : formatPercentage(position.performance)}</dd>
                          </div>
                          <div>
                            <dt>Peso na carteira</dt>
                            <dd>{asset.quoteLoading
                              ? <span className="market-skeleton" aria-label="Carregando peso" />
                              : asset.price === null ? "—" : formatSharePercentage(position.weight)}</dd>
                          </div>
                        </dl>
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </section>

          <AssetGoalsSection
            assets={assets}
            currentMarketValue={currentMarketValue}
            userId={userId}
            walletId={walletId}
            userPlan={userPlan}
          />

          <div className="wallet-insights-grid">
            <section className="panel wallet-insight-panel" aria-labelledby="class-distribution-title">
              <div className="wallet-section-heading">
                <div>
                  <h2 id="class-distribution-title">Distribuição por classe</h2>
                  <p>Participação pelo valor atual dos ativos cotados.</p>
                </div>
              </div>
              <div className="wallet-class-list">
                {distribution.map((item) => (
                  <div className="wallet-class-row" key={item.assetClass}>
                    <div className="wallet-class-label">
                      <span>{item.label}</span>
                      <strong>{item.value === null ? "—" : formatCurrency(item.value)}</strong>
                    </div>
                    <div className="wallet-class-track" aria-hidden="true">
                      <span
                        style={{
                          width: item.percentage === null
                            ? "0%"
                            : `${Math.max(0, Math.min(100, item.percentage))}%`,
                          backgroundColor: item.color,
                        }}
                      />
                    </div>
                    <div className="wallet-class-foot">
                      <span>{item.partial ? "Parcial · há ativo sem cotação" : " "}</span>
                      <strong>{formatSharePercentage(item.percentage)}</strong>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="panel wallet-insight-panel" aria-labelledby="asset-concentration-title">
              <div className="wallet-section-heading">
                <div>
                  <h2 id="asset-concentration-title">Concentração por ativo</h2>
                  <p>Peso calculado sobre o patrimônio cotado.</p>
                </div>
              </div>
              {concentration.length === 0 ? (
                <p className="wallet-no-positions">A concentração estará disponível quando houver cotações.</p>
              ) : (
                <div className="wallet-concentration-list">
                  {concentration.map(({ asset, weight }) => (
                    <div className="wallet-concentration-row" key={asset.ticker}>
                      <div>
                        <button
                          className="asset-ticker-button"
                          type="button"
                          onClick={() => onSelectAsset(asset.ticker)}
                        >
                          {asset.ticker}
                        </button>
                        <strong>{formatSharePercentage(weight)}</strong>
                      </div>
                      <div className="wallet-class-track" aria-hidden="true">
                        <span
                          style={{
                            width: weight === null
                              ? "0%"
                              : `${Math.max(0, Math.min(100, weight))}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <section className="panel wallet-movements-panel" aria-labelledby="latest-movements-title">
            <div className="wallet-section-heading">
              <div>
                <h2 id="latest-movements-title">Últimas movimentações</h2>
                <p>Suas 5 operações mais recentes.</p>
              </div>
              <button
                className="text-link movement-trigger"
                type="button"
                onClick={onShowMovements}
              >
                Ver todas <Icon name="arrow" size={15} />
              </button>
            </div>
            <div className="wallet-latest-table-wrap">
              <table className="wallet-latest-table">
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Operação</th>
                    <th>Ativo</th>
                    <th className="align-right">Quantidade</th>
                    <th className="align-right">Preço</th>
                    <th className="align-right">Valor total</th>
                  </tr>
                </thead>
                <tbody>
                  {latestMovements.map((movement) => (
                    <tr key={movement.id}>
                      <td>{formatReferenceDate(movement.date) ?? "—"}</td>
                      <td>
                        <span className={`movement-badge ${movement.type}`}>
                          {movement.type === "compra" ? "Compra" : "Venda"}
                        </span>
                      </td>
                      <td className="history-ticker">{movement.ticker}</td>
                      <td className="align-right">{formatQuantity(movement.quantity)}</td>
                      <td className="align-right">{formatCurrency(movement.unitPrice)}</td>
                      <td className="align-right value-cell">{formatCurrency(movement.totalValue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </>
  );
}

function AllocationPlannerPage({
  assets,
  movementsCount,
  marketStatus,
  userId,
  walletId,
}: {
  assets: DisplayAsset[];
  movementsCount: number;
  marketStatus: "idle" | "loading" | "ready";
  userId: string;
  walletId: string;
}) {
  const [goalInputs, setGoalInputs] = useState(
    { acao: "", fii: "", etf: "", renda_fixa: "" },
  );
  const [goalLoadStatus, setGoalLoadStatus] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [goalLoadError, setGoalLoadError] = useState("");
  const [goalSaveError, setGoalSaveError] = useState("");
  const [goalSaveSuccess, setGoalSaveSuccess] = useState("");
  const [isSavingGoals, setIsSavingGoals] = useState(false);
  const [savedGoals, setSavedGoals] = useState<AllocationValues | null>(null);
  const [hasSupabaseGoals, setHasSupabaseGoals] = useState(false);
  const [legacyGoals, setLegacyGoals] = useState<AllocationValues | null>(null);
  const [migrationChoice, setMigrationChoice] = useState<
    "pending" | "standard" | null
  >(null);
  const [amountInput, setAmountInput] = useState("");
  const [distributionInputs, setDistributionInputs] = useState<
    Record<AllocationClass, string>
  >({ acao: "", fii: "", etf: "", renda_fixa: "" });
  const [assetGoalsByTicker, setAssetGoalsByTicker] = useState<
    Record<string, number>
  >({});
  const [assetGoalsStatus, setAssetGoalsStatus] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [assetGoalsError, setAssetGoalsError] = useState("");
  const [assetDistributionOverrides, setAssetDistributionOverrides] = useState<
    Record<string, string>
  >({});
  const [expandedAssetClasses, setExpandedAssetClasses] = useState<
    Partial<Record<AllocationClass, boolean>>
  >({});
  const [assetDistributionError, setAssetDistributionError] = useState("");
  const [simulation, setSimulation] = useState<AllocationValues | null>(null);
  const [plannerError, setPlannerError] = useState("");
  const [distributionError, setDistributionError] = useState("");
  const [isSaved, setIsSaved] = useState(false);
  const [isSavingPlan, setIsSavingPlan] = useState(false);
  const [planSaveError, setPlanSaveError] = useState("");
  const [plans, setPlans] = useState<AllocationPlan[]>([]);
  const [plansStatus, setPlansStatus] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [plansError, setPlansError] = useState("");
  const [selectedPlan, setSelectedPlan] = useState<AllocationPlan | null>(null);
  const [confirmingPlanId, setConfirmingPlanId] = useState<string | null>(null);
  const [deletingPlanId, setDeletingPlanId] = useState<string | null>(null);
  const [planDeleteError, setPlanDeleteError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.resolve().then(async () => {
      const { data, error } = await getSupabaseClient()
        .from("metas_alocacao")
        .select("classe, percentual")
        .eq("user_id", userId)
        .eq("carteira_id", walletId);
      if (!active) return;
      if (error) {
        setGoalLoadStatus("error");
        setGoalLoadError(
          "Não foi possível carregar sua estratégia. Tente novamente.",
        );
        return;
      }

      const rows = (data ?? []) as {
        classe: string;
        percentual: number | string;
      }[];
      if (rows.length > 0) {
        const loadedGoals = mapDatabaseGoals(rows);
        if (!loadedGoals) {
          setGoalLoadStatus("error");
          setGoalLoadError(
            "Não foi possível interpretar as metas salvas. Tente novamente.",
          );
          return;
        }
        setGoalInputs(allocationInputsFromGoals(loadedGoals));
        setSavedGoals(loadedGoals);
        setHasSupabaseGoals(true);
        setLegacyGoals(null);
        setMigrationChoice(null);
      } else {
        const localGoals = readLegacyAllocationGoals();
        setGoalInputs(
          allocationInputsFromGoals(
            localGoals.status === "valid"
              ? localGoals.goals
              : defaultAllocationGoals,
          ),
        );
        setSavedGoals(null);
        setHasSupabaseGoals(false);
        setLegacyGoals(
          localGoals.status === "valid" ? localGoals.goals : null,
        );
        setMigrationChoice(
          localGoals.status === "valid" ? "pending" : "standard",
        );
        if (localGoals.status === "error") {
          setGoalSaveError(
            "Não foi possível acessar a estratégia salva neste dispositivo.",
          );
        }
      }
      setGoalLoadStatus("ready");
    }).catch(() => {
      if (!active) return;
      setGoalLoadStatus("error");
      setGoalLoadError(
        "Não foi possível carregar sua estratégia. Tente novamente.",
      );
    });
    return () => {
      active = false;
    };
  }, [userId, walletId]);

  useEffect(() => {
    let active = true;
    void Promise.resolve()
      .then(async () => {
        if (!active) return;
        setAssetGoalsByTicker({});
        setAssetGoalsStatus("loading");
        setAssetGoalsError("");
        setAssetDistributionOverrides({});
        setExpandedAssetClasses({});
        const { data, error } = await getSupabaseClient()
          .from("metas_ativos")
          .select("ticker, percentual")
          .eq("user_id", userId)
          .eq("carteira_id", walletId);
        if (!active) return;
        if (error) {
          setAssetGoalsStatus("error");
          setAssetGoalsError(
            "Não foi possível carregar as metas por ativo. A simulação por classe continua disponível.",
          );
          return;
        }

        const metas: Record<string, number> = {};
        for (const row of (data ?? []) as {
          ticker: string;
          percentual: number | string;
        }[]) {
          const ticker = normalizeTicker(row.ticker);
          const percentage = Number(row.percentual);
          if (
            !ticker ||
            !Number.isFinite(percentage) ||
            percentage < 0 ||
            percentage > 100
          ) {
            setAssetGoalsStatus("error");
            setAssetGoalsError(
              "Não foi possível interpretar as metas por ativo. A simulação por classe continua disponível.",
            );
            return;
          }
          metas[ticker] = percentage;
        }
        setAssetGoalsByTicker(metas);
        setAssetGoalsStatus("ready");
      })
      .catch(() => {
        if (!active) return;
        setAssetGoalsStatus("error");
        setAssetGoalsError(
          "Não foi possível carregar as metas por ativo. A simulação por classe continua disponível.",
        );
      });

    return () => {
      active = false;
    };
  }, [userId, walletId]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(async () => {
      const { data, error } = await getSupabaseClient()
        .from("planejamentos")
        .select("id, valor_aporte, metas, distribuicao, created_at")
        .eq("user_id", userId)
        .eq("carteira_id", walletId)
        .order("created_at", { ascending: false })
        .limit(5);
      if (!active) return;
      if (error) {
        setPlansStatus("error");
        setPlansError(
          "Não foi possível carregar os planejamentos recentes.",
        );
        return;
      }
      const loadedPlans = ((data ?? []) as {
        id: string;
        valor_aporte: number | string;
        metas: unknown;
        distribuicao: unknown;
        created_at: string;
      }[])
        .map(mapDatabasePlan)
        .filter((plan): plan is AllocationPlan => plan !== null);
      setPlans(loadedPlans);
      setPlansStatus("ready");
    }).catch(() => {
      if (!active) return;
      setPlansStatus("error");
      setPlansError(
        "Não foi possível carregar os planejamentos recentes.",
      );
    });
    return () => {
      active = false;
    };
  }, [userId, walletId]);

  const goals = parseAllocationInputs(goalInputs);
  const goalsChanged =
    goals !== null &&
    savedGoals !== null &&
    allocationClassKeys.some(
      (assetClass) => goals[assetClass] !== savedGoals[assetClass],
    );
  const migrationPending =
    !hasSupabaseGoals && legacyGoals !== null && migrationChoice === "pending";

  const goalTotal = goals ? getAllocationGoalTotal(goals) : null;
  const goalsAreBalanced =
    goals !== null &&
    goalTotal !== null &&
    Math.abs(goalTotal - 100) <= 0.000001;
  const amount = parseBrlAmount(amountInput);
  const amountIsValid =
    amount !== null && amount > 0 && toCurrencyCents(amount) > 0;

  const currentValues: AllocationValues = {
    acao: 0,
    fii: 0,
    etf: 0,
    renda_fixa: 0,
  };
  for (const asset of assets) {
    if (asset.price === null || !Number.isFinite(asset.price)) continue;
    const value = asset.quantity * asset.price;
    if (!Number.isFinite(value) || value < 0) continue;
    const key = plannerClassKeyByAssetClass[asset.assetClass];
    currentValues[key] += value;
  }
  const currentPortfolioValue = allocationClassKeys.reduce(
    (total, assetClass) => total + currentValues[assetClass],
    0,
  );
  const missingQuoteCount = assets.filter(
    (asset) => asset.price === null || !Number.isFinite(asset.price),
  ).length;
  const marketFieldsLoading = assets.some((asset) => asset.quoteLoading);
  const allCurrentValuesAvailable =
    assets.length === 0 || currentPortfolioValue > 0;
  const marketReady =
    assets.length === 0 ||
    (marketStatus === "ready" && !marketFieldsLoading);
  const canSimulate =
    movementsCount > 0 &&
    goalLoadStatus === "ready" &&
    amountIsValid &&
    goalsAreBalanced &&
    marketReady &&
    allCurrentValuesAvailable;

  const parsedDistribution: Record<AllocationClass, number | null> = {
    acao: parseBrlAmount(distributionInputs.acao),
    fii: parseBrlAmount(distributionInputs.fii),
    etf: parseBrlAmount(distributionInputs.etf),
    renda_fixa: parseBrlAmount(distributionInputs.renda_fixa),
  };
  const distributionIsValid = allocationClassKeys.every(
    (assetClass) => parsedDistribution[assetClass] !== null,
  );
  const distributedCents = allocationClassKeys.reduce(
    (total, assetClass) =>
      total + toCurrencyCents(parsedDistribution[assetClass] ?? 0),
    0,
  );
  const contributionCents = amountIsValid ? toCurrencyCents(amount) : 0;
  const projectedTotalForAssets =
    currentPortfolioValue + contributionCents / 100;
  const assetClassCalculations = new Map<
    AllocationClass,
    {
      entries: {
        asset: DisplayAsset;
        ticker: string;
        goal: number;
        currentValue: number | null;
        targetValue: number;
        allocation: number;
        currentWeight: number | null;
        projectedWeight: number | null;
        aboveGoal: boolean;
      }[];
      amountCents: number;
      distributedCents: number;
      remainingCents: number;
      hasInvalidValues: boolean;
      goalError: boolean;
    }
  >();

  for (const assetClass of allocationClassKeys) {
    const classDefinition = plannerClasses.find(
      (item) => item.key === assetClass,
    );
    const classAssets = assets.filter(
      (asset) =>
        classDefinition?.assetClass === asset.assetClass &&
        asset.quantity > 0 &&
        assetGoalsByTicker[normalizeTicker(asset.ticker)] !== undefined,
    );
    const classAssetGoals = Object.fromEntries(
      classAssets.map((asset) => [
        normalizeTicker(asset.ticker),
        assetGoalsByTicker[normalizeTicker(asset.ticker)],
      ]),
    );
    const classAssetValues = Object.fromEntries(
      classAssets.map((asset) => {
        const ticker = normalizeTicker(asset.ticker);
        const marketValue =
          asset.price !== null && Number.isFinite(asset.price)
            ? asset.quantity * asset.price
            : null;
        return [ticker, marketValue];
      }),
    );
    const amountValue = parsedDistribution[assetClass] ?? 0;
    const amountCents = toCurrencyCents(amountValue);
    let defaultAllocation: Record<string, number> = {};
    let goalError = false;
    if (
      classAssets.length > 0 &&
      assetGoalsStatus === "ready" &&
      goals !== null
    ) {
      try {
        defaultAllocation = calcularDistribuicaoPorAtivo(
          amountValue,
          classAssetValues,
          projectedTotalForAssets,
          classAssetGoals,
          goals[assetClass],
        ).distribution;
      } catch {
        goalError = true;
      }
    }

    const entries = classAssets.map((asset) => {
      const ticker = normalizeTicker(asset.ticker);
      const goal = assetGoalsByTicker[ticker];
      const currentValue = classAssetValues[ticker];
      const rawOverride = assetDistributionOverrides[ticker];
      const parsedOverride =
        rawOverride === undefined ? null : parseBrlAmount(rawOverride);
      const hasInvalidInput =
        rawOverride !== undefined &&
        rawOverride.trim() !== "" &&
        parsedOverride === null;
      const allocation =
        rawOverride === undefined
          ? defaultAllocation[ticker] ?? 0
          : parsedOverride ?? 0;
      const targetValue = toCurrencyCents(
        (projectedTotalForAssets * goal) / 100,
      ) / 100;
      const currentWeight =
        currentValue !== null && currentPortfolioValue > 0
          ? (currentValue / currentPortfolioValue) * 100
          : null;
      const projectedWeight =
        currentValue !== null && projectedTotalForAssets > 0
          ? ((currentValue + allocation) / projectedTotalForAssets) * 100
          : null;
      return {
        asset,
        ticker,
        goal,
        currentValue,
        targetValue,
        allocation,
        currentWeight,
        projectedWeight,
        hasInvalidInput,
        aboveGoal:
          currentValue !== null &&
          toCurrencyCents(currentValue) > toCurrencyCents(targetValue),
      };
    });
    const distributedCents = entries.reduce(
      (total, entry) =>
        total + (Number.isFinite(entry.allocation)
          ? toCurrencyCents(entry.allocation)
          : 0),
      0,
    );
    const hasInvalidValues =
      distributedCents > amountCents ||
      entries.some(
        (entry) =>
          entry.hasInvalidInput ||
          !Number.isFinite(entry.allocation) ||
          entry.allocation < 0,
      );
    assetClassCalculations.set(assetClass, {
      entries,
      amountCents,
      distributedCents,
      remainingCents: Math.max(0, amountCents - distributedCents),
      hasInvalidValues,
      goalError,
    });
  }

  const assetDistributionsAreValid = [...assetClassCalculations.values()].every(
    (result) => !result.hasInvalidValues && !result.goalError,
  );
  const remainingCents = Math.max(0, contributionCents - distributedCents);
  const distributionExceedsContribution =
    distributedCents > contributionCents;
  const canSave =
    simulation !== null &&
    goals !== null &&
    goalsAreBalanced &&
    distributionIsValid &&
    !distributionExceedsContribution &&
    remainingCents === 0 &&
    assetDistributionsAreValid &&
    assetGoalsStatus === "ready" &&
    amountIsValid;
  const projectedPortfolioValue =
    currentPortfolioValue + distributedCents / 100;

  function invalidateSimulation() {
    setSimulation(null);
    setDistributionInputs({ acao: "", fii: "", etf: "", renda_fixa: "" });
    setAssetDistributionOverrides({});
    setExpandedAssetClasses({});
    setDistributionError("");
    setAssetDistributionError("");
    setPlannerError("");
    setIsSaved(false);
    setPlanSaveError("");
  }

  function handleGoalChange(assetClass: AllocationClass, value: string) {
    const nextInputs = { ...goalInputs, [assetClass]: value };
    setGoalInputs(nextInputs);
    if (migrationPending) {
      setMigrationChoice("standard");
    }
    setGoalSaveError("");
    setGoalSaveSuccess("");
    invalidateSimulation();
  }

  async function saveGoals(nextGoals: AllocationValues, importing: boolean) {
    if (isSavingGoals || goalLoadStatus !== "ready") return;
    setIsSavingGoals(true);
    setGoalSaveError("");
    setGoalSaveSuccess("");
    try {
      const supabase = getSupabaseClient();
      const records = allocationClassKeys.map((assetClass) => ({
        user_id: userId,
        carteira_id: walletId,
        classe: assetClass,
        percentual: nextGoals[assetClass],
      }));

      if (importing) {
        const { data: existing, error: existingError } = await supabase
          .from("metas_alocacao")
          .select("classe, percentual")
          .eq("user_id", userId)
          .eq("carteira_id", walletId);
        if (existingError) {
          setGoalSaveError(
            "Não foi possível confirmar se já existe uma estratégia. Tente novamente.",
          );
          return;
        }
        if (existing && existing.length > 0) {
          const currentGoals = mapDatabaseGoals(
            existing as { classe: string; percentual: number | string }[],
          );
          if (currentGoals) {
            setGoalInputs(allocationInputsFromGoals(currentGoals));
            setSavedGoals(currentGoals);
            setHasSupabaseGoals(true);
            setLegacyGoals(null);
            setMigrationChoice(null);
          }
          setGoalSaveError(
            "Já existe uma estratégia salva. Ela foi mantida sem alterações.",
          );
          return;
        }
        const { error } = await supabase
          .from("metas_alocacao")
          .insert(records);
        if (error) {
          setGoalSaveError(
            "Não foi possível importar a estratégia. Atualize os dados e tente novamente.",
          );
          return;
        }
      } else {
        const { error } = await supabase
          .from("metas_alocacao")
          .upsert(records, { onConflict: "carteira_id,classe" });
        if (error) {
          setGoalSaveError(
            "Não foi possível salvar sua estratégia. Verifique os valores e tente novamente.",
          );
          return;
        }
      }

      setSavedGoals(nextGoals);
      setHasSupabaseGoals(true);
      setLegacyGoals(null);
      setMigrationChoice(null);
      setGoalSaveSuccess("Estratégia salva com sucesso.");
      if (!removeLegacyAllocationGoals()) {
        setGoalSaveError(
          "Estratégia salva, mas não foi possível remover a cópia antiga deste dispositivo.",
        );
      }
      setPlannerError("");
      setIsSaved(false);
      setSimulation(null);
      setDistributionInputs({ acao: "", fii: "", etf: "", renda_fixa: "" });
      setAssetDistributionOverrides({});
      setExpandedAssetClasses({});
    } catch {
      setGoalSaveError(
        "Não foi possível salvar sua estratégia. Tente novamente.",
      );
    } finally {
      setIsSavingGoals(false);
    }
  }

  function handleSaveGoals() {
    if (
      !goals ||
      !goalsAreBalanced ||
      allocationClassKeys.some(
        (assetClass) => goals[assetClass] < 0 || goals[assetClass] > 100,
      )
    ) {
      setGoalSaveError("As metas precisam totalizar 100%.");
      return;
    }
    void saveGoals(goals, false);
  }

  function handleImportLegacyGoals() {
    if (!legacyGoals || !migrationPending) return;
    const total = getAllocationGoalTotal(legacyGoals);
    if (Math.abs(total - 100) > 0.000001) {
      setGoalSaveError("A estratégia deste dispositivo não é válida para importar.");
      return;
    }
    void saveGoals(legacyGoals, true);
  }

  function handleUseDefaultGoals() {
    setGoalInputs(allocationInputsFromGoals(defaultAllocationGoals));
    setMigrationChoice("standard");
    setGoalSaveError("");
    setGoalSaveSuccess("");
    invalidateSimulation();
  }

  function handleSimulation() {
    setPlannerError("");
    setDistributionError("");
    setIsSaved(false);
    if (!canSimulate || amount === null || goals === null) {
      if (movementsCount === 0) {
        setPlannerError(
          "Registre investimentos para simular com base na sua carteira.",
        );
      } else if (!amountIsValid) {
        setPlannerError("Informe um valor de aporte de pelo menos R$ 0,01.");
      } else if (!goalsAreBalanced) {
        setPlannerError("As metas precisam totalizar 100%.");
      } else if (!marketReady) {
        setPlannerError("Aguarde o carregamento das cotações para simular.");
      } else {
        setPlannerError(
          "Não há cotações disponíveis para calcular a distribuição atual.",
        );
      }
      return;
    }

    try {
      const result = calcularDistribuicaoAporte(amount, currentValues, goals);
      setSimulation(result);
      setAssetDistributionOverrides({});
      setExpandedAssetClasses({});
      setAssetDistributionError("");
      setDistributionInputs({
        acao: formatAmountInput(result.acao),
        fii: formatAmountInput(result.fii),
        etf: formatAmountInput(result.etf),
        renda_fixa: formatAmountInput(result.renda_fixa),
      });
    } catch {
      setSimulation(null);
      setPlannerError("Não foi possível calcular a simulação. Revise os valores.");
    }
  }

  function handleDistributionChange(
    assetClass: AllocationClass,
    value: string,
  ) {
    const parsedValue = parseBrlAmount(value);
    if (value.trim() && parsedValue === null) {
      setDistributionError("Informe um valor válido para cada classe.");
      return;
    }

    if (parsedValue !== null && amountIsValid) {
      const otherClassesCents = allocationClassKeys
        .filter((key) => key !== assetClass)
        .reduce(
          (total, key) =>
            total + toCurrencyCents(parseBrlAmount(distributionInputs[key]) ?? 0),
          0,
        );
      if (otherClassesCents + toCurrencyCents(parsedValue) > contributionCents) {
        setDistributionError("A distribuição não pode ultrapassar o valor do aporte.");
        return;
      }
    }

    setDistributionInputs((current) => ({ ...current, [assetClass]: value }));
    setAssetDistributionOverrides((current) => {
      const next = { ...current };
      for (const asset of assets) {
        if (plannerClassKeyByAssetClass[asset.assetClass] === assetClass) {
          delete next[normalizeTicker(asset.ticker)];
        }
      }
      return next;
    });
    setDistributionError("");
    setAssetDistributionError("");
    setIsSaved(false);
  }

  function handleAssetDistributionChange(
    assetClass: AllocationClass,
    ticker: string,
    value: string,
  ) {
    const parsedValue = parseBrlAmount(value);
    if (value.trim() && parsedValue === null) {
      setAssetDistributionError("Informe um valor válido para cada ativo.");
      return;
    }

    const classCalculation = assetClassCalculations.get(assetClass);
    const classAmountCents = classCalculation?.amountCents ?? 0;
    const otherAssetsCents = (classCalculation?.entries ?? [])
      .filter((entry) => entry.ticker !== ticker)
      .reduce(
        (total, entry) =>
          total + toCurrencyCents(Number.isFinite(entry.allocation) ? entry.allocation : 0),
        0,
      );
    if (
      parsedValue !== null &&
      otherAssetsCents + toCurrencyCents(parsedValue) > classAmountCents
    ) {
      setAssetDistributionError(
        "A distribuição entre ativos não pode ultrapassar o valor destinado à classe.",
      );
      return;
    }

    setAssetDistributionOverrides((current) => ({
      ...current,
      [ticker]: value,
    }));
    setAssetDistributionError("");
    setPlanSaveError("");
    setIsSaved(false);
  }

  async function handleSavePlanning() {
    if (!canSave || amount === null || goals === null) return;

    const classDistribution: AllocationValues = {
      acao: toCurrencyCents(parsedDistribution.acao ?? 0) / 100,
      fii: toCurrencyCents(parsedDistribution.fii ?? 0) / 100,
      etf: toCurrencyCents(parsedDistribution.etf ?? 0) / 100,
      renda_fixa: toCurrencyCents(parsedDistribution.renda_fixa ?? 0) / 100,
    };
    const assetDistribution: Partial<
      Record<AllocationClass, Record<string, number>>
    > = {};
    for (const assetClass of allocationClassKeys) {
      const calculation = assetClassCalculations.get(assetClass);
      if (!calculation || calculation.entries.length === 0) continue;
      assetDistribution[assetClass] = Object.fromEntries(
        calculation.entries.map((entry) => [
          entry.ticker,
          toCurrencyCents(entry.allocation) / 100,
        ]),
      );
    }
    const distribution: AllocationDistribution = {
      classes: classDistribution,
      assets: assetDistribution,
    };
    setIsSavingPlan(true);
    setPlanSaveError("");
    try {
      const { data, error } = await getSupabaseClient()
        .from("planejamentos")
        .insert({
          user_id: userId,
          carteira_id: walletId,
          valor_aporte: contributionCents / 100,
          metas: goals,
          distribuicao: distribution,
        })
        .select("id, valor_aporte, metas, distribuicao, created_at")
        .single();
      if (error || !data) {
        setPlanSaveError(
          "Não foi possível salvar o planejamento. Tente novamente.",
        );
        setIsSaved(false);
        return;
      }
      const savedPlan = mapDatabasePlan(data as {
        id: string;
        valor_aporte: number | string;
        metas: unknown;
        distribuicao: unknown;
        created_at: string;
      });
      if (!savedPlan) {
        setPlanSaveError(
          "O planejamento foi enviado, mas não foi possível confirmar o registro.",
        );
        setIsSaved(false);
        return;
      }

      setPlans((current) =>
        [savedPlan, ...current.filter((plan) => plan.id !== savedPlan.id)].slice(
          0,
          5,
        ),
      );
      setPlansStatus("ready");
      setPlansError("");
      removeLegacyLatestPlan();
      setPlannerError("");
      setIsSaved(true);
    } catch {
      setPlanSaveError(
        "Não foi possível salvar o planejamento. Tente novamente.",
      );
      setIsSaved(false);
    } finally {
      setIsSavingPlan(false);
    }
  }

  async function handleDeletePlan(plan: AllocationPlan) {
    if (confirmingPlanId !== plan.id || deletingPlanId !== null) return;
    setDeletingPlanId(plan.id);
    setPlanDeleteError("");
    try {
      const { data, error } = await getSupabaseClient()
        .from("planejamentos")
        .delete()
        .eq("id", plan.id)
        .eq("user_id", userId)
        .eq("carteira_id", walletId)
        .select("id");
      if (error || !data || data.length === 0) {
        setPlanDeleteError(
          "Não foi possível excluir o planejamento. Tente novamente.",
        );
        return;
      }
      setPlans((current) => current.filter((item) => item.id !== plan.id));
      setSelectedPlan(null);
      setConfirmingPlanId(null);
    } catch {
      setPlanDeleteError(
        "Não foi possível excluir o planejamento. Tente novamente.",
      );
    } finally {
      setDeletingPlanId(null);
    }
  }

  return (
    <>
      <section className="planner-page-heading">
        <div>
          <p className="wallet-eyebrow">ESTRATÉGIA PESSOAL</p>
          <h1>Planejar Aporte</h1>
          <p className="wallet-page-subtitle">
            Simule como distribuir um novo aporte de acordo com as metas definidas por você.
          </p>
        </div>
      </section>

      <p className="planner-disclaimer" role="note">
        O Aportei organiza sua estratégia com base nas metas que você definiu. As simulações não constituem recomendação de investimento.
      </p>

      {movementsCount === 0 && (
        <section className="planner-empty-notice" role="status">
          <p>
            Primeiro registre seus investimentos para planejar um aporte com base na sua carteira.
          </p>
          <Link className="secondary-button" href="/carteira">
            Ir para Minha Carteira
          </Link>
        </section>
      )}

      <div className="planner-setup-grid">
        <section className="panel planner-card" aria-labelledby="planner-amount-title">
          <div className="wallet-section-heading">
            <div>
              <h2 id="planner-amount-title">Quanto você pretende aportar?</h2>
              <p>Informe o valor que deseja simular.</p>
            </div>
          </div>
          <label className="planner-amount-field">
            <span>Valor do aporte</span>
            <span className="money-input">
              <span>R$</span>
              <input
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="1.500,00"
                value={amountInput}
                aria-invalid={Boolean(amountInput) && !amountIsValid}
                onBlur={() => {
                  const parsedAmount = parseBrlAmount(amountInput);
                  if (parsedAmount !== null) {
                    setAmountInput(formatAmountInput(parsedAmount));
                  }
                }}
                onChange={(event) => {
                  handleBrlInputChange(event, setAmountInput);
                  invalidateSimulation();
                }}
              />
            </span>
          </label>
          <button
            className="primary-button planner-simulate-button"
            type="button"
            disabled={!canSimulate}
            onClick={handleSimulation}
          >
            Simular aporte
          </button>
          {amountInput && !amountIsValid && (
            <p className="planner-inline-error" role="alert">
              Informe um valor válido de pelo menos R$ 0,01.
            </p>
          )}
        </section>

        <section className="panel planner-card" aria-labelledby="planner-goals-title">
          <div className="wallet-section-heading">
            <div>
              <h2 id="planner-goals-title">Minha estratégia</h2>
              <p>Defina percentuais por classe de ativo.</p>
            </div>
          </div>
          {goalLoadStatus === "loading" && (
            <p className="planner-adjustment-help" role="status">
              Carregando suas metas...
            </p>
          )}
          {goalLoadError && (
            <p className="planner-inline-error" role="alert">{goalLoadError}</p>
          )}
          <div className="planner-goal-grid">
            {plannerClasses.map((item) => (
              <label className="planner-goal-field" key={item.key}>
                <span className="planner-goal-name">
                  <i style={{ backgroundColor: item.color }} />
                  {item.label}
                </span>
                <span className="planner-percent-input">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={goalInputs[item.key]}
                    aria-label={`Meta percentual para ${item.label}`}
                    aria-invalid={goals === null}
                    disabled={goalLoadStatus !== "ready" || isSavingGoals}
                    onChange={(event) => handleGoalChange(item.key, event.target.value)}
                  />
                  <span>%</span>
                </span>
              </label>
            ))}
          </div>
          <p
            className={`planner-goal-total${goalsAreBalanced ? " balanced" : " unbalanced"}`}
            aria-live="polite"
          >
            Total das metas: {goalTotal === null ? "—" : formatSharePercentage(goalTotal)}
          </p>
          {goalLoadStatus === "ready" && !goalsAreBalanced && (
            <p className="planner-inline-error" role="alert">
              As metas precisam totalizar 100%.
            </p>
          )}
          <p className="planner-adjustment-help">
            Esta simulação utiliza as metas exibidas acima.
          </p>
          {migrationPending && (
            <div className="planner-migration-notice" role="status">
              <p>Encontramos uma estratégia salva neste dispositivo.</p>
              <div className="planner-result-actions">
                <button
                  className="secondary-button"
                  type="button"
                  disabled={isSavingGoals || !goalsAreBalanced}
                  onClick={handleImportLegacyGoals}
                >
                  {isSavingGoals ? "Importando..." : "Importar estratégia"}
                </button>
                <button
                  className="secondary-button"
                  type="button"
                  disabled={isSavingGoals}
                  onClick={handleUseDefaultGoals}
                >
                  Usar estratégia padrão
                </button>
              </div>
            </div>
          )}
          {hasSupabaseGoals && goalsChanged && (
            <p className="planner-inline-warning" role="status">
              Alterações não salvas
            </p>
          )}
          {goalSaveSuccess && (
            <p className="planner-saved-message" role="status">
              {goalSaveSuccess}
            </p>
          )}
          {goalSaveError && (
            <p className="planner-inline-error" role="alert">{goalSaveError}</p>
          )}
          {goalLoadStatus === "ready" && !migrationPending &&
            (!hasSupabaseGoals || goalsChanged) && (
              <button
                className="primary-button planner-simulate-button"
                type="button"
                disabled={
                  isSavingGoals ||
                  !goalsAreBalanced ||
                  goalLoadStatus !== "ready"
                }
                onClick={handleSaveGoals}
              >
                {isSavingGoals
                  ? "Salvando estratégia..."
                  : hasSupabaseGoals
                    ? "Salvar alterações"
                    : "Salvar minha estratégia"}
              </button>
            )}
        </section>
      </div>

      <section className="panel planner-card planner-current-card" aria-labelledby="planner-current-title">
        <div className="wallet-section-heading">
          <div>
            <h2 id="planner-current-title">Situação atual</h2>
            <p>Distribuição da carteira cotada em relação às metas.</p>
          </div>
          {marketFieldsLoading && (
            <span className="planner-market-loading" role="status">Carregando cotações...</span>
          )}
        </div>
        {marketStatus === "ready" && missingQuoteCount > 0 && (
          <p className="planner-market-warning" role="status">
            Alguns ativos não puderam ser considerados na distribuição por falta de cotação.
          </p>
        )}
        <div className="planner-current-table-wrap">
          <table className="planner-current-table">
            <thead>
              <tr>
                <th>Classe</th>
                <th className="align-right">Atual</th>
                <th className="align-right">Meta</th>
                <th className="align-right">Diferença</th>
              </tr>
            </thead>
            <tbody>
              {plannerClasses.map((item) => {
                const currentPercentage =
                  currentPortfolioValue > 0
                    ? (currentValues[item.key] / currentPortfolioValue) * 100
                    : assets.length === 0
                      ? 0
                      : null;
                const targetPercentage = goals?.[item.key] ?? null;
                const difference =
                  currentPercentage !== null && targetPercentage !== null
                    ? currentPercentage - targetPercentage
                    : null;
                return (
                  <tr key={item.key}>
                    <td>
                      <span className="planner-table-class">
                        <i style={{ backgroundColor: item.color }} />
                        {item.label}
                      </span>
                    </td>
                    <td className="align-right">
                      {marketFieldsLoading
                        ? <span className="market-skeleton" aria-label="Carregando percentual atual" />
                        : formatSharePercentage(currentPercentage)}
                    </td>
                    <td className="align-right">{formatSharePercentage(targetPercentage)}</td>
                    <td className="align-right">{formatPercentagePoints(difference)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {assets.length > 0 && marketStatus === "ready" && currentPortfolioValue === 0 && (
          <p className="planner-inline-error" role="status">
            Não há cotações disponíveis para calcular a distribuição atual.
          </p>
        )}
      </section>

      {plannerError && <p className="planner-inline-error" role="alert">{plannerError}</p>}

      {simulation && goals && (
        <section className="panel planner-card planner-result-card" aria-labelledby="planner-result-title">
          <div className="wallet-section-heading">
            <div>
              <h2 id="planner-result-title">Simulação do seu aporte</h2>
              <p>Distribuição matemática conforme as metas exibidas acima.</p>
            </div>
          </div>

          <div className="planner-portfolio-summary" aria-label="Resumo patrimonial da simulação">
            <div>
              <span>Patrimônio atual</span>
              <strong>{formatCurrency(currentPortfolioValue)}</strong>
            </div>
            <div>
              <span>Novo aporte</span>
              <strong>{formatCurrency(contributionCents / 100)}</strong>
            </div>
            <div>
              <span>Patrimônio projetado</span>
              <strong>{formatCurrency(currentPortfolioValue + contributionCents / 100)}</strong>
            </div>
          </div>
          {assetGoalsStatus === "error" && (
            <p className="planner-asset-feedback" role="alert">
              {assetGoalsError}
            </p>
          )}

          <div className="planner-results-grid">
            {plannerClasses.map((item) => {
              const currentPercentage =
                currentPortfolioValue > 0
                  ? (currentValues[item.key] / currentPortfolioValue) * 100
                  : 0;
              const allocatedAmount = parsedDistribution[item.key] ?? 0;
              const projectedPercentage =
                projectedPortfolioValue > 0
                  ? ((currentValues[item.key] + allocatedAmount) /
                      projectedPortfolioValue) *
                    100
                  : 0;
              const projectedClassBalance =
                currentValues[item.key] + allocatedAmount;
              const targetClassBalance =
                (currentPortfolioValue + contributionCents / 100) *
                (goals[item.key] / 100);
              const classAlreadyAboveGoal =
                toCurrencyCents(allocatedAmount) === 0 &&
                currentValues[item.key] > targetClassBalance;
              const assetCalculation = assetClassCalculations.get(item.key);
              const classHasContribution =
                toCurrencyCents(allocatedAmount) > 0;
              return (
                <article className="planner-result-class" key={item.key}>
                  <header>
                    <span><i style={{ backgroundColor: item.color }} />{item.label}</span>
                  </header>
                  <div className="planner-result-values">
                    <span>Hoje <strong>{formatSharePercentage(currentPercentage)}</strong></span>
                    <span>Meta <strong>{formatSharePercentage(goals[item.key])}</strong></span>
                  </div>
                  <label className="planner-distribution-field">
                    <span>Valor do aporte nesta classe</span>
                    <span className="money-input planner-contribution-input">
                      <span>R$</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={distributionInputs[item.key]}
                        aria-label={`Valor do aporte nesta classe: ${item.label}`}
                        aria-invalid={Boolean(distributionError)}
                        onBlur={() => {
                          const parsedValue = parseBrlAmount(
                            distributionInputs[item.key],
                          );
                          if (parsedValue !== null) {
                            setDistributionInputs((current) => ({
                              ...current,
                              [item.key]: formatAmountInput(parsedValue),
                            }));
                          }
                        }}
                        onChange={(event) =>
                          handleBrlInputChange(event, (formattedValue) =>
                            handleDistributionChange(item.key, formattedValue),
                          )
                        }
                      />
                    </span>
                  </label>
                  <div className="planner-class-balance">
                    <span>Valor atual: {formatCurrency(currentValues[item.key])}</span>
                    <strong>
                      Saldo projetado da classe: {formatCurrency(projectedClassBalance)}
                    </strong>
                    {classAlreadyAboveGoal && (
                      <small>Esta classe já está acima da meta definida.</small>
                    )}
                  </div>
                  <div className="planner-projection">
                    <span>Após distribuir <strong>{formatSharePercentage(projectedPercentage)}</strong></span>
                    <div className="planner-projection-stages">
                      {[
                        { label: "Atual", value: currentPercentage, className: "current" },
                        { label: "Projetado", value: projectedPercentage, className: "projected" },
                        { label: "Meta", value: goals[item.key], className: "target" },
                      ].map((stage) => (
                        <div className="planner-projection-stage" key={stage.label}>
                          <span>{stage.label}</span>
                          <div className="planner-projection-track" aria-hidden="true">
                            <span
                              className={`planner-projection-fill ${stage.className}`}
                              style={{
                                width: `${Math.min(100, Math.max(0, stage.value))}%`,
                              }}
                            />
                          </div>
                          <strong>{formatSharePercentage(stage.value)}</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                  {classHasContribution && assetGoalsStatus === "loading" && (
                    <p className="planner-asset-feedback" role="status">
                      Carregando suas metas por ativo...
                    </p>
                  )}
                  {classHasContribution &&
                    assetGoalsStatus === "ready" &&
                    (assetCalculation?.entries.length ? (
                      <div className="planner-asset-distribution">
                        <button
                          className="planner-asset-disclosure"
                          type="button"
                          aria-expanded={Boolean(expandedAssetClasses[item.key])}
                          onClick={() =>
                            setExpandedAssetClasses((current) => ({
                              ...current,
                              [item.key]: !current[item.key],
                            }))
                          }
                        >
                          {expandedAssetClasses[item.key]
                            ? "Ocultar distribuição por ativo"
                            : "Ver distribuição por ativo"}
                        </button>
                        {expandedAssetClasses[item.key] && (
                          <div className="planner-asset-details">
                            <p className="planner-asset-disclaimer">
                              Esta distribuição utiliza exclusivamente as metas definidas por você e não constitui recomendação de investimento.
                            </p>
                            <p className="planner-asset-class-amount">
                              Valor destinado à classe:{" "}
                              <strong>
                                {formatCurrency(assetCalculation.amountCents / 100)}
                              </strong>
                            </p>
                            <p className="planner-asset-class-amount">
                              Parte não distribuída da meta da classe:{" "}
                              <strong>
                                {formatSharePercentage(
                                  Math.max(
                                    0,
                                    goals[item.key] -
                                      assetCalculation.entries.reduce(
                                        (total, entry) => total + entry.goal,
                                        0,
                                      ),
                                  ),
                                )}
                              </strong>
                            </p>
                            {assetCalculation.goalError && (
                              <p className="planner-inline-error" role="alert">
                                As metas cadastradas para esta classe excedem a meta de classe exibida. Ajuste as metas por ativo na carteira.
                                {" "}<Link href="/carteira">Ver metas por ativo</Link>
                              </p>
                            )}
                            <div className="planner-asset-cards">
                              {assetCalculation.entries.map((entry) => (
                                <article
                                  className="planner-asset-card"
                                  key={entry.ticker}
                                >
                                  <header>
                                    <div>
                                      <strong>{entry.ticker}</strong>
                                      <span>{entry.asset.name || "Nome não disponível"}</span>
                                    </div>
                                  </header>
                                  <dl>
                                    <div>
                                      <dt>Peso atual</dt>
                                      <dd>{formatSharePercentage(entry.currentWeight)}</dd>
                                    </div>
                                    <div>
                                      <dt>Sua meta</dt>
                                      <dd>{formatSharePercentage(entry.goal)}</dd>
                                    </div>
                                    <div>
                                      <dt>Valor atual</dt>
                                      <dd>
                                        {entry.currentValue === null
                                          ? "—"
                                          : formatCurrency(entry.currentValue)}
                                      </dd>
                                    </div>
                                    <div>
                                      <dt>Valor-alvo</dt>
                                      <dd>{formatCurrency(entry.targetValue)}</dd>
                                    </div>
                                    <div>
                                      <dt>Valor do aporte simulado</dt>
                                      <dd className="planner-asset-amount">
                                        <label className="money-input">
                                          <span>R$</span>
                                          <input
                                            type="text"
                                            inputMode="decimal"
                                            value={
                                              assetDistributionOverrides[entry.ticker] ??
                                              formatAmountInput(entry.allocation)
                                            }
                                            aria-label={`Valor do aporte simulado para ${entry.ticker}`}
                                            aria-invalid={
                                              assetCalculation.hasInvalidValues ||
                                              Boolean(assetDistributionError)
                                            }
                                            onBlur={() => {
                                              const current =
                                                assetDistributionOverrides[entry.ticker];
                                              if (current === undefined) return;
                                              const parsedValue = parseBrlAmount(current);
                                              if (parsedValue !== null) {
                                                setAssetDistributionOverrides((draft) => ({
                                                  ...draft,
                                                  [entry.ticker]:
                                                    formatAmountInput(parsedValue),
                                                }));
                                              }
                                            }}
                                            onChange={(event) =>
                                              handleBrlInputChange(
                                                event,
                                                (formattedValue) =>
                                                  handleAssetDistributionChange(
                                                    item.key,
                                                    entry.ticker,
                                                    formattedValue,
                                                  ),
                                              )
                                            }
                                          />
                                        </label>
                                      </dd>
                                    </div>
                                    <div>
                                      <dt>Peso projetado</dt>
                                      <dd>
                                        {formatSharePercentage(entry.projectedWeight)}
                                      </dd>
                                    </div>
                                  </dl>
                                  {entry.aboveGoal && (
                                    <p className="planner-asset-above-goal">
                                      Este ativo já está acima da meta definida por você.
                                    </p>
                                  )}
                                </article>
                              ))}
                            </div>
                            <div className="planner-asset-summary" aria-live="polite">
                              <span>
                                Valor destinado à classe
                                <strong>
                                  {formatCurrency(assetCalculation.amountCents / 100)}
                                </strong>
                              </span>
                              <span>
                                Distribuído entre ativos
                                <strong>
                                  {formatCurrency(
                                    assetCalculation.distributedCents / 100,
                                  )}
                                </strong>
                              </span>
                              <span>
                                Valor ainda não distribuído nesta classe
                                <strong>
                                  {formatCurrency(
                                    assetCalculation.remainingCents / 100,
                                  )}
                                </strong>
                              </span>
                            </div>
                            {assetCalculation.remainingCents > 0 &&
                              !assetCalculation.goalError && (
                                <p className="planner-asset-feedback">
                                  Parte deste aporte permanece sem distribuição entre ativos porque você ainda não definiu metas para toda a classe.
                                </p>
                              )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="planner-asset-no-goals">
                        <p>
                          Você ainda não definiu como esta classe deve ser distribuída entre seus ativos.
                        </p>
                        <Link className="secondary-button" href="/carteira">
                          Definir metas por ativo
                        </Link>
                      </div>
                    ))}
                </article>
              );
            })}
          </div>

          <div className="planner-distribution-summary" aria-live="polite">
            <span>
              Total distribuído
              <strong>{formatCurrency(distributedCents / 100)}</strong>
            </span>
            <span>
              Sobra para distribuir
              <strong>
                {distributionIsValid
                  ? formatCurrency(remainingCents / 100)
                  : "—"}
              </strong>
            </span>
          </div>
          {distributionError && (
            <p className="planner-inline-error" role="alert">{distributionError}</p>
          )}
          {assetDistributionError && (
            <p className="planner-inline-error" role="alert">
              {assetDistributionError}
            </p>
          )}
          {remainingCents > 0 && distributionIsValid && (
            <p className="planner-adjustment-help">
              Ajuste os valores para distribuir o saldo restante antes de salvar.
            </p>
          )}

          <div className="planner-result-actions">
            {isSaved && (
              <p className="planner-saved-message" role="status">
                Planejamento salvo com sucesso.
              </p>
            )}
            <button
              className="primary-button"
              type="button"
              disabled={!canSave || isSavingPlan}
              onClick={handleSavePlanning}
            >
              {isSavingPlan ? "Salvando planejamento..." : "Salvar planejamento"}
            </button>
          </div>
          {planSaveError && (
            <p className="planner-inline-error" role="alert">{planSaveError}</p>
          )}
          <p className="planner-no-portfolio-change">
            Esta simulação não altera sua carteira.
          </p>
        </section>
      )}

      <section className="panel planner-card planner-history-card" aria-labelledby="planner-history-title">
        <div className="wallet-section-heading">
          <div>
            <h2 id="planner-history-title">Planejamentos recentes</h2>
            <p>Últimos planejamentos salvos nesta carteira.</p>
          </div>
          {plansStatus === "loading" && (
            <span className="planner-market-loading" role="status">
              Carregando histórico...
            </span>
          )}
        </div>
        {plansError && (
          <p className="planner-inline-error" role="alert">{plansError}</p>
        )}
        {plansStatus === "ready" && plans.length === 0 && (
          <p className="planner-adjustment-help">
            Seus planejamentos salvos aparecerão aqui.
          </p>
        )}
        {planDeleteError && (
          <p className="planner-inline-error" role="alert">{planDeleteError}</p>
        )}
        {plans.length > 0 && (
          <div className="planner-history-list">
            {plans.map((plan) => (
              <article className="planner-history-item" key={plan.id}>
                <div className="planner-history-overview">
                  <strong>{formatReferenceDate(plan.createdAt) ?? "—"}</strong>
                  <span>Aporte planejado: {formatCurrency(plan.amount)}</span>
                  <p>
                    {plannerClasses
                      .filter((item) => plan.distribution.classes[item.key] > 0)
                      .map(
                        (item) =>
                          `${item.label}: ${formatCurrency(plan.distribution.classes[item.key])}`,
                      )
                      .join(" · ") || "Nenhuma classe recebeu valor."}
                  </p>
                </div>
                <div className="planner-history-actions">
                  <button
                    className="secondary-button"
                    type="button"
                    onClick={() => setSelectedPlan(plan)}
                  >
                    Ver detalhes
                  </button>
                  {confirmingPlanId === plan.id ? (
                    <div className="planner-delete-confirmation">
                      <p>
                        Excluir este planejamento? Isso exclui apenas o planejamento;
                        sua carteira e movimentações não serão alteradas.
                      </p>
                      <button
                        className="secondary-button"
                        type="button"
                        disabled={deletingPlanId === plan.id}
                        onClick={() => void handleDeletePlan(plan)}
                      >
                        {deletingPlanId === plan.id ? "Excluindo..." : "Confirmar exclusão"}
                      </button>
                      <button
                        className="secondary-button"
                        type="button"
                        disabled={deletingPlanId === plan.id}
                        onClick={() => {
                          setConfirmingPlanId(null);
                          setPlanDeleteError("");
                        }}
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <button
                      className="secondary-button"
                      type="button"
                      onClick={() => {
                        setConfirmingPlanId(plan.id);
                        setPlanDeleteError("");
                      }}
                    >
                      Excluir
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {selectedPlan && (
        <div className="modal-backdrop" role="presentation">
          <section
            className="modal-card planner-details-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="planner-details-title"
          >
            <header className="modal-header">
              <div>
                <p className="wallet-eyebrow">PLANEJAMENTO SALVO</p>
                <h2 id="planner-details-title">Detalhes do planejamento</h2>
              </div>
              <button
                className="modal-close"
                type="button"
                aria-label="Fechar detalhes"
                onClick={() => setSelectedPlan(null)}
              >
                <Icon name="close" size={18} />
              </button>
            </header>
            <p>
              {formatReferenceDate(selectedPlan.createdAt) ?? "—"} · Aporte planejado:{" "}
              {formatCurrency(selectedPlan.amount)}
            </p>
            <h3>Metas utilizadas</h3>
            <ul>
              {plannerClasses.map((item) => (
                <li key={item.key}>
                  {item.label}: {formatSharePercentage(selectedPlan.goals[item.key])}
                </li>
              ))}
            </ul>
            <h3>Distribuição salva</h3>
            <ul>
              {plannerClasses.map((item) => (
                <li key={item.key}>
                  {item.label}: {formatCurrency(selectedPlan.distribution.classes[item.key])}
                </li>
              ))}
            </ul>
            {selectedPlan.distribution.assets &&
              Object.values(selectedPlan.distribution.assets).some(
                (classAssets) => classAssets && Object.keys(classAssets).length > 0,
              ) && (
                <>
                  <h3>Distribuição por ativo salva</h3>
                  {plannerClasses.map((item) => {
                    const classAssets =
                      selectedPlan.distribution.assets?.[item.key];
                    if (!classAssets || Object.keys(classAssets).length === 0) {
                      return null;
                    }
                    return (
                      <div key={item.key}>
                        <h4>{item.label}</h4>
                        <ul>
                          {Object.entries(classAssets).map(([ticker, value]) => (
                            <li key={ticker}>
                              {ticker}: {formatCurrency(value)}
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </>
              )}
            <p className="planner-no-portfolio-change">
              Este registro não cria movimentações nem altera sua carteira.
            </p>
          </section>
        </div>
      )}
    </>
  );
}

export function Dashboard({
  view = "overview",
}: {
  view?: "overview" | "portfolio" | "planner";
}) {
  const router = useRouter();
  const { userPlan } = usePlan();
  const [authStatus, setAuthStatus] = useState<
    | { status: "loading" }
    | { status: "authenticated"; user: User }
    | { status: "unauthenticated" }
    | { status: "error"; message: string }
  >({ status: "loading" });
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const [walletId, setWalletId] = useState<string | null>(null);
  const [movements, setMovements] = useState<InvestmentMovement[]>([]);
  const [portfolioStatus, setPortfolioStatus] = useState<"loading" | "ready" | "error">("loading");
  const [marketStatus, setMarketStatus] = useState<"idle" | "loading" | "ready">("idle");
  const [marketQuotes, setMarketQuotes] = useState<Record<string, MarketQuoteResult>>({});
  const [portfolioError, setPortfolioError] = useState("");
  const [portfolioNotice, setPortfolioNotice] = useState("");
  const [reloadPortfolioKey, setReloadPortfolioKey] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [toast, setToast] = useState<InvestmentDetails | null>(null);
  const [selectedAssetTicker, setSelectedAssetTicker] = useState<string | null>(null);
  const [isLegalModalOpen, setIsLegalModalOpen] = useState(false);
  const [legalSyncCompleted, setLegalSyncCompleted] = useState(false);
  const [checkoutNotice, setCheckoutNotice] = useState<"success" | "canceled" | null>(null);
  const marketQuoteResultsRef = useRef(new Map<string, MarketQuoteResult>());
  const marketQuoteRequestsRef = useRef(new Map<string, Promise<MarketQuoteResult>>());

  const registerParamHandled = useRef(false);

  useEffect(() => {
    if (registerParamHandled.current || portfolioStatus !== "ready") return;
    registerParamHandled.current = true;
    const params = new URLSearchParams(window.location.search);
    
    // Handle checkout success/canceled
    const checkoutStatus = params.get("checkout");
    if (checkoutStatus === "success") {
      setCheckoutNotice("success");
      const timer = window.setTimeout(() => setCheckoutNotice(null), 5000);
      router.replace(window.location.pathname);
      return () => window.clearTimeout(timer);
    } else if (checkoutStatus === "canceled") {
      setCheckoutNotice("canceled");
      const timer = window.setTimeout(() => setCheckoutNotice(null), 5000);
      router.replace(window.location.pathname);
      return () => window.clearTimeout(timer);
    }
    
    // Handle register investment modal
    if (params.get("registrar") !== "1") return;
    setIsModalOpen(true);
    router.replace(window.location.pathname);
  }, [portfolioStatus, router]);

  const closeModal = useCallback(() => setIsModalOpen(false), []);
  const closeHistory = useCallback(() => setIsHistoryOpen(false), []);
  const closeAssetDetails = useCallback(() => setSelectedAssetTicker(null), []);
  const getMarketQuote = useCallback((
    ticker: string,
    retryUnavailable = false,
  ) => {
    const normalized = normalizeTicker(ticker);
    const cachedResult = marketQuoteResultsRef.current.get(normalized);
    const shouldRetry =
      retryUnavailable &&
      cachedResult?.status === "error" &&
      cachedResult.reason === "unavailable";
    if (cachedResult && !shouldRetry) return Promise.resolve(cachedResult);
    if (shouldRetry) marketQuoteResultsRef.current.delete(normalized);

    const pendingRequest = marketQuoteRequestsRef.current.get(normalized);
    if (pendingRequest && !shouldRetry) return pendingRequest;

    const request = fetchMarketQuote(normalized).then((result) => {
      marketQuoteResultsRef.current.set(normalized, result);
      setMarketQuotes((current) => ({ ...current, [normalized]: result }));
      return result;
    });
    marketQuoteRequestsRef.current.set(normalized, request);
    return request;
  }, []);
  const getAvailableQuantity = useCallback((ticker: string) => {
    const result = recalculatePortfolio(movements);
    if (result.error) return 0;
    const asset = result.portfolio.find(
      (position) => normalizeTicker(position.ticker) === normalizeTicker(ticker),
    );
    return asset?.quantity ?? 0;
  }, [movements]);

  useEffect(() => {
    let active = true;
    let sessionResolved = false;
    let unsubscribe = () => {};

    void Promise.resolve()
      .then(() => {
        if (!active) return;
        const supabase = getSupabaseClient();
        const { data } = supabase.auth.onAuthStateChange((_event, session) => {
          if (!active || !sessionResolved) return;
          setAuthStatus(
            session?.user
              ? { status: "authenticated", user: session.user }
              : { status: "unauthenticated" },
          );
        });
        unsubscribe = () => data.subscription.unsubscribe();
        return supabase.auth.getSession().then(({ data: sessionData, error }) => {
          if (!active) return;
          sessionResolved = true;
          if (error) {
            setAuthStatus({
              status: "error",
              message:
                error.message.startsWith("Configure ") && process.env.NODE_ENV !== "production"
                  ? error.message
                  : "Não foi possível verificar sua sessão. Tente novamente.",
            });
            return;
          }
          setAuthStatus(
            sessionData.session
              ? { status: "authenticated", user: sessionData.session.user }
              : { status: "unauthenticated" },
          );
        });
      })
      .catch((error: unknown) => {
        if (!active) return;
        sessionResolved = true;
        setAuthStatus({
          status: "error",
          message:
            process.env.NODE_ENV !== "production" &&
            error instanceof Error &&
            error.message.startsWith("Configure ")
              ? error.message
              : "Não foi possível verificar sua sessão. Tente novamente.",
        });
      });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (authStatus.status === "unauthenticated") router.replace("/login");
  }, [authStatus.status, router]);

  // Sync and check legal acceptances after first login
  useEffect(() => {
    if (authStatus.status !== "authenticated" || legalSyncCompleted) return;

    let active = true;

    const syncAndCheck = async () => {
      try {
        const supabase = getSupabaseClient();
        const userId = authStatus.user.id;

        // Sync acceptances from signup metadata
        await syncLegalAcceptancesAfterLogin(supabase, userId);

        if (!active) return;

        // Check if acceptances are up to date
        const { hasAllAcceptances } = await checkLegalAcceptances(supabase, userId);

        if (!active) return;

        if (!hasAllAcceptances) {
          setIsLegalModalOpen(true);
        }
      } catch (err) {
        console.error("Error syncing legal acceptances:", err);
      } finally {
        if (active) {
          setLegalSyncCompleted(true);
        }
      }
    };

    void syncAndCheck();

    return () => {
      active = false;
    };
  }, [authStatus, legalSyncCompleted]);

  const authenticatedUserId =
    authStatus.status === "authenticated" ? authStatus.user.id : null;

  useEffect(() => {
    if (!authenticatedUserId) return;
    let active = true;

    void Promise.resolve()
      .then(async () => {
        if (!active) return;
        setPortfolioStatus("loading");
        setPortfolioError("");
        setPortfolioNotice("");
        setWalletId(null);
        setMovements([]);

        const { data: wallet, error: walletError } = await getSupabaseClient()
          .from("carteiras")
          .select("id")
          .eq("user_id", authenticatedUserId)
          .order("created_at", { ascending: true })
          .limit(1)
          .maybeSingle();

        if (walletError) throw walletError;
        if (!wallet) {
          if (!active) return;
          setPortfolioError(
            "Não encontramos uma carteira vinculada à sua conta. Tente novamente mais tarde.",
          );
          setPortfolioStatus("error");
          return;
        }

        const loadedMovements = await fetchMovements(authenticatedUserId, wallet.id);
        const { error: calculationError } = recalculatePortfolio(loadedMovements);
        if (calculationError) throw new Error("invalid-movement-history");
        if (!active) return;
        setWalletId(wallet.id);
        setMovements(loadedMovements);
        setPortfolioStatus("ready");
      })
      .catch((error: unknown) => {
        if (!active) return;
        setPortfolioError(
          error instanceof Error && error.message === "invalid-movement-history"
            ? "Não foi possível reconstruir a carteira a partir das movimentações. Revise o histórico e tente novamente."
            : "Não foi possível carregar sua carteira. Verifique sua conexão e tente novamente.",
        );
        setPortfolioStatus("error");
      });

    return () => {
      active = false;
    };
  }, [authenticatedUserId, reloadPortfolioKey]);

  useEffect(() => {
    if (portfolioStatus !== "ready") return;

    const { portfolio: realPortfolio } = recalculatePortfolio(movements);
    const tickers = [
      ...new Set(
        realPortfolio
          .map((asset) => asset.ticker.trim().toUpperCase())
          .filter(Boolean),
      ),
    ];

    if (movements.length === 0 || tickers.length === 0) return;

    let active = true;

    void Promise.resolve().then(async () => {
      if (!active) return;

      for (const ticker of tickers) void getMarketQuote(ticker);

      setMarketStatus(
        tickers.some((ticker) => !marketQuoteResultsRef.current.has(ticker))
          ? "loading"
          : "ready",
      );
      const settledResults = await Promise.allSettled(
        tickers.map(async (ticker) => ({
          ticker,
          result: await getMarketQuote(ticker),
        })),
      );
      if (!active) return;

      const updates: Record<string, MarketQuoteResult> = {};
      settledResults.forEach((settled, index) => {
        const ticker = tickers[index];
        updates[ticker] =
          settled.status === "fulfilled"
            ? settled.value.result
            : {
                status: "error",
                reason: "unavailable",
                message: "Cotação temporariamente indisponível",
              };
      });
      setMarketQuotes((current) => ({ ...current, ...updates }));
      setMarketStatus("ready");
    });

    return () => {
      active = false;
    };
  }, [getMarketQuote, movements, portfolioStatus]);

  async function signOut() {
    setIsSigningOut(true);
    setSignOutError("");
    try {
      const { error } = await getSupabaseClient().auth.signOut();
      if (error) throw error;
      router.replace("/login");
    } catch {
      setSignOutError("Não foi possível sair agora. Tente novamente.");
      setIsSigningOut(false);
    }
  }

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  async function registerInvestment(investment: InvestmentDetails): Promise<string | null> {
    if (authStatus.status !== "authenticated") {
      return "Sua sessão expirou. Entre novamente para registrar a operação.";
    }
    if (!walletId) return "Não foi possível identificar sua carteira. Atualize a página e tente novamente.";

    // Validate plan restrictions for asset purchases
    if (investment.type === "compra" && userPlan) {
      const currentMovements = await fetchMovements(authStatus.user.id, walletId);
      const validation = await validateAssetAddition(
        userPlan.plan,
        getSupabaseClient(),
        authStatus.user.id,
        walletId,
        investment.ticker,
        currentMovements,
      );
      if (!validation.allowed) {
        return validation.message || "Não foi possível registrar este investimento com seu plano atual.";
      }
    }

    try {
      const currentMovements = await fetchMovements(authStatus.user.id, walletId);
      const currentPortfolio = recalculatePortfolio(currentMovements);
      if (currentPortfolio.error) {
        return "Não foi possível validar sua carteira. Revise as movimentações e tente novamente.";
      }

      const portfolioUpdate = applyInvestmentToPortfolio(
        currentPortfolio.portfolio,
        investment,
      );
      if (portfolioUpdate.error) return portfolioUpdate.error;

      const { data, error } = await getSupabaseClient()
        .from("movimentacoes")
        .insert({
          user_id: authStatus.user.id,
          carteira_id: walletId,
          tipo: investment.type,
          classe: databaseAssetClassByUi[investment.assetClass],
          ticker: investment.ticker,
          data_operacao: investment.date,
          quantidade: investment.quantity,
          preco_unitario: investment.unitPrice,
          taxas: investment.fees,
          corretora: investment.broker || null,
        })
        .select(
          "id,user_id,carteira_id,tipo,classe,ticker,data_operacao,quantidade,preco_unitario,taxas,corretora,created_at",
        )
        .single();

      if (error) throw error;

      const insertedMovement = mapDatabaseMovement(data as SupabaseMovementRow);
      let updatedMovements: InvestmentMovement[];
      try {
        updatedMovements = await fetchMovements(authStatus.user.id, walletId);
      } catch {
        updatedMovements = [...currentMovements, insertedMovement];
        setPortfolioNotice(
          "Investimento registrado, mas não foi possível atualizar o histórico completo. Atualize a página para sincronizar.",
        );
      }

      const recalculated = recalculatePortfolio(updatedMovements);
      if (recalculated.error) {
        setPortfolioError(
          "Não foi possível reconstruir a carteira após o registro. Revise o histórico e tente novamente.",
        );
        setPortfolioStatus("error");
        return null;
      }

      setMovements(updatedMovements);
      setToast(investment);
      closeModal();
      return null;
    } catch {
      return "Não foi possível registrar o investimento. Verifique sua conexão e tente novamente.";
    }
  }

  async function deleteMovement(movementId: string): Promise<string | null> {
    if (authStatus.status !== "authenticated" || !walletId) {
      return "Não foi possível identificar sua sessão ou carteira. Atualize a página e tente novamente.";
    }

    let deletionSucceeded = false;
    try {
      const { data, error } = await getSupabaseClient()
        .from("movimentacoes")
        .delete()
        .eq("id", movementId)
        .eq("user_id", authStatus.user.id)
        .eq("carteira_id", walletId)
        .select("id");

      if (error) throw error;
      if (!data?.length) return "Esta movimentação não foi encontrada ou não pode ser excluída.";
      deletionSucceeded = true;

      const updatedMovements = await fetchMovements(authStatus.user.id, walletId);
      const recalculated = recalculatePortfolio(updatedMovements);
      if (recalculated.error) {
        setPortfolioError(
          "Não foi possível reconstruir a carteira após a exclusão. Revise o histórico e tente novamente.",
        );
        setPortfolioStatus("error");
        return null;
      }
      setMovements(updatedMovements);
      setPortfolioNotice("");
      return null;
    } catch {
      if (deletionSucceeded) {
        setMovements((current) => current.filter((movement) => movement.id !== movementId));
        setPortfolioNotice(
          "Movimentação excluída, mas não foi possível sincronizar o histórico completo. Atualize a página.",
        );
        return null;
      }
      return "Não foi possível excluir a movimentação. Verifique sua conexão e tente novamente.";
    }
  }

  const isDemonstration = movements.length === 0;
  const recalculatedPortfolio = recalculatePortfolio(movements);
  const portfolio =
    portfolioStatus === "ready" && isDemonstration && view === "overview"
      ? initialAssets
      : recalculatedPortfolio.portfolio;
  const displayPortfolio: DisplayAsset[] = portfolio.map((asset) => {
    const result = isDemonstration ? undefined : marketQuotes[asset.ticker.toUpperCase()];
    const fundamentals = result?.status === "available" ? result.data : undefined;
    const price = isDemonstration
      ? asset.price
      : normalizeMarketNumber(fundamentals?.close_price);
    return {
      ...asset,
      name: fundamentals?.corporate_name?.trim() || asset.name,
      price,
      referenceDate: fundamentals?.reference_date ?? null,
      fundamentals,
      quoteLoading: !isDemonstration && result === undefined,
      quoteError:
        result?.status === "error"
          ? result.message
          : result?.status === "available" && price === null
            ? "Cotação temporariamente indisponível"
            : null,
    };
  });
  const totalInvested = portfolio.reduce(
    (total, asset) => total + asset.quantity * asset.average,
    0,
  );
  const quotedAssets = isDemonstration
    ? []
    : displayPortfolio.filter(
        (asset): asset is DisplayAsset & { price: number } =>
          asset.price !== null && Number.isFinite(asset.price),
      );
  const quotedCost = quotedAssets.reduce(
    (total, asset) => total + asset.quantity * asset.average,
    0,
  );
  const currentMarketValue = quotedAssets.reduce(
    (total, asset) => total + asset.quantity * asset.price,
    0,
  );
  const totalMarketReturn =
    quotedCost > 0
      ? ((currentMarketValue - quotedCost) / quotedCost) * 100
      : null;
  const missingQuoteCount = isDemonstration
    ? 0
    : displayPortfolio.filter((asset) => asset.price === null || !Number.isFinite(asset.price)).length;
  const marketFieldsLoading = displayPortfolio.some((asset) => asset.quoteLoading);
  if (authStatus.status === "loading" || authStatus.status === "unauthenticated") {
    return (
      <main className="auth-page dashboard-auth-loading">
        <div className="auth-checking" role="status">
          <span className="auth-spinner" />
          <span>Verificando sua sessão...</span>
        </div>
      </main>
    );
  }
  if (authStatus.status === "error") {
    return (
      <main className="auth-page">
        <section className="auth-card" role="alert">
          <h1>Não foi possível verificar sua sessão</h1>
          <p className="auth-message auth-error">{authStatus.message}</p>
          <a className="auth-submit auth-retry-link" href="/login">Ir para o login</a>
        </section>
      </main>
    );
  }
  if (portfolioStatus === "loading") {
    return (
      <main className="auth-page dashboard-auth-loading">
        <div className="auth-checking" role="status">
          <span className="auth-spinner" />
          <span>Carregando sua carteira...</span>
        </div>
      </main>
    );
  }
  if (portfolioStatus === "error") {
    return (
      <main className="auth-page">
        <section className="auth-card" role="alert">
          <h1>Carteira indisponível</h1>
          <p className="auth-message auth-error">{portfolioError}</p>
          <button
            className="auth-submit"
            onClick={() => setReloadPortfolioKey((key) => key + 1)}
            type="button"
          >
            Tentar novamente
          </button>
        </section>
      </main>
    );
  }

  const fullName =
    typeof authStatus.user.user_metadata.name === "string"
      ? authStatus.user.user_metadata.name.trim()
      : "";
  const firstName = fullName.split(/\s+/)[0] ?? "";
  const userInitials = fullName
    ? fullName.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()
    : "AP";

  return (
    <div className="app-shell">
      <Sidebar
        userName={fullName}
        userInitials={userInitials}
        activeHref={
          view === "portfolio"
            ? "/carteira"
            : view === "planner"
              ? "/planejar-aporte"
              : "/dashboard"
        }
      />
      <main
        className="main-content"
        id={view === "overview" ? "overview" : view === "portfolio" ? "portfolio" : "planning"}
      >
        <header className="topbar">
          <div className="breadcrumb">
            <Link href="/dashboard">Início</Link>
            <Icon name="chevron" size={14} />
            <strong>
              {view === "portfolio"
                ? "Minha Carteira"
                : view === "planner"
                  ? "Planejar Aporte"
                  : "Visão geral"}
            </strong>
          </div>
          <div className="topbar-actions">
            <button className="icon-button notification-button" aria-label="Notificações">
              <Icon name="bell" size={19} /><span />
            </button>
            <div className="topbar-divider" />
            <div className="topbar-user">
              <div className="avatar">{userInitials}</div>
              <div><strong>{fullName || "Minha conta"}</strong><span>Minha conta</span></div>
              <Icon name="chevron" size={15} />
            </div>
            <button
              className="signout-button"
              disabled={isSigningOut}
              onClick={signOut}
              type="button"
            >
              {isSigningOut ? "Saindo..." : "Sair"}
            </button>
          </div>
        </header>

        {signOutError && <p className="signout-error" role="alert">{signOutError}</p>}

        <div className="dashboard-body">
          {view === "overview" ? (
            <>
          <section className="welcome-row">
            <div>
              <p className="welcome-date"><Icon name="calendar" size={15} /> QUARTA-FEIRA, 03 DE DEZEMBRO</p>
              <h1>{firstName ? `Olá, ${firstName}` : "Olá"} <span>✦</span></h1>
              <p className="welcome-subtitle">Aqui está o resumo da sua carteira</p>
            </div>
            <button
              className="primary-button"
              onClick={() => setIsModalOpen(true)}
              disabled={portfolioStatus !== "ready"}
            >
              <Icon name="plus" size={18} /> Registrar investimento
            </button>
          </section>

          {isDemonstration && (
            <p className="demonstration-notice" role="note">
              Dados demonstrativos — registre seu primeiro investimento para começar sua carteira.
            </p>
          )}
          {portfolioNotice && (
            <p className="portfolio-sync-notice" role="status">{portfolioNotice}</p>
          )}
          {!isDemonstration &&
            marketStatus === "ready" &&
            !marketFieldsLoading &&
            missingQuoteCount > 0 && (
            <p className="market-warning" role="status">
              Alguns ativos estão sem cotação atualizada. {missingQuoteCount}{" "}
              {missingQuoteCount === 1 ? "ativo sem cotação." : "ativos sem cotação."}
            </p>
          )}

          <section className="metrics-grid" aria-label="Resumo da carteira">
            <MetricCard
              label="Patrimônio total"
              value={
                isDemonstration
                  ? "R$ 127.450,80"
                  : quotedAssets.length > 0
                    ? formatCurrency(currentMarketValue)
                    : "—"
              }
              note={
                isDemonstration
                  ? <><span className="mini-trend">↗ 8,2%</span> vs. mês anterior</>
                  : "Soma dos ativos com cotação disponível"
              }
              icon="wallet"
              iconClass="metric-icon-green"
              trend={isDemonstration ? "↗ 17,47%" : undefined}
              loading={!isDemonstration && marketFieldsLoading}
            />
            <MetricCard
              label="Total investido"
              value={isDemonstration ? "R$ 108.500,00" : formatCurrency(totalInvested)}
              note="Valor aplicado na carteira"
              icon="assets"
              iconClass="metric-icon-blue"
            />
            <MetricCard
              label="Rentabilidade"
              value={isDemonstration ? "+17,47%" : formatPercentage(totalMarketReturn)}
              note={
                isDemonstration
                  ? "Acima do CDI no período"
                  : "Sobre ativos com cotação disponível"
              }
              icon="overview"
              iconClass="metric-icon-purple"
              trend={isDemonstration ? "↗ 2,4%" : undefined}
              loading={!isDemonstration && marketFieldsLoading}
            />
            <MetricCard
              label="Proventos acumulados"
              value={isDemonstration ? "R$ 8.740,20" : "—"}
              note={isDemonstration ? "Recebidos ao longo do ano" : "Sem movimentações de proventos"}
              icon="income"
              iconClass="metric-icon-gold"
            />
          </section>

          <div className="overview-grid">
            <section className="panel evolution-panel" aria-labelledby="evolution-title">
              <SectionHeading
                id="evolution-title"
                title="Evolução do patrimônio"
                description="Acompanhe o crescimento da sua carteira"
                action={
                  isDemonstration
                    ? <button className="period-select">Este ano <Icon name="chevron" size={14} /></button>
                    : undefined
                }
              />
              {isDemonstration ? (
                <>
                  <div className="chart-summary"><strong>R$ 127.450,80</strong><span className="chart-growth">↗ 17,47%</span></div>
                  <p className="chart-caption">+ R$ 18.950,80 no período</p>
                  <EvolutionChart />
                </>
              ) : (
                <p className="portfolio-unavailable">
                  A evolução será exibida quando houver cotações de mercado disponíveis.
                </p>
              )}
            </section>
            <AllocationCard isDemonstration={isDemonstration} />
          </div>

          <PortfolioTable
            assets={displayPortfolio}
            movementsCount={movements.length}
            onShowMovements={() => setIsHistoryOpen(true)}
            onSelectAsset={setSelectedAssetTicker}
          />
          <NextContributionCard isDemonstration={isDemonstration} />
          <footer className="dashboard-footer">Seus dados são privados e estão sempre sob seu controle. <span>APORTEI <b>·</b> 2026</span></footer>
            </>
          ) : view === "portfolio" ? (
            <WalletPageContent
              assets={displayPortfolio}
              movements={movements}
              userId={authStatus.user.id}
              walletId={walletId ?? ""}
              totalInvested={totalInvested}
              currentMarketValue={currentMarketValue}
              quotedCost={quotedCost}
              totalMarketReturn={totalMarketReturn}
              missingQuoteCount={missingQuoteCount}
              marketFieldsLoading={marketFieldsLoading}
              marketStatus={marketStatus}
              onRegister={() => setIsModalOpen(true)}
              onShowMovements={() => setIsHistoryOpen(true)}
              onSelectAsset={setSelectedAssetTicker}
              userPlan={userPlan}
            />
          ) : (
            walletId ? (
              <AllocationPlannerPage
                assets={displayPortfolio}
                movementsCount={movements.length}
                marketStatus={marketStatus}
                userId={authStatus.user.id}
                walletId={walletId}
              />
            ) : (
              <p className="planner-inline-error" role="alert">
                Não foi possível identificar sua carteira. Atualize a página e tente novamente.
              </p>
            )
          )}
        </div>
      </main>
      {isModalOpen && (
        <InvestmentModal
          onClose={closeModal}
          onSubmit={registerInvestment}
          onLookupTicker={getMarketQuote}
          getAvailableQuantity={getAvailableQuantity}
        />
      )}
      {selectedAssetTicker && (() => {
        const selectedAsset = displayPortfolio.find(
          (asset) => asset.ticker === selectedAssetTicker,
        );
        return selectedAsset ? (
          <AssetDetailsModal
            asset={selectedAsset}
            onClose={closeAssetDetails}
          />
        ) : null;
      })()}
      {isHistoryOpen && (
        <MovementHistoryModal
          movements={movements}
          onClose={closeHistory}
          onDelete={deleteMovement}
        />
      )}
      {toast && <SuccessToast investment={toast} onClose={() => setToast(null)} />}
      {checkoutNotice && (
        <div
          className="success-toast"
          role="status"
          aria-live="polite"
        >
          <span className="toast-check"><Icon name="check" size={17} /></span>
          <span className="toast-copy">
            {checkoutNotice === "success" ? (
              <>
                <strong>Pagamento processado com sucesso!</strong>
                <small>Seu plano foi atualizado.</small>
              </>
            ) : (
              <>
                <strong>Checkout cancelado.</strong>
                <small>Você pode tentar novamente a qualquer momento.</small>
              </>
            )}
          </span>
          <button
            type="button"
            className="toast-close"
            aria-label="Fechar notificação"
            onClick={() => setCheckoutNotice(null)}
          >
            <Icon name="close" size={16} />
          </button>
        </div>
      )}
      <LegalUpdateModal
        isOpen={isLegalModalOpen}
        onClose={() => setIsLegalModalOpen(false)}
        onAccept={() => setIsLegalModalOpen(false)}
      />
    </div>
  );
}
