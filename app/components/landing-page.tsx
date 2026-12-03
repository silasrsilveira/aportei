import Link from "next/link";
import { LandingHeader } from "./landing-header";

const allocationExamples = [
  { label: "Ações", value: "40%", width: "40%", color: "green" },
  { label: "FIIs", value: "30%", width: "30%", color: "mint" },
  { label: "Renda Fixa", value: "20%", width: "20%", color: "gold" },
  { label: "ETFs", value: "10%", width: "10%", color: "blue" },
];

const problemCards = [
  {
    number: "01",
    title: "Planilhas espalhadas",
    text: "Informações em lugares diferentes dificultam enxergar o conjunto.",
  },
  {
    number: "02",
    title: "Não saber quanto cada ativo representa",
    text: "Nem sempre é simples visualizar quanto cada posição representa.",
  },
  {
    number: "03",
    title: "Dificuldade para acompanhar preço médio",
    text: "Compras e vendas acumuladas pedem um histórico organizado.",
  },
  {
    number: "04",
    title: "Novo aporte sem visualizar a estratégia",
    text: "É útil simular o impacto do novo valor antes de registrá-lo.",
  },
];

const features = [
  {
    number: "01",
    title: "Carteira organizada",
    text: "Registre compras e vendas e acompanhe suas posições em um único lugar.",
  },
  {
    number: "02",
    title: "Dados de mercado",
    text: "Acompanhe cotações e indicadores para analisar os ativos da sua carteira.",
  },
  {
    number: "03",
    title: "Metas de alocação",
    text: "Defina quanto deseja manter em cada classe e em cada ativo.",
  },
  {
    number: "04",
    title: "Planejador de aportes",
    text: "Simule como distribuir um novo aporte seguindo as metas definidas por você.",
  },
  {
    number: "05",
    title: "Histórico",
    text: "Mantenha suas movimentações e planejamentos organizados.",
  },
  {
    number: "06",
    title: "Evolução da carteira",
    text: "Veja patrimônio, custo investido, resultado e distribuição.",
  },
];

const steps = [
  {
    number: "01",
    title: "Monte sua carteira",
    text: "Registre os investimentos que você já possui.",
  },
  {
    number: "02",
    title: "Defina sua estratégia",
    text: "Escolha suas próprias metas de alocação por classe e ativo.",
  },
  {
    number: "03",
    title: "Planeje seu próximo aporte",
    text: "Informe o valor e visualize como ele se encaixa nas metas definidas por você.",
  },
];

const plans = [
  {
    name: "GRÁTIS",
    price: "R$ 0",
    cadence: "",
    description: "O essencial para organizar sua carteira.",
    features: [
      "Uma carteira",
      "Registro manual de investimentos",
      "Acompanhamento de posições",
      "Dados básicos de mercado",
      "Metas por classe",
      "Simulação de aportes",
    ],
    action: "Começar grátis",
    href: "/cadastro",
    featured: false,
  },
  {
    name: "APORTEI PLUS",
    price: "R$ 14,90",
    cadence: "/mês",
    description: "Mais recursos para acompanhar seus ativos.",
    features: [
      "Tudo do plano grátis",
      "Ativos ilimitados",
      "Metas por ativo",
      "Histórico de planejamentos",
      "Indicadores fundamentalistas",
      "Relatórios avançados",
      "Exportação de dados",
    ],
    action: "Experimentar Plus",
    href: "/cadastro",
    featured: true,
  },
  {
    name: "APORTEI PRO",
    price: "R$ 24,90",
    cadence: "/mês",
    description: "Recursos ampliados para sua organização patrimonial.",
    features: [
      "Tudo do Plus",
      "Múltiplas carteiras",
      "Análises avançadas de concentração",
      "Relatórios em PDF",
      "Recursos futuros de acompanhamento patrimonial",
    ],
    action: "Conhecer Pro",
    href: "/cadastro",
    featured: false,
  },
];

export function LandingPage() {
  return (
    <div className="landing-page">
      <LandingHeader />
      <main>
        <section className="landing-hero">
          <div className="landing-container landing-hero-grid">
            <div className="landing-hero-copy">
              <span className="landing-eyebrow">
                <i aria-hidden="true" />
                INVISTA COM ESTRATÉGIA
              </span>
              <h1>
                Sua carteira organizada.
                <br />
                Seus aportes com <span>propósito.</span>
              </h1>
              <p>
                Acompanhe seus investimentos, defina sua própria estratégia e
                simule seus próximos aportes em um só lugar.
              </p>
              <div className="landing-hero-actions">
                <Link
                  className="landing-button landing-button-primary"
                  href="/cadastro"
                >
                  Começar grátis
                </Link>
                <a className="landing-button landing-button-secondary" href="#recursos">
                  Conhecer recursos
                </a>
              </div>
              <span className="landing-hero-note">
                <i aria-hidden="true">✓</i>
                Sem precisar de planilhas.
              </span>
            </div>

            <div
              className="landing-product-preview"
              aria-label="Exemplo ilustrativo do painel do Aportei"
            >
              <div className="landing-preview-window">
                <div className="landing-preview-topbar">
                  <div className="landing-preview-brand">
                    <span className="landing-brand-mark" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                    <strong>Minha carteira</strong>
                  </div>
                  <span className="landing-preview-period">Visão geral</span>
                </div>
                <div className="landing-preview-metrics">
                  <article>
                    <span>Patrimônio</span>
                    <strong>R$ 127.450,80</strong>
                    <small>Exemplo demonstrativo</small>
                  </article>
                  <article>
                    <span>Rentabilidade</span>
                    <strong className="landing-preview-return">+8,42%</strong>
                    <small>Exemplo demonstrativo</small>
                  </article>
                </div>
                <article className="landing-preview-allocation">
                  <div className="landing-preview-card-heading">
                    <div>
                      <strong>Distribuição</strong>
                      <span>Por classe de ativo</span>
                    </div>
                    <span className="landing-preview-dots" aria-hidden="true">···</span>
                  </div>
                  <div className="landing-allocation-list">
                    {allocationExamples.map((item) => (
                      <div className="landing-allocation-row" key={item.label}>
                        <div className="landing-allocation-label">
                          <span><i className={item.color} />{item.label}</span>
                          <strong>{item.value}</strong>
                        </div>
                        <div className="landing-allocation-track" aria-hidden="true">
                          <i
                            className={item.color}
                            style={{ width: item.width }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
                <article className="landing-preview-contribution">
                  <div className="landing-preview-contribution-icon" aria-hidden="true">
                    ↗
                  </div>
                  <div>
                    <span>Próximo aporte</span>
                    <strong>R$ 1.500,00</strong>
                    <p>
                      Simule como seu novo aporte se encaixa nas metas definidas
                      por você.
                    </p>
                  </div>
                  <span className="landing-preview-arrow" aria-hidden="true">→</span>
                </article>
              </div>
              <span className="landing-illustration-caption">Exemplo ilustrativo.</span>
            </div>
          </div>
        </section>

        <section className="landing-problem landing-section">
          <div className="landing-container">
            <div className="landing-section-heading landing-section-heading-centered">
              <span className="landing-section-kicker">MAIS CLAREZA NO DIA A DIA</span>
              <h2>
                Investir já exige decisões demais.
                <br />
                Organizar a carteira não deveria.
              </h2>
            </div>
            <div className="landing-problem-grid">
              {problemCards.map((card) => (
                <article className="landing-problem-card" key={card.number}>
                  <span>{card.number}</span>
                  <h3>{card.title}</h3>
                  <p>{card.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="landing-features landing-section" id="recursos">
          <div className="landing-container">
            <div className="landing-section-heading">
              <span className="landing-section-kicker">RECURSOS</span>
              <h2>Tudo que você precisa para acompanhar sua estratégia.</h2>
              <p>
                Ferramentas para organizar informações e visualizar sua carteira
                com mais contexto.
              </p>
            </div>
            <div className="landing-feature-grid">
              {features.map((feature) => (
                <article className="landing-feature-card" key={feature.number}>
                  <span className="landing-feature-number">{feature.number}</span>
                  <h3>{feature.title}</h3>
                  <p>{feature.text}</p>
                  <span className="landing-feature-arrow" aria-hidden="true">↗</span>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="landing-how landing-section" id="como-funciona">
          <div className="landing-container">
            <div className="landing-section-heading landing-section-heading-centered">
              <span className="landing-section-kicker">COMO FUNCIONA</span>
              <h2>Organização em três passos.</h2>
            </div>
            <div className="landing-steps">
              {steps.map((step) => (
                <article className="landing-step" key={step.number}>
                  <span className="landing-step-number">{step.number}</span>
                  <div className="landing-step-line" aria-hidden="true" />
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </article>
              ))}
            </div>
            <p className="landing-control-note">
              <span aria-hidden="true">✳</span>
              Você continua no controle das decisões.
            </p>
          </div>
        </section>

        <section className="landing-difference landing-section">
          <div className="landing-container landing-difference-grid">
            <div className="landing-difference-copy">
              <span className="landing-section-kicker">UMA FERRAMENTA, NÃO UM ORÁCULO</span>
              <h2>O Aportei não escolhe investimentos por você.</h2>
              <p>
                Você define a estratégia. O Aportei organiza os números, mostra
                os desvios e permite simular cenários.
              </p>
              <span className="landing-difference-disclaimer">
                Sem recomendação automática de compra ou venda.
              </span>
            </div>
            <div className="landing-strategy-visual">
              <article className="landing-strategy-card">
                <span className="landing-strategy-label">VOCÊ DEFINE</span>
                {allocationExamples.map((item) => (
                  <div className="landing-strategy-row" key={item.label}>
                    <span>{item.label}</span>
                    <strong>{item.value}</strong>
                  </div>
                ))}
              </article>
              <div className="landing-strategy-connector" aria-hidden="true">↓</div>
              <article className="landing-strategy-card landing-strategy-output">
                <span className="landing-strategy-label">APORTEI ORGANIZA</span>
                <ul>
                  <li><i aria-hidden="true">✓</i>Situação atual</li>
                  <li><i aria-hidden="true">✓</i>Desvios das metas</li>
                  <li><i aria-hidden="true">✓</i>Simulação do aporte</li>
                  <li><i aria-hidden="true">✓</i>Distribuição projetada</li>
                </ul>
              </article>
            </div>
          </div>
        </section>

        <section className="landing-plans landing-section" id="planos">
          <div className="landing-container">
            <div className="landing-section-heading landing-section-heading-centered">
              <span className="landing-section-kicker">PLANOS</span>
              <h2>Comece no seu ritmo.</h2>
              <p>Os planos estão em fase de lançamento.</p>
            </div>
            <div className="landing-plan-grid">
              {plans.map((plan) => (
                <article
                  className={`landing-plan-card${plan.featured ? " is-featured" : ""}`}
                  key={plan.name}
                >
                  {plan.featured && (
                    <span className="landing-plan-badge">MAIS POPULAR</span>
                  )}
                  <span className="landing-plan-name">{plan.name}</span>
                  <h3>
                    {plan.price}
                    <small>{plan.cadence}</small>
                  </h3>
                  <p className="landing-plan-description">{plan.description}</p>
                  <ul>
                    {plan.features.map((feature) => (
                      <li key={feature}><i aria-hidden="true">✓</i>{feature}</li>
                    ))}
                  </ul>
                  <Link
                    className={`landing-button ${plan.featured ? "landing-button-primary" : "landing-button-secondary"}`}
                    href={plan.href}
                  >
                    {plan.action}
                  </Link>
                </article>
              ))}
            </div>
            <p className="landing-plan-note">
              Planos e valores sujeitos a alteração durante o lançamento.
            </p>
          </div>
        </section>

        <section className="landing-final-cta">
          <div className="landing-container landing-final-cta-inner">
            <span className="landing-section-kicker">COMECE COM CLAREZA</span>
            <h2>Seu próximo aporte começa com uma estratégia clara.</h2>
            <p>
              Organize sua carteira e acompanhe as metas que você definiu.
            </p>
            <Link className="landing-button landing-button-light" href="/cadastro">
              Criar minha conta grátis
            </Link>
            <span>Leva menos de 2 minutos para começar.</span>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-container">
          <div className="landing-footer-main">
            <div className="landing-footer-brand">
              <Link className="landing-brand" href="/" aria-label="Aportei, página inicial">
                <span className="landing-brand-mark" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <span>APORTEI</span>
              </Link>
              <p>Sua carteira. Seus aportes. Sua evolução.</p>
            </div>
            <div className="landing-footer-links">
              <div>
                <strong>Produto</strong>
                <a href="#recursos">Recursos</a>
                <a href="#planos">Planos</a>
              </div>
              <div>
                <strong>Conta</strong>
                <Link href="/login">Entrar</Link>
                <Link href="/cadastro">Criar conta</Link>
              </div>
              <div>
                <strong>Legal</strong>
                <Link href="/termos">Termos de Uso</Link>
                <Link href="/privacidade">Política de Privacidade</Link>
              </div>
            </div>
          </div>
          <p className="landing-footer-disclaimer">
            O Aportei é uma ferramenta de organização, acompanhamento e
            simulação de investimentos. As informações apresentadas não
            constituem recomendação de compra ou venda de ativos.
          </p>
          <div className="landing-footer-bottom">
            <span>© 2026 Aportei.</span>
            <span>Sua carteira. Seus aportes. Sua evolução.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
