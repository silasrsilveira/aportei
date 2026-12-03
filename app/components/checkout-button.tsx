"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase/client";

interface CheckoutButtonProps {
  planId: string;
  planNome: string;
  isDisabled?: boolean;
}

export function CheckoutButton({
  planId,
  planNome,
  isDisabled = false,
}: CheckoutButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    const checkAuth = async () => {
      const supabase = getSupabaseClient();
      const { data } = await supabase.auth.getSession();
      setIsAuthenticated(!!data.session);
    };

    checkAuth();
  }, []);

  const handleCheckout = async () => {
    setLoading(true);
    setError(null);

    try {
      // Se não autenticado, ir para login
      if (!isAuthenticated) {
        router.push("/login");
        return;
      }

      const supabase = getSupabaseClient();
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;

      if (!token) {
        setError("Falha na autenticação. Tente fazer login novamente.");
        setLoading(false);
        return;
      }

      // Chamar o endpoint de checkout
      const response = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(
          data.error || "Não foi possível criar sessão de checkout"
        );
      }

      const { url } = await response.json();

      if (!url) {
        throw new Error("URL de checkout não foi retornada");
      }

      // Redirecionar para o Stripe Checkout
      window.location.href = url;
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Não foi possível criar sessão de checkout";
      setError(message);
      setLoading(false);
    }
  };

  return (
    <div>
      <button
        onClick={handleCheckout}
        disabled={isDisabled || loading || isAuthenticated === null}
        className={`w-full rounded-lg px-6 py-3 text-base font-medium transition-all ${
          isDisabled || isAuthenticated === null
            ? "bg-gray-300 text-gray-500 cursor-not-allowed"
            : loading
              ? "bg-blue-500 text-white"
              : "bg-blue-600 text-white hover:bg-blue-700 active:scale-95"
        }`}
      >
        {loading ? "Abrindo checkout..." : `Conhecer o ${planNome}`}
      </button>
      {error && (
        <p className="mt-3 text-sm text-red-600 text-center">{error}</p>
      )}
    </div>
  );
}
