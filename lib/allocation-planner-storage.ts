import {
  allocationClassKeys,
  defaultAllocationGoals,
  type AllocationValues,
} from "./allocation-planner";

export const allocationGoalsStorageKey = "aportei_metas_alocacao";
export const latestAllocationPlanStorageKey = "aportei_ultimo_planejamento";
const storageReadError = "\u0000allocation-storage-read-error";
const allocationGoalListeners = new Set<() => void>();

export type SavedAllocationPlan = {
  date: string;
  amount: number;
  goals: AllocationValues;
  distribution: AllocationValues;
};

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

export function subscribeToAllocationGoals(listener: () => void) {
  allocationGoalListeners.add(listener);
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleAllocationGoalsStorage);
  }
  return () => {
    allocationGoalListeners.delete(listener);
    if (typeof window !== "undefined" && allocationGoalListeners.size === 0) {
      window.removeEventListener("storage", handleAllocationGoalsStorage);
    }
  };
}

function handleAllocationGoalsStorage(event: StorageEvent) {
  if (event.key !== allocationGoalsStorageKey && event.key !== null) return;
  allocationGoalListeners.forEach((listener) => listener());
}

export function getAllocationGoalsSnapshot() {
  try {
    return window.localStorage.getItem(allocationGoalsStorageKey) ?? "";
  } catch {
    return storageReadError;
  }
}

export function getAllocationGoalsServerSnapshot() {
  return "";
}

export function parseAllocationGoalsSnapshot(snapshot: string):
  | { ok: true; goals: AllocationValues }
  | { ok: false; error: string } {
  if (snapshot === storageReadError) {
    return {
      ok: false,
      error: "Não foi possível carregar suas metas salvas neste navegador.",
    };
  }
  if (!snapshot) {
    return { ok: true, goals: { ...defaultAllocationGoals } };
  }

  try {
    const parsed: unknown = JSON.parse(snapshot);
    if (!isAllocationValues(parsed)) {
      return {
        ok: false,
        error: "As metas salvas estão inválidas. Revise sua estratégia para continuar.",
      };
    }

    return {
      ok: true,
      goals: {
        acao: parsed.acao,
        fii: parsed.fii,
        etf: parsed.etf,
        renda_fixa: parsed.renda_fixa,
      },
    };
  } catch {
    return {
      ok: false,
      error: "Não foi possível carregar suas metas salvas neste navegador.",
    };
  }
}

export function saveAllocationGoals(goals: AllocationValues):
  | { ok: true }
  | { ok: false; error: string } {
  try {
    window.localStorage.setItem(allocationGoalsStorageKey, JSON.stringify(goals));
    allocationGoalListeners.forEach((listener) => listener());
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Não foi possível salvar as metas neste navegador.",
    };
  }
}

export function saveLatestAllocationPlan(plan: SavedAllocationPlan):
  | { ok: true }
  | { ok: false; error: string } {
  try {
    window.localStorage.setItem(latestAllocationPlanStorageKey, JSON.stringify(plan));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Não foi possível salvar o planejamento neste navegador.",
    };
  }
}
