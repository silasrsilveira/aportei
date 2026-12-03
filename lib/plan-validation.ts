import { PlanType, canAddAsset, getPlanLimit } from "@/lib/plans";

export async function validateAssetAddition(
  plan: PlanType,
  supabase: any,
  userId: string,
  walletId: string,
  newTicker: string,
  currentMovements: any[]
): Promise<{ allowed: boolean; message?: string }> {
  // Check if FREE plan limit is reached
  if (plan === "free") {
    // Count unique tickers with quantity > 0
    const uniqueTickers = new Set<string>();

    currentMovements.forEach((movement) => {
      uniqueTickers.add(movement.ticker.toUpperCase());
    });

    const currentAssetCount = uniqueTickers.size;
    const maxAssets = getPlanLimit("free", "max_ativos");

    // If ticker already exists in portfolio, allow
    if (uniqueTickers.has(newTicker.toUpperCase())) {
      return { allowed: true };
    }

    // If we're at or beyond limit and it's a new ticker, block
    if (currentAssetCount >= maxAssets) {
      return {
        allowed: false,
        message: `Seu plano gratuito permite acompanhar até ${maxAssets} ativos. Você já atingiu o limite.`,
      };
    }
  }

  // All other plans or if within limit
  return { allowed: true };
}
