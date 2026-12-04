"use client";

import { useContext, useEffect, useState } from "react";
import { PlanContext } from "@/app/providers/plan-provider";
import { getSupabaseClient } from "@/lib/supabase/client";
import { CheckoutButton } from "@/app/components/checkout-button";
import { ManageSubscriptionButton } from "@/app/components/manage-subscription-button";
import { PLANS } from "@/lib/plans";

interface PlanCardCTAProps {
  planId: string;
  planNome: string;
}

export function PlanCardCTA({ planId, planNome }: PlanCardCTAProps) {
  const planContext = useContext(PlanContext);
  const [userPlan, setUserPlan] = useState<string | null>(null);
  const [stripeCustomerId, setStripeCustomerId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkUserPlan = async () => {
      try {
        const supabase = getSupabaseClient();
        const { data: userData } = await supabase.auth.getUser();

        if (!userData.user) {
          setIsLoading(false);
          return;
        }

        // Buscar plano do usuário
        const { data: profile } = await supabase
          .from("profiles")
          .select("plano, stripe_customer_id")
          .eq("id", userData.user.id)
          .single();

        if (profile) {
          setUserPlan(profile.plano);
          setStripeCustomerId(profile.stripe_customer_id);
        }
      } catch (error) {
        console.error("Erro ao buscar plano do usuário:", error);
      } finally {
        setIsLoading(false);
      }
    };

    checkUserPlan();
  }, []);

  const isCurrentPlan = userPlan === planId;

  if (isLoading) {
    return (
      <div className="border-t border-slate-200 p-6">
        <button
          disabled
          className="w-full rounded-lg bg-gray-300 px-6 py-3 text-base font-medium text-gray-500 cursor-not-allowed"
        >
          Carregando...
        </button>
      </div>
    );
  }

  if (!isCurrentPlan) {
    return (
      <div className="border-t border-slate-200 p-6">
        {planId === "free" ? (
          <button
            disabled
            className="w-full rounded-lg bg-gray-300 px-6 py-3 text-base font-medium text-gray-500 cursor-not-allowed"
          >
            Seu plano atual
          </button>
        ) : (
          <CheckoutButton
            planId={planId}
            planNome={planNome}
            isDisabled={false}
          />
        )}
      </div>
    );
  }

  // Usuário possui este plano
  if (userPlan === "plus" && stripeCustomerId) {
    // Mostrar botão de gerenciar assinatura
    return (
      <div className="border-t border-slate-200 p-6">
        <ManageSubscriptionButton isDisabled={false} />
      </div>
    );
  }

  // Plano atual (sem gerenciamento ou upgrade possível)
  return (
    <div className="border-t border-slate-200 p-6">
      <button
        disabled
        className="w-full rounded-lg bg-blue-600 px-6 py-3 text-base font-medium text-white cursor-not-allowed opacity-70"
      >
        Seu plano atual
      </button>
    </div>
  );
}
