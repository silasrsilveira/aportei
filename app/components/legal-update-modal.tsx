"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getSupabaseClient } from "@/lib/supabase/client";
import { LEGAL_VERSIONS, formatVersionDate, type LegalType } from "@/lib/legal/versions";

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

  // Reset checkbox when modal opens
  useEffect(() => {
    if (isOpen) {
      setAcceptedCheckbox(false);
      setError("");
    }
  }, [isOpen]);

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

      // For each legal type, check if acceptance exists, then insert if needed
      const legalTypes: LegalType[] = ["termos", "privacidade"];

      for (const tipo of legalTypes) {
        // Check if this version acceptance already exists
        const { data: existing, error: checkError } = await supabase
          .from("aceites_legais")
          .select("id")
          .eq("user_id", userId)
          .eq("tipo", tipo)
          .eq("versao", LEGAL_VERSIONS[tipo])
          .single();

        if (checkError && checkError.code !== "PGRST116") {
          // PGRST116 = no rows found, which is expected
          console.error(`Erro ao verificar aceite de ${tipo}:`, checkError);
          throw checkError;
        }

        // If record doesn't exist, insert it
        if (!existing) {
          const { error: insertError } = await supabase
            .from("aceites_legais")
            .insert({
              user_id: userId,
              tipo,
              versao: LEGAL_VERSIONS[tipo],
              aceito_em: now,
            });

          // Handle race condition: if unique constraint violated, that's OK
          if (
            insertError &&
            !insertError.message.includes("duplicate") &&
            !insertError.message.includes("violates")
          ) {
            console.error(`Erro ao registrar aceite de ${tipo}:`, insertError);
            throw insertError;
          }
        }
      }

      // Verify that acceptances are now recorded
      const { data: verification, error: verifyError } = await supabase
        .from("aceites_legais")
        .select("tipo, versao")
        .eq("user_id", userId)
        .in("versao", [LEGAL_VERSIONS.termos, LEGAL_VERSIONS.privacidade]);

      if (verifyError) {
        console.error("Erro ao verificar aceites registrados:", verifyError);
        throw verifyError;
      }

      const hasTermos = verification?.some(
        (a) => a.tipo === "termos" && a.versao === LEGAL_VERSIONS.termos
      );
      const hasPrivacidade = verification?.some(
        (a) => a.tipo === "privacidade" && a.versao === LEGAL_VERSIONS.privacidade
      );

      if (!hasTermos || !hasPrivacidade) {
        throw new Error("Aceites não foram registrados corretamente");
      }

      onAccept?.();
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? "Não foi possível registrar seu aceite. Tente novamente."
          : "Não foi possível registrar seu aceite. Tente novamente.";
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
          <div>
            <Link
              href="/termos"
              target="_blank"
              className="inline-block text-base font-semibold text-blue-600 hover:text-blue-700 underline"
            >
              Termos de Uso
            </Link>
            <div className="text-sm text-slate-600 mt-1">
              Versão {formatVersionDate(LEGAL_VERSIONS.termos)}
            </div>
          </div>
          <div>
            <Link
              href="/privacidade"
              target="_blank"
              className="inline-block text-base font-semibold text-blue-600 hover:text-blue-700 underline"
            >
              Política de Privacidade
            </Link>
            <div className="text-sm text-slate-600 mt-1">
              Versão {formatVersionDate(LEGAL_VERSIONS.privacidade)}
            </div>
          </div>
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
