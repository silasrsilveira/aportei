export type MarketNumber = number | string | null;

export type MarketFundamentals = {
  queried_ticker?: string | null;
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
  | {
      status: "error";
      reason: "not-found" | "ticker-mismatch" | "rate-limit" | "unavailable";
      message: string;
    };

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
    queried_ticker: normalizeMarketText(data.queried_ticker),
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

export function matchesMarketTicker(payload: unknown, requestedTicker: string) {
  if (!isRecord(payload)) return false;

  const data = isRecord(payload.data) ? payload.data : null;
  const nestedData = data && isRecord(data.data) ? data.data : null;
  const values = [
    payload.queried_ticker,
    payload.ticker,
    data?.queried_ticker,
    data?.ticker,
    nestedData?.queried_ticker,
    nestedData?.ticker,
  ];
  const returnedTickers = values.filter(
    (value) => value !== undefined && value !== null,
  );
  const normalizedRequest = requestedTicker.trim().toUpperCase();

  return (
    returnedTickers.length > 0 &&
    returnedTickers.every(
      (value) =>
        typeof value === "string" &&
        value.trim().toUpperCase() === normalizedRequest,
    )
  );
}

export function isExactTickerNotFoundError(payload: unknown) {
  return (
    isRecord(payload) &&
    payload.error === "Ativo não encontrado exatamente."
  );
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
