"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { allocationClassKeys, type AllocationClass } from "@/lib/allocation-planner";
import { getPostLoginPath, markOnboardingCompleted } from "@/lib/onboarding";
import { getSupabaseClient } from "@/lib/supabase/client";
import { LegalUpdateModal } from "./legal-update-modal";
import { checkLegalAcceptances, syncLegalAcceptancesAfterLogin } from "@/lib/legal/acceptance";

const classLabels: Record<AllocationClass, string> = {
  acao: "Ações",
  fii: "FIIs",
  etf: "ETFs",
  renda_fixa: "Renda Fixa",
};

function evenSplit(classes: AllocationClass[]) {
  const values: Partial<Record<AllocationClass, string>> = {};
  const base = Math.floor(100 / classes.length);
  const remainder = 100 - base * classes.length;
  classes.forEach((key, index) => {
    values[key] = String(base + (index === 0 ? remainder : 0));
  });
  return values;
}

export function Onboarding() {
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [userId, setUserId] = useState("");
  const [walletId, setWalletId] = useState("");
  const [step, setStep] = useState(1);
  const [selected, setSelected] = useState<AllocationClass[]>([]);
  const [percentages, setPercentages] = useState<Partial<Record<AllocationClass, string>>>({});
  const [message, setMessage] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [isLegalModalOpen, setIsLegalModalOpen] = useState(false);
  const [legalSyncCompleted, setLegalSyncCompleted] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Sync and check legal acceptances
  useEffect(() => {
    if (!userId || legalSyncCompleted) return;

    let active = true;

    const syncAndCheck = async () => {
      try {
        const supabase = getSupabaseClient();

        // Sync acceptances from signup metadata
        await syncLegalAcceptancesAfterLogin(supabase, userId);

        if (!active) return;

        // Check if acceptances are up to date
        const { hasAllAcceptances } = await checkLegalAcceptances(supabase, userId);

        if (!active) return;

        if (!hasAllAcceptances) {
          setIsLegalModalOpen(true);
        }
      } catch (err) {
        console.error("Error syncing legal acceptances:", err);
      } finally {
        if (active) {
          setLegalSyncCompleted(true);
        }
      }
    };

    void syncAndCheck();

    return () => {
      active = false;
    };
  }, [userId, legalSyncCompleted]);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const supabase = getSupabaseClient();
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;
        if (!data.session) {
          router.replace("/login");
          return;
        }
        const user = data.session.user;
        const destination = await getPostLoginPath(user.id);
        if (destination !== "/onboarding") {
          router.replace(destination);
          return;
        }
        const { data: wallet, error: walletError } = await supabase
          .from("carteiras")
          .select("id")
          .eq("user_id", user.id)
          .order("created_at", { ascending: true })
          .limit(1)
          .maybeSingle();
        if (walletError) throw walletError;
        if (!wallet) throw new Error("wallet-not-found");
        if (!active) return;
        setUserId(user.id);
        setWalletId(wallet.id);
        setStatus("ready");
      } catch {
        if (active) setStatus("error");
      }
    })();
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (status === "ready") headingRef.current?.focus();
  }, [step, status]);

  const total = selected.reduce((sum, key) => sum + (Number(percentages[key]) || 0), 0);
  const totalIsValid = Math.abs(total - 100) < 0.005;
  const inputsAreValid = selected.every((key) => {
    const value = Number(percentages[key]);
    return percentages[key] !== "" && Number.isFinite(value) && value >= 0 && value <= 100;
  });

  function toggleClass(key: AllocationClass) {
    setSelected((current) =>
      allocationClassKeys.filter((item) =>
        item === key ? !current.includes(item) : current.includes(item),
      ),
    );
  }

  function goToStep2() {
    setMessage("");
    setPercentages((current) => {
      const hasAll = selected.every((key) => current[key] !== undefined);
      return hasAll ? current : evenSplit(selected);
    });
    setStep(2);
  }

  async function saveStrategy() {
    if (!totalIsValid || !inputsAreValid) return;
    setIsBusy(true);
    setMessage("");
    try {
      const records = allocationClassKeys.map((classe) => ({
        user_id: userId,
        carteira_id: walletId,
        classe,
        percentual: selected.includes(classe) ? Number(percentages[classe]) : 0,
      }));
      const { error } = await getSupabaseClient()
        .from("metas_alocacao")
        .upsert(records, { onConflict: "carteira_id,classe" });
      if (error) throw error;
      setStep(3);
    } catch {
      setMessage("Não foi possível salvar sua estratégia. Tente novamente.");
    } finally {
      setIsBusy(false);
    }
  }

  async function finish(destination: string) {
    setIsBusy(true);
    setMessage("");
    try {
      await markOnboardingCompleted(userId);
      router.replace(destination);
    } catch {
      setMessage("Não foi possível concluir a configuração. Tente novamente.");
      setIsBusy(false);
    }
  }

  return (
    <main className="onboarding-page">
      <header className="onboarding-header">
        <Link className="auth-brand onboarding-brand" href="/" aria-label="APORTEI, início">
          <span className="brand-mark" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span className="brand-name">aportei<span>.</span></span>
        </Link>
        {status === "ready" && (
          <div className="onboarding-progress">
            <p>Passo {step} de 3</p>
            <div
              aria-label={`Passo ${step} de 3`}
              aria-valuemax={3}
              aria-valuemin={1}
              aria-valuenow={step}
              className="onboarding-bar"
              role="progressbar"
            >
              <span style={{ width: `${(step / 3) * 100}%` }} />
            </div>
          </div>
        )}
      </header>

      <section className="onboarding-card" aria-labelledby="onboarding-title">
        {status === "loading" && (
          <div className="auth-checking" role="status">
            <span className="auth-spinner" />
            <span>Preparando sua experiência...</span>
          </div>
        )}
        {status === "error" && (
          <div>
            <h1 id="onboarding-title" className="onboarding-title">Algo deu errado</h1>
            <p className="onboarding-text">
              Não foi possível carregar sua configuração inicial. Tente novamente.
            </p>
            <button className="onboarding-button" onClick={() => router.refresh()} type="button">
              Tentar novamente
            </button>
          </div>
        )}

        {status === "ready" && step === 1 && (
          <>
            <h1 id="onboarding-title" className="onboarding-title" ref={headingRef} tabIndex={-1}>
              Como você investe hoje?
            </h1>
            <p className="onboarding-text">
              Isso ajuda o Aportei a preparar sua experiência inicial.
            </p>
            <fieldset className="onboarding-options">
              <legend className="sr-only">Classes de ativos</legend>
              {allocationClassKeys.map((key) => (
                <label
                  className={`onboarding-option${selected.includes(key) ? " is-selected" : ""}`}
                  key={key}
                >
                  <input
                    checked={selected.includes(key)}
                    onChange={() => toggleClass(key)}
                    type="checkbox"
                  />
                  <span>{classLabels[key]}</span>
                </label>
              ))}
            </fieldset>
            <button
              className="onboarding-button"
              disabled={selected.length === 0}
              onClick={goToStep2}
              type="button"
            >
              Continuar
            </button>
          </>
        )}

        {status === "ready" && step === 2 && (
          <>
            <h1 id="onboarding-title" className="onboarding-title" ref={headingRef} tabIndex={-1}>
              Defina sua estratégia
            </h1>
            <p className="onboarding-text">Quanto você deseja manter em cada classe?</p>
            <div className="onboarding-goals">
              {selected.map((key) => (
                <label className="onboarding-goal" key={key}>
                  <span>{classLabels[key]}</span>
                  <span className="onboarding-percent">
                    <input
                      inputMode="decimal"
                      max={100}
                      min={0}
                      onChange={(event) =>
                        setPercentages((current) => ({ ...current, [key]: event.target.value }))
                      }
                      step="any"
                      type="number"
                      value={percentages[key] ?? ""}
                    />
                    <span aria-hidden="true">%</span>
                  </span>
                </label>
              ))}
            </div>
            <p
              className={`onboarding-total${totalIsValid ? " is-valid" : ""}`}
              role="status"
            >
              Total: {Number(total.toFixed(2))}%
              {!totalIsValid && <span> — a soma precisa ser 100%</span>}
            </p>
            {message && <p className="auth-message auth-error" role="alert">{message}</p>}
            <div className="onboarding-actions">
              <button
                className="onboarding-button onboarding-secondary"
                disabled={isBusy}
                onClick={() => setStep(1)}
                type="button"
              >
                Voltar
              </button>
              <button
                className="onboarding-button"
                disabled={!totalIsValid || !inputsAreValid || isBusy}
                onClick={saveStrategy}
                type="button"
              >
                {isBusy ? "Salvando..." : "Continuar"}
              </button>
            </div>
          </>
        )}

        {status === "ready" && step === 3 && (
          <>
            <h1 id="onboarding-title" className="onboarding-title" ref={headingRef} tabIndex={-1}>
              Pronto para montar sua carteira
            </h1>
            <p className="onboarding-text">
              Agora registre seu primeiro investimento. O Aportei usará suas próprias metas para
              acompanhar sua estratégia.
            </p>
            {message && <p className="auth-message auth-error" role="alert">{message}</p>}
            <div className="onboarding-actions onboarding-stack">
              <button
                className="onboarding-button"
                disabled={isBusy}
                onClick={() => finish("/carteira?registrar=1")}
                type="button"
              >
                Registrar primeiro investimento
              </button>
              <button
                className="onboarding-button onboarding-secondary"
                disabled={isBusy}
                onClick={() => finish("/dashboard")}
                type="button"
              >
                Fazer isso depois
              </button>
            </div>
          </>
        )}
      </section>
      <LegalUpdateModal
        isOpen={isLegalModalOpen}
        onClose={() => setIsLegalModalOpen(false)}
        onAccept={() => setIsLegalModalOpen(false)}
      />
    </main>
  );
}
