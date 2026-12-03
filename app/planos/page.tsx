import { PLANS, getAllFeatures, getFeatureLabel, isFeatureComingSoon } from "@/lib/plans";
import Link from "next/link";
import { CheckoutButton } from "@/app/components/checkout-button";

export const metadata = {
  title: "Planos | Aportei",
  description: "Escolha o plano ideal para sua estratégia de investimentos",
};

export default async function PlansPage() {
  // User plan is loaded client-side via context
  // This page is public and doesn't require server-side auth check

  const allFeatures = getAllFeatures();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white shadow-sm">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">APORTEI</h1>
            </div>
            <Link
              href="/"
              className="inline-block rounded-lg px-4 py-2 text-base font-medium text-gray-700 transition-colors hover:bg-gray-100"
            >
              Voltar
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        {/* Title Section */}
        <div className="mb-12 text-center">
          <h2 className="mb-4 text-3xl font-bold text-gray-900">
            Escolha seu plano
          </h2>
          <p className="text-lg text-gray-700">
            Organize, acompanhe e simule seus investimentos
          </p>
        </div>

        {/* Plans Grid */}
        <div className="mb-16 grid gap-8 md:grid-cols-3">
          {Object.values(PLANS).map((plan) => {
            // User plan is loaded client-side, so we can't highlight it here
            const isCurrentPlan = false;

            return (
              <div
                key={plan.id}
                className={`rounded-xl border-2 transition-all ${
                  isCurrentPlan
                    ? "border-blue-500 bg-blue-50 shadow-lg"
                    : "border-slate-200 bg-white shadow-md hover:shadow-lg"
                }`}
              >
                {/* Plan Header */}
                <div className="border-b border-slate-200 p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-2xl font-bold text-gray-900">
                      {plan.nome}
                    </h3>
                    {isCurrentPlan && (
                      <span className="rounded-full bg-blue-600 px-3 py-1 text-sm font-medium text-white">
                        Seu plano atual
                      </span>
                    )}
                  </div>
                  <div className="mb-2 text-3xl font-bold text-blue-600">
                    {plan.precoExibido}
                  </div>
                  <p className="text-base text-gray-700">{plan.descricao}</p>
                </div>

                {/* Plan Content */}
                <div className="p-6">
                  <div className="mb-6">
                    <p className="mb-4 font-medium text-gray-900">
                      Funcionalidades:
                    </p>
                    <ul className="space-y-3">
                      {/* Basic features (available in all plans) */}
                      <li className="flex items-start gap-3">
                        <span className="mt-1 text-lg font-bold text-green-600">
                          ✓
                        </span>
                        <span className="text-base text-gray-700">
                          1 carteira
                        </span>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="mt-1 text-lg font-bold text-green-600">
                          ✓
                        </span>
                        <span className="text-base text-gray-700">
                          Registro manual de ativos
                        </span>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="mt-1 text-lg font-bold text-green-600">
                          ✓
                        </span>
                        <span className="text-base text-gray-700">
                          Dados básicos de mercado
                        </span>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="mt-1 text-lg font-bold text-green-600">
                          ✓
                        </span>
                        <span className="text-base text-gray-700">
                          Metas por classe
                        </span>
                      </li>
                      <li className="flex items-start gap-3">
                        <span className="mt-1 text-lg font-bold text-green-600">
                          ✓
                        </span>
                        <span className="text-base text-gray-700">
                          Planejamento de aporte por classe
                        </span>
                      </li>

                      {/* Plan-specific features */}
                      {plan.id === "free" && (
                        <li className="flex items-start gap-3">
                          <span className="mt-1 text-lg font-bold text-blue-600">
                            ◆
                          </span>
                          <span className="text-base text-gray-700">
                            Até 10 ativos
                          </span>
                        </li>
                      )}

                      {plan.id !== "free" && (
                        <>
                          <li className="flex items-start gap-3">
                            <span className="mt-1 text-lg font-bold text-green-600">
                              ✓
                            </span>
                            <span className="text-base text-gray-700">
                              Ativos ilimitados
                            </span>
                          </li>
                          <li className="flex items-start gap-3">
                            <span className="mt-1 text-lg font-bold text-green-600">
                              ✓
                            </span>
                            <span className="text-base text-gray-700">
                              Metas por ativo
                            </span>
                          </li>
                          <li className="flex items-start gap-3">
                            <span className="mt-1 text-lg font-bold text-green-600">
                              ✓
                            </span>
                            <span className="text-base text-gray-700">
                              Distribuição do aporte por ativo
                            </span>
                          </li>
                          <li className="flex items-start gap-3">
                            <span className="mt-1 text-lg font-bold text-green-600">
                              ✓
                            </span>
                            <span className="text-base text-gray-700">
                              Indicadores fundamentalistas completos
                            </span>
                          </li>
                          <li className="flex items-start gap-3">
                            <span className="mt-1 text-lg font-bold text-green-600">
                              ✓
                            </span>
                            <span className="text-base text-gray-700">
                              Histórico de planejamentos
                            </span>
                          </li>
                        </>
                      )}

                      {plan.id === "pro" && (
                        <>
                          <li className="flex items-start gap-3">
                            <span className="mt-1 text-lg font-bold text-green-600">
                              ✓
                            </span>
                            <span className="text-base text-gray-700">
                              Múltiplas carteiras
                            </span>
                          </li>
                          <li className="flex items-start gap-3">
                            <span className="mt-1 text-lg font-bold text-green-600">
                              ✓
                            </span>
                            <span className="text-base text-gray-700">
                              Relatórios avançados
                            </span>
                          </li>
                          <li className="flex items-start gap-3">
                            <span className="mt-1 text-lg font-bold text-green-600">
                              ✓
                            </span>
                            <span className="text-base text-gray-700">
                              Exportação
                            </span>
                          </li>
                          <li className="flex items-start gap-3">
                            <span className="mt-1 text-lg font-bold text-blue-600">
                              ◆
                            </span>
                            <span className="text-base text-gray-700">
                              Relatórios em PDF
                            </span>
                          </li>
                        </>
                      )}
                    </ul>
                  </div>

                  {/* Coming Soon Features */}
                  {plan.features.some((f) => isFeatureComingSoon(f)) && (
                    <div className="mb-6 border-t border-slate-200 pt-6">
                      <p className="mb-3 font-medium text-gray-900">Em breve:</p>
                      <ul className="space-y-2">
                        {plan.features
                          .filter((f) => isFeatureComingSoon(f))
                          .map((feature) => (
                            <li
                              key={feature}
                              className="flex items-start gap-3 text-base text-gray-600"
                            >
                              <span className="mt-1 text-sm">◆</span>
                              <span>{getFeatureLabel(feature)}</span>
                            </li>
                          ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* CTA */}
                {!isCurrentPlan && (
                  <div className="border-t border-slate-200 p-6">
                    {plan.id === "free" ? (
                      <button
                        disabled
                        className="w-full rounded-lg bg-gray-300 px-6 py-3 text-base font-medium text-gray-500 cursor-not-allowed"
                      >
                        Seu plano atual
                      </button>
                    ) : (
                      <CheckoutButton
                        planId={plan.id}
                        planNome={plan.nome}
                        isDisabled={false}
                      />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Info Box */}
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-6">
          <p className="text-center text-base text-amber-900">
            <span className="font-medium">Fase atual:</span> Pagamento ainda não
            disponível. Todos os recursos estão sendo desenvolvidos. Faça login
            para ver seu plano atual.
          </p>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <p className="text-base text-gray-700">
              O Aportei é uma ferramenta de organização, acompanhamento e
              simulação de investimentos. As informações apresentadas não
              constituem recomendação de compra ou venda de ativos.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
