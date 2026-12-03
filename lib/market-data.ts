export type MarketNumber = number | string | null;

export type MarketFundamentals = {
  ticker?: string | null;
  corporate_name?: string | null;
  reference_date?: string | null;
  close_price?: MarketNumber;
  pl?: MarketNumber;
  pvp?: MarketNumber;
  roe?: MarketNumber;
  roic?: MarketNumber;
  dividend_yield?: MarketNumber;
  net_margin?: MarketNumber;
  ebitda_margin?: MarketNumber;
  market_cap?: MarketNumber;
};

export type MarketRouteResponse = {
  ticker?: string | null;
  source?: string | null;
  data?: MarketFundamentals | null;
};

export type MarketQuoteResult =
  | { status: "available"; data: MarketFundamentals }
  | { status: "error"; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeMarketText(value: unknown): string | null | undefined {
  if (value === null) return null;
  if (typeof value !== "string") return undefined;
  const normalized = value.trim();
  return normalized || null;
}

function normalizeMarketValue(value: unknown): MarketNumber | undefined {
  if (
    value === null ||
    typeof value === "number" ||
    typeof value === "string"
  ) {
    return value;
  }
  return undefined;
}

export function parseMarketFundamentals(
  payload: unknown,
): MarketFundamentals | null {
  if (!isRecord(payload) || !isRecord(payload.data)) return null;

  const data = payload.data;
  return {
    ticker: normalizeMarketText(data.ticker),
    corporate_name: normalizeMarketText(data.corporate_name),
    reference_date: normalizeMarketText(data.reference_date),
    close_price: normalizeMarketValue(data.close_price),
    pl: normalizeMarketValue(data.pl),
    pvp: normalizeMarketValue(data.pvp),
    roe: normalizeMarketValue(data.roe),
    roic: normalizeMarketValue(data.roic),
    dividend_yield: normalizeMarketValue(data.dividend_yield),
    net_margin: normalizeMarketValue(data.net_margin),
    ebitda_margin: normalizeMarketValue(data.ebitda_margin),
    market_cap: normalizeMarketValue(data.market_cap),
  };
}

export function normalizeMarketNumber(
  value: MarketNumber | undefined,
): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;

  const trimmed = value.trim().replace(/\s/g, "");
  if (!trimmed) return null;
  const normalized = trimmed.includes(",")
    ? trimmed.replace(/\./g, "").replace(",", ".")
    : trimmed;
  const number = Number(normalized);
  return Number.isFinite(number) ? number : null;
}
