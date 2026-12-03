import { LEGAL_VERSIONS, type LegalType } from "./versions";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface LegalAcceptance {
  user_id: string;
  tipo: LegalType;
  versao: string;
  aceito_em: string;
}

/**
 * Verifica se o usuário aceitou as versões atuais dos documentos legais
 */
export async function checkLegalAcceptances(
  supabase: SupabaseClient,
  userId: string
): Promise<{
  hasAllAcceptances: boolean;
  pendingTypes: LegalType[];
  acceptances: Record<LegalType, LegalAcceptance | null>;
}> {
  try {
    const { data, error } = await supabase
      .from("aceites_legais")
      .select("*")
      .eq("user_id", userId);

    if (error) {
      console.error("Error checking legal acceptances:", error);
      return {
        hasAllAcceptances: false,
        pendingTypes: Object.keys(LEGAL_VERSIONS) as LegalType[],
        acceptances: {
          termos: null,
          privacidade: null,
        },
      };
    }

    const acceptances = data as LegalAcceptance[] | null;
    const legalTypes: LegalType[] = ["termos", "privacidade"];

    const acceptanceMap: Record<LegalType, LegalAcceptance | null> = {
      termos: null,
      privacidade: null,
    };

    const pendingTypes: LegalType[] = [];

    for (const tipo of legalTypes) {
      const acceptance = acceptances?.find(
        (a) => a.tipo === tipo && a.versao === LEGAL_VERSIONS[tipo]
      );

      if (acceptance) {
        acceptanceMap[tipo] = acceptance;
      } else {
        pendingTypes.push(tipo);
      }
    }

    return {
      hasAllAcceptances: pendingTypes.length === 0,
      pendingTypes,
      acceptances: acceptanceMap,
    };
  } catch (err) {
    console.error("Error in checkLegalAcceptances:", err);
    return {
      hasAllAcceptances: false,
      pendingTypes: Object.keys(LEGAL_VERSIONS) as LegalType[],
      acceptances: {
        termos: null,
        privacidade: null,
      },
    };
  }
}

/**
 * Sincroniza os aceites legais após o primeiro login.
 * Se o user_metadata indica aceite mas os registros não existem no banco, cria os registros.
 * Não usa upsert - apenas INSERT para novos registros.
 */
export async function syncLegalAcceptancesAfterLogin(
  supabase: SupabaseClient,
  userId: string
): Promise<void> {
  try {
    // Get current user to check metadata
    const { data: user, error: userError } = await supabase.auth.getUser();

    if (userError || !user?.user) {
      console.log("User not authenticated or error retrieving user");
      return;
    }

    const userMetadata = user.user.user_metadata || {};
    const signupTermosVersion = userMetadata.legal_termos_version as
      | string
      | undefined;
    const signupPrivacidadeVersion = userMetadata.legal_privacidade_version as
      | string
      | undefined;
    const signupAcceptedAt = userMetadata.legal_accepted_at as
      | string
      | undefined;

    if (!signupTermosVersion || !signupPrivacidadeVersion || !signupAcceptedAt) {
      // No signup legal acceptance metadata, nothing to sync
      return;
    }

    // Check current acceptances
    const { acceptances } = await checkLegalAcceptances(supabase, userId);

    // For each legal type, if the signup version matches current and no acceptance record exists, create it
    const legalTypes: LegalType[] = ["termos", "privacidade"];

    for (const tipo of legalTypes) {
      const signupVersion =
        tipo === "termos" ? signupTermosVersion : signupPrivacidadeVersion;

      // Only sync if signup version matches current version AND no record exists
      if (signupVersion === LEGAL_VERSIONS[tipo] && !acceptances[tipo]) {
        const { error: insertError } = await supabase
          .from("aceites_legais")
          .insert({
            user_id: userId,
            tipo,
            versao: LEGAL_VERSIONS[tipo],
            aceito_em: signupAcceptedAt,
          });

        if (insertError) {
          // Handle race condition: if unique constraint violated, that's OK
          // Another process may have inserted the same record
          if (
            !insertError.message.includes("duplicate") &&
            !insertError.message.includes("violates")
          ) {
            console.error(
              `Error syncing ${tipo} acceptance:`,
              insertError
            );
          }
        }
      }
    }
  } catch (err) {
    console.error("Error in syncLegalAcceptancesAfterLogin:", err);
  }
}
