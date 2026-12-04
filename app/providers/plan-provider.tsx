"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { User } from "@supabase/supabase-js";
import { getSupabaseClient } from "@/lib/supabase/client";
import { PlanType, PlanStatus } from "@/lib/plans";

export interface UserPlan {
  plan: PlanType;
  plan_status: PlanStatus;
  created_at: string;
  updated_at: string;
}

interface PlanContextType {
  userPlan: UserPlan | null;
  isLoading: boolean;
  error: string | null;
  refreshPlan: () => Promise<void>;
}

const PlanContext = createContext<PlanContextType | undefined>(undefined);

export { PlanContext };

export function PlanProvider({ children }: { children: React.ReactNode }) {
  const [userPlan, setUserPlan] = useState<UserPlan | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPlan = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const supabase = getSupabaseClient();
      const { data: user, error: userError } = await supabase.auth.getUser();

      if (userError || !user) {
        setUserPlan(null);
        return;
      }

      const { data, error: profileError } = await supabase
        .from("profiles")
        .select("plano, plano_status, created_at, updated_at")
        .eq("id", user.user.id)
        .single();

      if (profileError) {
        console.error("Erro ao carregar plano:", profileError);
        setError("Erro ao carregar informações do plano");
        setUserPlan(null);
        return;
      }

      setUserPlan({
        plan: (data?.plano || "free") as PlanType,
        plan_status: (data?.plano_status || "active") as PlanStatus,
        created_at: data?.created_at || new Date().toISOString(),
        updated_at: data?.updated_at || new Date().toISOString(),
      });
    } catch (err) {
      console.error("Erro ao carregar plano:", err);
      setError("Erro ao carregar informações do plano");
      setUserPlan(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPlan();
  }, []);

  return (
    <PlanContext.Provider
      value={{
        userPlan,
        isLoading,
        error,
        refreshPlan: loadPlan,
      }}
    >
      {children}
    </PlanContext.Provider>
  );
}

export function usePlan() {
  const context = useContext(PlanContext);
  if (!context) {
    throw new Error("usePlan deve ser usado dentro de um PlanProvider");
  }
  return context;
}
