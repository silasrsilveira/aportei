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

export const calculateDistribution = calcularDistribuicaoAporte;
