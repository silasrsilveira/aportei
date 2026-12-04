"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase/client";

interface ManageSubscriptionButtonProps {
  isDisabled?: boolean;
}

export function ManageSubscriptionButton({
  isDisabled = false,
}: ManageSubscriptionButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleManageSubscription = async () => {
    setLoading(true);
    setError(null);

    try {
      const supabase = getSupabaseClient();
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;

      if (!token) {
        setError("Falha na autenticação. Tente fazer login novamente.");
        setLoading(false);
        return;
      }

      // Chamar o endpoint de portal
      const response = await fetch("/api/stripe/portal", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(
          data.error || "Não foi possível criar sessão do portal"
        );
      }

      const { url } = await response.json();

      if (!url) {
        throw new Error("URL do portal não foi retornada");
      }

      // Redirecionar para o Stripe Billing Portal
      window.location.href = url;
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Não foi possível criar sessão do portal";
      setError(message);
      setLoading(false);
    }
  };

  return (
    <div>
      <button
        onClick={handleManageSubscription}
        disabled={isDisabled || loading}
        className={`w-full rounded-lg px-6 py-3 text-base font-medium transition-all ${
          isDisabled
            ? "bg-gray-300 text-gray-500 cursor-not-allowed"
            : loading
              ? "bg-blue-500 text-white"
              : "bg-blue-600 text-white hover:bg-blue-700 active:scale-95"
        }`}
      >
        {loading ? "Abrindo portal..." : "Gerenciar assinatura"}
      </button>
      {error && (
        <p className="mt-3 text-sm text-red-600 text-center">{error}</p>
      )}
    </div>
  );
}
