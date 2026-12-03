"use client";

import { usePlan } from "@/app/providers/plan-provider";
import { getPlan } from "@/lib/plans";

export function PlanBadge() {
  const { userPlan, isLoading } = usePlan();

  if (isLoading || !userPlan) {
    return null;
  }

  const plan = getPlan(userPlan.plan);
  const badgeText = plan.nome.toUpperCase();
  const badgeColor = {
    free: "bg-gray-100 text-gray-700",
    plus: "bg-blue-100 text-blue-700",
    pro: "bg-purple-100 text-purple-700",
  }[userPlan.plan];

  return (
    <span
      className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${badgeColor}`}
    >
      {badgeText}
    </span>
  );
}
