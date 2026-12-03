"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getSupabaseClient } from "@/lib/supabase/client";
import { LEGAL_VERSIONS, type LegalType } from "@/lib/legal/versions";

type LegalUpdateModalProps = {
  isOpen: boolean;
  onClose?: () => void;
  onAccept?: () => void;
};

export function LegalUpdateModal({
  isOpen,
  onClose,
  onAccept,
}: LegalUpdateModalProps) {
  const [acceptedCheckbox, setAcceptedCheckbox] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleAccept = async () => {
    if (!acceptedCheckbox) {
      setError("Você precisa aceitar os documentos para continuar.");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const supabase = getSupabaseClient();
      const { data: user, error: userError } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("Usuário não autenticado");
      }

      const userId = user.user.id;
      const now = new Date().toISOString();

      // Insert legal acceptances (respects RLS)
      const legalTypes: LegalType[] = ["termos", "privacidade"];

      for (const tipo of legalTypes) {
        const { error: insertError } = await supabase
          .from("aceites_legais")
          .upsert(
            {
              user_id: userId,
              tipo,
              versao: LEGAL_VERSIONS[tipo],
              aceito_em: now,
            },
            {
              onConflict: "user_id,tipo,versao",
            }
          );

        if (insertError) {
          console.error(`Erro ao registrar aceite de ${tipo}:`, insertError);
          throw insertError;
        }
      }

      onAccept?.();
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Erro ao registrar aceites";
      setError(errorMessage);
      console.error("Error in LegalUpdateModal:", err);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-lg max-w-md w-full mx-4 p-6">
        <h2 className="text-xl font-bold mb-2 text-slate-900">
          Atualizamos nossos documentos legais
        </h2>

        <p className="text-slate-700 mb-6">
          Para continuar usando o Aportei, revise e aceite as versões atuais
          dos nossos Termos de Uso e Política de Privacidade.
        </p>

        <div className="space-y-3 mb-6">
          <Link
            href="/termos"
            target="_blank"
            className="inline-block text-base font-semibold text-blue-600 hover:text-blue-700 underline"
          >
            Termos de Uso
          </Link>
          <div className="text-sm text-slate-500">-</div>
          <Link
            href="/privacidade"
            target="_blank"
            className="inline-block text-base font-semibold text-blue-600 hover:text-blue-700 underline"
          >
            Política de Privacidade
          </Link>
        </div>

        <div className="mb-6">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={acceptedCheckbox}
              onChange={(e) => {
                setAcceptedCheckbox(e.target.checked);
                setError("");
              }}
              className="mt-1 w-5 h-5 accent-blue-600"
              disabled={isLoading}
            />
            <span className="text-base text-slate-700">
              Li e concordo com os documentos atualizados.
            </span>
          </label>
        </div>

        {error && <div className="text-red-600 text-base mb-4">{error}</div>}

        <button
          onClick={handleAccept}
          disabled={isLoading}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white font-semibold py-3 px-4 rounded-lg text-base transition-colors"
        >
          {isLoading ? "Processando..." : "Continuar"}
        </button>
      </div>
    </div>
  );
}
