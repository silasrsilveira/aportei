export const allocationClassKeys = [
  "acao",
  "fii",
  "etf",
  "renda_fixa",
] as const;

export type AllocationClass = (typeof allocationClassKeys)[number];
export type AllocationValues = Record<AllocationClass, number>;
export type AssetAllocationResult = {
  distribution: Record<string, number>;
  undistributed: number;
};

export const defaultAllocationGoals: AllocationValues = {
  acao: 40,
  fii: 30,
  etf: 10,
  renda_fixa: 20,
};

export function getAllocationGoalTotal(goals: AllocationValues) {
  return allocationClassKeys.reduce((total, assetClass) => {
    const value = goals[assetClass];
    return total + (Number.isFinite(value) ? value : 0);
  }, 0);
}

function toCents(value: number) {
  return Math.round((value + Number.EPSILON) * 100);
}

function allocateWeighted(
  totalCents: number,
  weights: AllocationValues,
): AllocationValues {
  const eligibleClasses = allocationClassKeys.filter(
    (assetClass) => weights[assetClass] > 0,
  );
  const weightTotal = eligibleClasses.reduce(
    (total, assetClass) => total + weights[assetClass],
    0,
  );
  if (
    totalCents <= 0 ||
    !Number.isFinite(weightTotal) ||
    weightTotal <= 0
  ) {
    return { acao: 0, fii: 0, etf: 0, renda_fixa: 0 };
  }

  const result: AllocationValues = {
    acao: 0,
    fii: 0,
    etf: 0,
    renda_fixa: 0,
  };
  let allocatedCents = 0;
  for (const assetClass of eligibleClasses) {
    result[assetClass] = Math.floor(
      totalCents * (weights[assetClass] / weightTotal),
    );
    allocatedCents += result[assetClass];
  }

  let correction = totalCents - allocatedCents;
  for (let index = eligibleClasses.length - 1; index >= 0; index -= 1) {
    const assetClass = eligibleClasses[index];
    if (correction >= 0) {
      result[assetClass] += correction;
      correction = 0;
      break;
    }

    const adjustment = Math.min(result[assetClass], Math.abs(correction));
    result[assetClass] -= adjustment;
    correction += adjustment;
    if (correction === 0) break;
  }
  if (correction !== 0) {
    throw new Error("Não foi possível ajustar o arredondamento da simulação.");
  }
  return result;
}

export function calcularDistribuicaoAporte(
  contribution: number,
  currentValues: AllocationValues,
  goals: AllocationValues,
): AllocationValues {
  if (!Number.isFinite(contribution) || contribution <= 0) {
    throw new RangeError("O valor do aporte precisa ser maior que zero.");
  }

  const goalTotal = getAllocationGoalTotal(goals);
  if (
    allocationClassKeys.some(
      (assetClass) =>
        !Number.isFinite(goals[assetClass]) ||
        goals[assetClass] < 0 ||
        goals[assetClass] > 100,
    ) ||
    Math.abs(goalTotal - 100) > 0.000001
  ) {
    throw new RangeError("As metas precisam totalizar 100%.");
  }
  if (
    allocationClassKeys.some(
      (assetClass) =>
        !Number.isFinite(currentValues[assetClass]) ||
        currentValues[assetClass] < 0,
    )
  ) {
    throw new RangeError("Os valores atuais da carteira são inválidos.");
  }

  const contributionCents = toCents(contribution);
  if (!Number.isSafeInteger(contributionCents) || contributionCents <= 0) {
    throw new RangeError("O valor do aporte precisa ser maior que zero.");
  }

  const currentCents = Object.fromEntries(
    allocationClassKeys.map((assetClass) => [
      assetClass,
      toCents(currentValues[assetClass]),
    ]),
  ) as AllocationValues;
  if (
    allocationClassKeys.some(
      (assetClass) => !Number.isSafeInteger(currentCents[assetClass]),
    )
  ) {
    throw new RangeError("Os valores atuais da carteira são inválidos.");
  }
  const currentTotalCents = allocationClassKeys.reduce(
    (total, assetClass) => total + currentCents[assetClass],
    0,
  );
  if (!Number.isSafeInteger(currentTotalCents)) {
    throw new RangeError("Os valores atuais da carteira são inválidos.");
  }
  const projectedTotalCents = currentTotalCents + contributionCents;
  if (!Number.isSafeInteger(projectedTotalCents)) {
    throw new RangeError("O patrimônio projetado excede o limite de cálculo.");
  }
  const deficits = Object.fromEntries(
    allocationClassKeys.map((assetClass) => [
      assetClass,
      Math.max(
        0,
        Math.round((projectedTotalCents * goals[assetClass]) / 100) -
          currentCents[assetClass],
      ),
    ]),
  ) as AllocationValues;
  const totalDeficitCents = allocationClassKeys.reduce(
    (total, assetClass) => total + deficits[assetClass],
    0,
  );
  if (!Number.isSafeInteger(totalDeficitCents)) {
    throw new RangeError("Os déficits da carteira excedem o limite de cálculo.");
  }

  let allocationCents: AllocationValues;
  if (totalDeficitCents >= contributionCents) {
    allocationCents = allocateWeighted(contributionCents, deficits);
  } else {
    const remainderCents = contributionCents - totalDeficitCents;
    const extraByGoals = allocateWeighted(remainderCents, goals);
    allocationCents = Object.fromEntries(
      allocationClassKeys.map((assetClass) => [
        assetClass,
        deficits[assetClass] + extraByGoals[assetClass],
      ]),
    ) as AllocationValues;
  }

  const allocationTotalCents = allocationClassKeys.reduce(
    (total, assetClass) => total + allocationCents[assetClass],
    0,
  );
  const finalCorrection = contributionCents - allocationTotalCents;
  const lastEligibleClass = [...allocationClassKeys]
    .reverse()
    .find((assetClass) => goals[assetClass] > 0);
  if (
    !lastEligibleClass ||
    allocationCents[lastEligibleClass] + finalCorrection < 0
  ) {
    throw new Error("Não foi possível ajustar o total da simulação.");
  }
  allocationCents[lastEligibleClass] += finalCorrection;

  if (
    allocationClassKeys.some(
      (assetClass) =>
        !Number.isSafeInteger(allocationCents[assetClass]) ||
        allocationCents[assetClass] < 0,
    )
  ) {
    throw new Error("A distribuição calculada não é válida.");
  }

  return Object.fromEntries(
    allocationClassKeys.map((assetClass) => [
      assetClass,
      allocationCents[assetClass] / 100,
    ]),
  ) as AllocationValues;
}

export function calcularDistribuicaoPorAtivo(
  classAmount: number,
  currentValues: Record<string, number | null>,
  projectedPortfolioValue: number,
  assetGoals: Record<string, number>,
  classGoal: number,
): AssetAllocationResult {
  if (
    !Number.isFinite(classAmount) ||
    classAmount < 0 ||
    !Number.isFinite(projectedPortfolioValue) ||
    projectedPortfolioValue < 0 ||
    !Number.isFinite(classGoal) ||
    classGoal < 0 ||
    classGoal > 100
  ) {
    throw new RangeError("Os valores da distribuição por ativo são inválidos.");
  }

  const tickers = Object.keys(assetGoals);
  if (
    tickers.some((ticker) => {
      const goal = assetGoals[ticker];
      const currentValue = currentValues[ticker];
      return (
        !ticker ||
        !Number.isFinite(goal) ||
        goal < 0 ||
        goal > 100 ||
        (currentValue !== null &&
          currentValue !== undefined &&
          (!Number.isFinite(currentValue) || currentValue < 0))
      );
    })
  ) {
    throw new RangeError("As metas ou os valores dos ativos são inválidos.");
  }

  const totalAssetGoal = tickers.reduce(
    (total, ticker) => total + assetGoals[ticker],
    0,
  );
  if (totalAssetGoal > classGoal + 0.000001) {
    throw new RangeError("As metas dos ativos excedem a meta da classe.");
  }

  const classAmountCents = toCents(classAmount);
  const projectedPortfolioCents = toCents(projectedPortfolioValue);
  if (
    !Number.isSafeInteger(classAmountCents) ||
    !Number.isSafeInteger(projectedPortfolioCents)
  ) {
    throw new RangeError("Os valores da distribuição excedem o limite de cálculo.");
  }

  const deficits = tickers.map((ticker) => {
    const currentValue = currentValues[ticker];
    if (currentValue === null || currentValue === undefined) {
      return { ticker, cents: 0 };
    }
    const currentCents = toCents(currentValue);
    const targetCents = Math.round(
      projectedPortfolioCents * (assetGoals[ticker] / 100),
    );
    if (
      !Number.isSafeInteger(currentCents) ||
      !Number.isSafeInteger(targetCents)
    ) {
      throw new RangeError("Os valores do ativo excedem o limite de cálculo.");
    }
    return {
      ticker,
      cents: Math.max(0, targetCents - currentCents),
    };
  });
  const totalDeficitCents = deficits.reduce(
    (total, deficit) => total + deficit.cents,
    0,
  );
  if (!Number.isSafeInteger(totalDeficitCents)) {
    throw new RangeError("Os déficits dos ativos excedem o limite de cálculo.");
  }

  const distributionCents: Record<string, number> = Object.fromEntries(
    tickers.map((ticker) => [ticker, 0]),
  );
  const allocatedCents = Math.min(classAmountCents, totalDeficitCents);
  if (allocatedCents > 0 && totalDeficitCents > 0) {
    let assignedCents = 0;
    const shares = deficits
      .filter((deficit) => deficit.cents > 0)
      .map((deficit) => {
        const exactShare =
          allocatedCents * (deficit.cents / totalDeficitCents);
        const floorShare = Math.floor(exactShare);
        distributionCents[deficit.ticker] = floorShare;
        assignedCents += floorShare;
        return {
          ticker: deficit.ticker,
          fraction: exactShare - floorShare,
          capacity: deficit.cents - floorShare,
        };
      })
      .sort((left, right) => right.fraction - left.fraction);

    let remainingCents = allocatedCents - assignedCents;
    for (const share of shares) {
      if (remainingCents === 0) break;
      if (share.capacity <= 0) continue;
      distributionCents[share.ticker] += 1;
      remainingCents -= 1;
    }
    if (remainingCents !== 0) {
      throw new Error("Não foi possível ajustar o arredondamento por ativo.");
    }
  }

  const distributedCents = Object.values(distributionCents).reduce(
    (total, cents) => total + cents,
    0,
  );
  if (
    Object.values(distributionCents).some(
      (cents) => !Number.isSafeInteger(cents) || cents < 0,
    ) ||
    distributedCents > classAmountCents
  ) {
    throw new Error("A distribuição por ativo não é válida.");
  }

  return {
    distribution: Object.fromEntries(
      tickers.map((ticker) => [ticker, distributionCents[ticker] / 100]),
    ),
    undistributed: (classAmountCents - distributedCents) / 100,
  };
}

export const calculateDistribution = calcularDistribuicaoAporte;
