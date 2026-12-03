"use client";

import Link from "next/link";

interface UpgradePromptProps {
  feature?: string;
  description?: string;
  plan?: "plus" | "pro";
}

export function UpgradePrompt({
  feature = "Este recurso",
  description = "Upgrade para acessar funcionalidades avançadas",
  plan = "plus",
}: UpgradePromptProps) {
  return (
    <div className="rounded-lg border border-blue-200 bg-blue-50 p-6 text-center">
      <p className="mb-2 text-lg font-medium text-gray-800">{feature}</p>
      <p className="mb-6 text-base text-gray-700">{description}</p>
      <Link
        href="/planos"
        className="inline-block rounded-lg bg-blue-600 px-6 py-3 text-base font-medium text-white transition-colors hover:bg-blue-700"
      >
        Conhecer o Aportei {plan === "plus" ? "Plus" : "Pro"}
      </Link>
    </div>
  );
}
