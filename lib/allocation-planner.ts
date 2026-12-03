export const allocationClassKeys = [
  "acao",
  "fii",
  "etf",
  "renda_fixa",
] as const;

export type AllocationClass = (typeof allocationClassKeys)[number];
export type AllocationValues = Record<AllocationClass, number>;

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
  const weightTotal = allocationClassKeys.reduce(
    (total, assetClass) => total + weights[assetClass],
    0,
  );
  if (totalCents <= 0 || weightTotal <= 0) {
    return { acao: 0, fii: 0, etf: 0, renda_fixa: 0 };
  }

  const result = Object.fromEntries(
    allocationClassKeys.map((assetClass) => [
      assetClass,
      Math.round((totalCents * weights[assetClass]) / weightTotal),
    ]),
  ) as AllocationValues;
  const roundedTotal = allocationClassKeys.reduce(
    (total, assetClass) => total + result[assetClass],
    0,
  );
  let correction = totalCents - roundedTotal;

  for (let index = allocationClassKeys.length - 1; index >= 0; index -= 1) {
    const assetClass = allocationClassKeys[index];
    if (weights[assetClass] <= 0) continue;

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

export function calculateDistribution(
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
  if (finalCorrection !== 0) {
    const lastEligibleClass = [...allocationClassKeys]
      .reverse()
      .find((assetClass) => goals[assetClass] > 0);
    if (!lastEligibleClass || allocationCents[lastEligibleClass] + finalCorrection < 0) {
      throw new Error("Não foi possível ajustar o total da simulação.");
    }
    allocationCents[lastEligibleClass] += finalCorrection;
  }

  return Object.fromEntries(
    allocationClassKeys.map((assetClass) => [
      assetClass,
      allocationCents[assetClass] / 100,
    ]),
  ) as AllocationValues;
}
