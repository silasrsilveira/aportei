import { getSupabaseClient } from "@/lib/supabase/client";

export async function markOnboardingCompleted(userId: string) {
  const { data, error } = await getSupabaseClient()
    .from("profiles")
    .update({ onboarding_completed: true })
    .eq("id", userId)
    .select("id")
    .maybeSingle();

  if (error) throw error;
  if (!data) {
    throw new Error("Não foi possível atualizar o perfil desta conta.");
  }
}

export async function getPostLoginPath(userId: string) {
  const supabase = getSupabaseClient();
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, onboarding_completed")
    .eq("id", userId)
    .maybeSingle();

  if (profileError) throw profileError;
  if (!profile) {
    throw new Error("Não foi possível localizar o perfil desta conta.");
  }
  if (profile.onboarding_completed === true) return "/dashboard" as const;

  const { count, error: movementsError } = await supabase
    .from("movimentacoes")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);

  if (movementsError) throw movementsError;
  if ((count ?? 0) > 0) {
    await markOnboardingCompleted(userId);
    return "/dashboard" as const;
  }

  return "/onboarding" as const;
}
