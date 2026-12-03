import {
  allocationClassKeys,
  getAllocationGoalTotal,
  type AllocationValues,
} from "./allocation-planner";

export const allocationGoalsStorageKey = "aportei_metas_alocacao";
export const latestAllocationPlanStorageKey = "aportei_ultimo_planejamento";

function isAllocationValues(value: unknown): value is AllocationValues {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const record = value as Record<string, unknown>;
  return allocationClassKeys.every((assetClass) => {
    const goal = record[assetClass];
    return (
      typeof goal === "number" &&
      Number.isFinite(goal) &&
      goal >= 0 &&
      goal <= 100
    );
  });
}

export function readLegacyAllocationGoals():
  | { status: "missing" | "invalid" }
  | { status: "valid"; goals: AllocationValues }
  | { status: "error" } {
  try {
    const storedGoals = window.localStorage.getItem(allocationGoalsStorageKey);
    if (storedGoals === null) return { status: "missing" };

    const parsed: unknown = JSON.parse(storedGoals);
    if (
      !isAllocationValues(parsed) ||
      Math.abs(getAllocationGoalTotal(parsed) - 100) > 0.000001
    ) {
      return { status: "invalid" };
    }

    return {
      status: "valid",
      goals: {
        acao: parsed.acao,
        fii: parsed.fii,
        etf: parsed.etf,
        renda_fixa: parsed.renda_fixa,
      },
    };
  } catch {
    return { status: "error" };
  }
}

export function removeLegacyAllocationGoals() {
  try {
    window.localStorage.removeItem(allocationGoalsStorageKey);
    return true;
  } catch {
    return false;
  }
}

export function removeLegacyLatestPlan() {
  try {
    window.localStorage.removeItem(latestAllocationPlanStorageKey);
    return true;
  } catch {
    return false;
  }
}
