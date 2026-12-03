"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import {
  normalizeMarketNumber,
  parseMarketFundamentals,
  type MarketFundamentals,
  type MarketQuoteResult,
} from "@/lib/market-data";
import { getSupabaseClient } from "@/lib/supabase/client";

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
  | "check";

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

const navigation: { label: string; icon: IconName; href: string }[] = [
  { label: "Visão Geral", icon: "overview", href: "#overview" },
  { label: "Minha Carteira", icon: "wallet", href: "#portfolio" },
  { label: "Ativos", icon: "assets", href: "#assets" },
  { label: "Proventos", icon: "income", href: "#income" },
  { label: "Planejar Aporte", icon: "plan", href: "#planning" },
  { label: "Metas", icon: "goals", href: "#goals" },
  { label: "Relatórios", icon: "reports", href: "#reports" },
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
      return { status: "error", message: "Ativo não encontrado" };
    }
    if (response.status === 429) {
      return {
        status: "error",
        message: "Limite diário de consultas atingido",
      };
    }
    if (!response.ok) {
      return {
        status: "error",
        message: "Cotação temporariamente indisponível",
      };
    }

    const payload: unknown = await response.json();
    const data = parseMarketFundamentals(payload);
    if (!data) {
      return {
        status: "error",
        message: "Cotação temporariamente indisponível",
      };
    }
    return { status: "available", data };
  } catch {
    return {
      status: "error",
      message: "Cotação temporariamente indisponível",
    };
  }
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
        error: `Quantidade indisponível. Você possui apenas ${formatQuantity(availableQuantity)} unidades deste ativo.`,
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
    <a className="brand" href="#overview" aria-label="APORTEI, início">
      <span className="brand-mark" aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
      <span className="brand-name">aportei<span>.</span></span>
    </a>
  );
}

function Sidebar({
  userName,
  userInitials,
}: {
  userName: string;
  userInitials: string;
}) {
  return (
    <>
      <aside className="sidebar">
        <Brand />
        <div className="nav-caption">MENU PRINCIPAL</div>
        <nav className="navigation" aria-label="Menu principal">
          {navigation.map((item, index) => (
            <a
              className={`nav-link${index === 0 ? " active" : ""}`}
              href={item.href}
              key={item.label}
              aria-current={index === 0 ? "page" : undefined}
            >
              <Icon name={item.icon} size={19} />
              <span>{item.label}</span>
              {item.label === "Planejar Aporte" && <span className="nav-new">NOVO</span>}
            </a>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <a className="nav-link" href="#settings">
            <Icon name="settings" size={19} />
            <span>Configurações</span>
          </a>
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
              <span>Investidor</span>
            </div>
          </div>
        </div>
      </aside>
      <div className="mobile-navigation">
        <Brand />
        <nav aria-label="Menu principal">
          {navigation.slice(0, 5).map((item, index) => (
            <a
              className={`mobile-nav-link${index === 0 ? " active" : ""}`}
              href={item.href}
              key={item.label}
              aria-label={item.label}
              aria-current={index === 0 ? "page" : undefined}
            >
              <Icon name={item.icon} size={19} />
              <span>{item.label}</span>
            </a>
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
}: {
  onClose: () => void;
  onSubmit: (investment: InvestmentDetails) => Promise<string | null>;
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

  useModalDismiss(onClose);

  const quantity = parseNumericInput(form.quantity);
  const unitPrice = parseNumericInput(form.unitPrice);
  const fees = parseNumericInput(form.fees);
  const subtotal =
    Number.isFinite(quantity) && Number.isFinite(unitPrice)
      ? quantity * unitPrice
      : 0;
  const total =
    form.type === "venda"
      ? subtotal - (Number.isFinite(fees) ? fees : 0)
      : subtotal + (Number.isFinite(fees) ? fees : 0);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setError(null);

    if (!form.type) return setError("Selecione o tipo de movimentação.");
    if (!form.assetClass) return setError("Selecione a classe do ativo.");
    const ticker = form.ticker.trim().toUpperCase();
    if (!ticker) return setError("Informe o ativo ou ticker.");
    if (!form.date) return setError("Informe a data da operação.");
    if (!Number.isFinite(quantity) || quantity <= 0) {
      return setError("A quantidade deve ser maior que zero.");
    }
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      return setError("O preço unitário deve ser maior que zero.");
    }
    if (!Number.isFinite(fees) || fees < 0) {
      return setError("As taxas não podem ser negativas.");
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
                <option value="Renda Fixa">Renda Fixa</option>
              </select>
            </label>
            <label className="form-field">
              <span>Ativo / ticker <b>*</b></span>
              <input
                type="text"
                required
                autoFocus
                autoCapitalize="characters"
                autoComplete="off"
                placeholder="Ex.: PETR4, BBAS3, HGLG11"
                value={form.ticker}
                onChange={(event) => setForm((current) => ({ ...current, ticker: event.target.value }))}
              />
            </label>
            <label className="form-field">
              <span>Data da operação <b>*</b></span>
              <input
                type="date"
                required
                value={form.date}
                onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))}
              />
            </label>
            <label className="form-field">
              <span>Quantidade <b>*</b></span>
              <input
                type="text"
                inputMode="decimal"
                required
                placeholder="Ex.: 10 ou 1,5"
                value={form.quantity}
                onChange={(event) => setForm((current) => ({ ...current, quantity: event.target.value }))}
              />
            </label>
            <label className="form-field">
              <span>Preço unitário <b>*</b></span>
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

          <div className="total-highlight" aria-live="polite">
            <div>
              <span>Valor total da operação</span>
              <small>{form.type === "venda" ? "Valor bruto menos taxas" : "Valor bruto mais taxas"}</small>
            </div>
            <strong>{formatCurrency(total)}</strong>
          </div>

          <footer className="modal-actions">
            <button className="secondary-button" type="button" onClick={onClose} disabled={isSubmitting}>Cancelar</button>
            <button className="primary-button modal-submit" type="submit" disabled={isSubmitting}>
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
              const performance =
                asset.price === null || !Number.isFinite(asset.average) || asset.average <= 0
                  ? null
                  : ((asset.price - asset.average) / asset.average) * 100;
              const marketValue =
                asset.price !== null && Number.isFinite(asset.quantity * asset.price)
                  ? asset.quantity * asset.price
                  : null;
              const costValue =
                Number.isFinite(asset.quantity * asset.average)
                  ? asset.quantity * asset.average
                  : null;
              const unrealizedResult =
                marketValue !== null && costValue !== null
                  ? marketValue - costValue
                  : null;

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
        <small>{movementLabel} · {formatQuantity(investment.quantity)} {investment.ticker}</small>
      </span>
      <button type="button" className="toast-close" aria-label="Fechar notificação" onClick={onClose}>
        <Icon name="close" size={16} />
      </button>
    </div>
  );
}

export function Dashboard() {
  const router = useRouter();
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
  const marketQuoteResultsRef = useRef(new Map<string, MarketQuoteResult>());
  const marketQuoteRequestsRef = useRef(new Map<string, Promise<MarketQuoteResult>>());

  const closeModal = useCallback(() => setIsModalOpen(false), []);
  const closeHistory = useCallback(() => setIsHistoryOpen(false), []);
  const closeAssetDetails = useCallback(() => setSelectedAssetTicker(null), []);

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

      for (const ticker of tickers) {
        if (
          marketQuoteResultsRef.current.has(ticker) ||
          marketQuoteRequestsRef.current.has(ticker)
        ) {
          continue;
        }

        const request = fetchMarketQuote(ticker).then((result) => {
          marketQuoteResultsRef.current.set(ticker, result);
          return result;
        });
        marketQuoteRequestsRef.current.set(ticker, request);
      }

      setMarketStatus(
        tickers.some((ticker) => !marketQuoteResultsRef.current.has(ticker))
          ? "loading"
          : "ready",
      );
      const settledResults = await Promise.allSettled(
        tickers.map(async (ticker) => ({
          ticker,
          result:
            marketQuoteResultsRef.current.get(ticker) ??
            (await marketQuoteRequestsRef.current.get(ticker)!),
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
                message: "Cotação temporariamente indisponível",
              };
      });
      setMarketQuotes((current) => ({ ...current, ...updates }));
      setMarketStatus("ready");
    });

    return () => {
      active = false;
    };
  }, [movements, portfolioStatus]);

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
    portfolioStatus === "ready" && isDemonstration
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
      <Sidebar userName={fullName} userInitials={userInitials} />
      <main className="main-content" id="overview">
        <header className="topbar">
          <div className="breadcrumb"><span>Início</span><Icon name="chevron" size={14} /><strong>Visão geral</strong></div>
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
        </div>
      </main>
      {isModalOpen && <InvestmentModal onClose={closeModal} onSubmit={registerInvestment} />}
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
    </div>
  );
}
