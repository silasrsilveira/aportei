export type PlanType = "free" | "plus" | "pro";
export type PlanStatus = "active" | "trialing" | "past_due" | "canceled";

export type FeatureKey =
  | "unlimited_assets"
  | "metas_por_ativo"
  | "distribuicao_por_ativo"
  | "indicadores_avancados"
  | "historico_completo"
  | "multiplas_carteiras"
  | "relatorios_avancados"
  | "exportacao"
  | "relatorios_pdf";

export type LimitKey = "max_ativos" | "max_carteiras";

export interface Plan {
  id: PlanType;
  nome: string;
  preco: number;
  precoExibido: string;
  descricao: string;
  features: FeatureKey[];
  limits: Record<LimitKey, number>;
  destaque?: boolean;
}

export const PLANS: Record<PlanType, Plan> = {
  free: {
    id: "free",
    nome: "Grátis",
    preco: 0,
    precoExibido: "R$ 0",
    descricao: "Comece a organizar seus investimentos",
    features: [
      // Assets
      // unlimited_assets: false (max 10)
      // Metas
      // metas_por_ativo: false
      // distribuicao_por_ativo: false
      // Indicadores
      // indicadores_avancados: false
      // Histórico
      // historico_completo: false
      // Carteiras
      // multiplas_carteiras: false
      // Relatórios
      // relatorios_avancados: false
      // exportacao: false
      // relatorios_pdf: false
    ],
    limits: {
      max_ativos: 10,
      max_carteiras: 1,
    },
  },
  plus: {
    id: "plus",
    nome: "Plus",
    preco: 14.9,
    precoExibido: "R$ 14,90/mês",
    descricao: "Funcionalidades avançadas para sua estratégia",
    features: [
      "unlimited_assets",
      "metas_por_ativo",
      "distribuicao_por_ativo",
      "indicadores_avancados",
      "historico_completo",
    ],
    limits: {
      max_ativos: 999999,
      max_carteiras: 1,
    },
  },
  pro: {
    id: "pro",
    nome: "Pro",
    preco: 24.9,
    precoExibido: "R$ 24,90/mês",
    descricao: "Análise completa e controle total",
    features: [
      "unlimited_assets",
      "metas_por_ativo",
      "distribuicao_por_ativo",
      "indicadores_avancados",
      "historico_completo",
      "multiplas_carteiras",
      "relatorios_avancados",
      "exportacao",
      "relatorios_pdf",
    ],
    limits: {
      max_ativos: 999999,
      max_carteiras: 999999,
    },
  },
};

export function hasFeature(plan: PlanType, feature: FeatureKey): boolean {
  return PLANS[plan].features.includes(feature);
}

export function getPlanLimit(plan: PlanType, limit: LimitKey): number {
  return PLANS[plan].limits[limit];
}

export function getPlan(plan: PlanType): Plan {
  return PLANS[plan];
}

export function canAddAsset(plan: PlanType, currentAssetCount: number): boolean {
  const maxAssets = getPlanLimit(plan, "max_ativos");
  return currentAssetCount < maxAssets;
}

export function getFeatureLabel(feature: FeatureKey): string {
  const labels: Record<FeatureKey, string> = {
    unlimited_assets: "Ativos ilimitados",
    metas_por_ativo: "Metas por ativo",
    distribuicao_por_ativo: "Distribuição do aporte por ativo",
    indicadores_avancados: "Indicadores fundamentalistas avançados",
    historico_completo: "Histórico completo de planejamentos",
    multiplas_carteiras: "Múltiplas carteiras",
    relatorios_avancados: "Relatórios avançados",
    exportacao: "Exportação de dados",
    relatorios_pdf: "Relatórios em PDF",
  };
  return labels[feature];
}

export function getAllFeatures(): FeatureKey[] {
  return [
    "unlimited_assets",
    "metas_por_ativo",
    "distribuicao_por_ativo",
    "indicadores_avancados",
    "historico_completo",
    "multiplas_carteiras",
    "relatorios_avancados",
    "exportacao",
    "relatorios_pdf",
  ];
}

export function isFeatureComingSoon(feature: FeatureKey): boolean {
  const comingSoonFeatures: FeatureKey[] = [
    "multiplas_carteiras",
    "relatorios_avancados",
    "exportacao",
    "relatorios_pdf",
  ];
  return comingSoonFeatures.includes(feature);
}
