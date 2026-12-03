import { matchesMarketTicker } from "@/lib/market-data";

type RouteContext = {
  params: Promise<{ ticker: string }>;
};

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

function containsSecret(value: unknown, secret: string): boolean {
  if (typeof value === "string") return value.includes(secret);
  if (Array.isArray(value)) return value.some((entry) => containsSecret(entry, secret));
  if (typeof value === "object" && value !== null) {
    return Object.entries(value).some(
      ([key, entry]) => key.includes(secret) || containsSecret(entry, secret),
    );
  }
  return false;
}

export async function GET(_request: Request, context: RouteContext) {
  const { ticker: rawTicker } = await context.params;
  const ticker = rawTicker.trim().toUpperCase();

  if (!/^[A-Z0-9]{1,12}$/.test(ticker)) {
    return jsonError("Ticker inválido. Use de 1 a 12 letras ou números.", 400);
  }

  const apiKey = process.env.BOLSAI_API_KEY;
  if (!apiKey) {
    return jsonError("Integração de mercado temporariamente indisponível.", 500);
  }

  let upstream: Response;
  try {
    upstream = await fetch(
      `https://api.usebolsai.com/api/v1/fundamentals/${encodeURIComponent(ticker)}`,
      {
        headers: { "X-API-Key": apiKey },
        next: { revalidate: 900 },
      },
    );
  } catch {
    return jsonError("Serviço de dados de mercado temporariamente indisponível.", 503);
  }

  if (!upstream.ok) {
    if (upstream.status === 401 || upstream.status === 403) {
      return jsonError("Não foi possível autenticar com o provedor de dados de mercado.", 502);
    }
    if (upstream.status === 404) {
      return jsonError("Ativo não encontrado.", 404);
    }
    if (upstream.status === 429) {
      return jsonError("Limite de consultas do provedor atingido. Tente novamente mais tarde.", 429);
    }
    return jsonError("Serviço de dados de mercado temporariamente indisponível.", 503);
  }

  let data: unknown;
  try {
    data = await upstream.json();
  } catch {
    return jsonError("O provedor retornou uma resposta inválida.", 502);
  }

  if (containsSecret(data, apiKey)) {
    return jsonError("O provedor retornou uma resposta inválida.", 502);
  }

  if (!matchesMarketTicker(data, ticker)) {
    return jsonError("Ativo não encontrado exatamente.", 404);
  }

  return Response.json(
    { ticker, source: "bolsai", data },
    { headers: { "Cache-Control": "no-store" } },
  );
}
