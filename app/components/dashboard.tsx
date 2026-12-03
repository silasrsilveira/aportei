import type { ReactNode } from "react";

type IconName =
  | "overview"
  | "wallet"
  | "assets"
  | "income"
  | "plan"
  | "goals"
  | "reports"
  | "settings"
  | "plus"
  | "arrow"
  | "calendar"
  | "bell"
  | "chevron";

function Icon({
  name,
  size = 20,
}: {
  name: IconName;
  size?: number;
}) {
  const paths: Record<IconName, ReactNode> = {
    overview: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="5" rx="1.5" />
        <rect x="14" y="12" width="7" height="9" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
      </>
    ),
    wallet: (
      <>
        <rect x="3" y="5" width="18" height="15" rx="2.5" />
        <path d="M3 9h18M16 15h.01M7 5V3h11" />
      </>
    ),
    assets: (
      <>
        <path d="M4 19V9m5 10V5m5 14v-7m5 7V3" />
        <path d="M2 19h20" />
      </>
    ),
    income: (
      <>
        <path d="M12 3v18m5-13c0-1.7-1.8-3-5-3s-5 1.3-5 3 1.6 2.7 5 3 5 1.3 5 3-1.8 3-5 3-5-1.3-5-3" />
      </>
    ),
    plan: (
      <>
        <path d="M12 8v8m-4-4h8" />
        <circle cx="12" cy="12" r="9" />
      </>
    ),
    goals: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1" />
      </>
    ),
    reports: (
      <>
        <path d="M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
        <path d="M14 3v5h5M9 13h6m-6 4h6" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="m19.4 15 .1.1 1.2.9-1.2 2.1-1.4-.5a8 8 0 0 1-1.7 1l-.2 1.5h-2.4l-.3-1.5a8 8 0 0 1-1.7-1l-1.4.5-1.2-2.1 1.2-.9a7 7 0 0 1 0-2l-1.2-.9 1.2-2.1 1.4.5a8 8 0 0 1 1.7-1l.3-1.5h2.4l.2 1.5a8 8 0 0 1 1.7 1l1.4-.5 1.2 2.1-1.2.9a7 7 0 0 1-.1 2Z" />
      </>
    ),
    plus: <path d="M12 5v14m-7-7h14" />,
    arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
      </>
    ),
    bell: (
      <>
        <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4" />
      </>
    ),
    chevron: <path d="m9 18 6-6-6-6" />,
  };

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

const navigation: { label: string; icon: IconName; href: string }[] = [
  { label: "Visão Geral", icon: "overview", href: "#overview" },
  { label: "Minha Carteira", icon: "wallet", href: "#portfolio" },
  { label: "Ativos", icon: "assets", href: "#assets" },
  { label: "Proventos", icon: "income", href: "#income" },
  { label: "Planejar Aporte", icon: "plan", href: "#planning" },
  { label: "Metas", icon: "goals", href: "#goals" },
  { label: "Relatórios", icon: "reports", href: "#reports" },
];

const assets = [
  { ticker: "PETR4", name: "Petrobras", quantity: "120", average: "R$ 34,80", price: "R$ 38,42", return: "+10,40%", value: "R$ 4.610,40" },
  { ticker: "BBAS3", name: "Banco do Brasil", quantity: "200", average: "R$ 25,10", price: "R$ 28,76", return: "+14,58%", value: "R$ 5.752,00" },
  { ticker: "WEGE3", name: "WEG", quantity: "80", average: "R$ 36,40", price: "R$ 42,15", return: "+15,80%", value: "R$ 3.372,00" },
  { ticker: "ITSA4", name: "Itaúsa", quantity: "350", average: "R$ 9,85", price: "R$ 10,92", return: "+10,86%", value: "R$ 3.822,00" },
  { ticker: "HGLG11", name: "CSHG Logística", quantity: "24", average: "R$ 158,20", price: "R$ 164,90", return: "+4,23%", value: "R$ 3.957,60" },
  { ticker: "MXRF11", name: "Maxi Renda", quantity: "410", average: "R$ 10,12", price: "R$ 10,38", return: "+2,57%", value: "R$ 4.255,80" },
];

const allocation = [
  { label: "Ações", value: "40%", color: "var(--green-600)", width: "40%" },
  { label: "FIIs", value: "30%", color: "var(--mint-500)", width: "30%" },
  { label: "Renda Fixa", value: "20%", color: "var(--gold-400)", width: "20%" },
  { label: "ETFs", value: "10%", color: "var(--blue-400)", width: "10%" },
];

function Brand() {
  return (
    <a className="brand" href="#overview" aria-label="APORTEI, início">
      <span className="brand-mark" aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
      <span className="brand-name">aportei<span>.</span></span>
    </a>
  );
}

function Sidebar() {
  return (
    <>
      <aside className="sidebar">
        <Brand />
        <div className="nav-caption">MENU PRINCIPAL</div>
        <nav className="navigation" aria-label="Menu principal">
          {navigation.map((item, index) => (
            <a
              className={`nav-link${index === 0 ? " active" : ""}`}
              href={item.href}
              key={item.label}
              aria-current={index === 0 ? "page" : undefined}
            >
              <Icon name={item.icon} size={19} />
              <span>{item.label}</span>
              {item.label === "Planejar Aporte" && <span className="nav-new">NOVO</span>}
            </a>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <a className="nav-link" href="#settings">
            <Icon name="settings" size={19} />
            <span>Configurações</span>
          </a>
          <div className="help-card">
            <span className="help-icon">?</span>
            <div>
              <strong>Precisa de ajuda?</strong>
              <span>Acesse nossa central</span>
            </div>
            <Icon name="chevron" size={16} />
          </div>
          <div className="profile">
            <div className="avatar">SS</div>
            <div className="profile-copy">
              <strong>Silas Silva</strong>
              <span>Investidor</span>
            </div>
            <span className="profile-menu">···</span>
          </div>
        </div>
      </aside>
      <div className="mobile-navigation">
        <Brand />
        <nav aria-label="Menu principal">
          {navigation.slice(0, 5).map((item, index) => (
            <a
              className={`mobile-nav-link${index === 0 ? " active" : ""}`}
              href={item.href}
              key={item.label}
              aria-label={item.label}
              aria-current={index === 0 ? "page" : undefined}
            >
              <Icon name={item.icon} size={19} />
              <span>{item.label}</span>
            </a>
          ))}
        </nav>
      </div>
    </>
  );
}

function MetricCard({
  label,
  value,
  note,
  icon,
  iconClass,
  trend,
}: {
  label: string;
  value: string;
  note: ReactNode;
  icon: IconName;
  iconClass: string;
  trend?: string;
}) {
  return (
    <article className="metric-card">
      <div className="metric-top">
        <span className={`metric-icon ${iconClass}`}><Icon name={icon} size={19} /></span>
        {trend && <span className="metric-trend">{trend}</span>}
      </div>
      <p className="metric-label">{label}</p>
      <p className="metric-value">{value}</p>
      <p className="metric-note">{note}</p>
    </article>
  );
}

function SectionHeading({
  id,
  title,
  description,
  action,
}: {
  id?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-heading">
      <div>
        <h2 id={id}>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}

function EvolutionChart() {
  const points =
    "0,174 40,164 80,168 120,143 160,151 200,126 240,134 280,110 320,116 360,91 400,102 440,72 480,80 520,54 560,63 600,40 640,46 680,22";

  return (
    <div className="chart-wrap">
      <div className="chart-y-labels" aria-hidden="true">
        <span>R$ 140 mil</span><span>R$ 120 mil</span><span>R$ 100 mil</span><span>R$ 80 mil</span>
      </div>
      <svg className="evolution-chart" viewBox="0 0 680 200" role="img" aria-label="Gráfico ilustrativo da evolução do patrimônio ao longo do ano">
        <defs>
          <linearGradient id="chart-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#31a778" stopOpacity=".19" />
            <stop offset="100%" stopColor="#31a778" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path className="chart-grid" d="M0 25H680M0 75H680M0 125H680M0 175H680" />
        <polygon points={`0,200 ${points} 680,200`} fill="url(#chart-fill)" />
        <polyline points={points} fill="none" stroke="#21845f" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="680" cy="22" r="5" fill="#21845f" stroke="white" strokeWidth="3" />
      </svg>
      <div className="chart-x-labels" aria-hidden="true">
        <span>Jan</span><span>Fev</span><span>Mar</span><span>Abr</span><span>Mai</span><span>Jun</span><span>Jul</span><span>Ago</span><span>Set</span><span>Out</span><span>Nov</span><span>Dez</span>
      </div>
    </div>
  );
}

function AllocationCard() {
  return (
    <section className="panel allocation-panel" aria-labelledby="allocation-title">
      <SectionHeading
        id="allocation-title"
        title="Alocação da carteira"
        description="Distribuição por classe de ativo"
        action={<button className="icon-button" aria-label="Mais opções da alocação">···</button>}
      />
      <div className="allocation-content">
        <div className="donut-chart" role="img" aria-label="Ações 40%, FIIs 30%, Renda Fixa 20% e ETFs 10%">
          <div className="donut-center">
            <span>Total investido</span>
            <strong>R$ 108,5 mil</strong>
          </div>
        </div>
        <div className="allocation-legend">
          {allocation.map((item) => (
            <div className="allocation-item" key={item.label}>
              <span className="legend-name"><i style={{ backgroundColor: item.color }} />{item.label}</span>
              <strong>{item.value}</strong>
              <div className="allocation-track"><span style={{ width: item.width, backgroundColor: item.color }} /></div>
            </div>
          ))}
        </div>
      </div>
      <a className="text-link" href="#assets">Ver composição detalhada <Icon name="arrow" size={15} /></a>
    </section>
  );
}

function PortfolioTable() {
  return (
    <section className="panel portfolio-panel" id="portfolio" aria-labelledby="portfolio-title">
      <SectionHeading
        id="portfolio-title"
        title="Minha carteira"
        description="Acompanhe o desempenho dos seus ativos"
        action={<a className="text-link portfolio-link" href="#assets">Ver carteira completa <Icon name="arrow" size={15} /></a>}
      />
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Ativo</th>
              <th>Quantidade</th>
              <th>Preço médio</th>
              <th>Cotação atual</th>
              <th>Rentabilidade</th>
              <th className="align-right">Valor atual</th>
            </tr>
          </thead>
          <tbody>
            {assets.map((asset, index) => (
              <tr key={asset.ticker}>
                <td>
                  <div className="asset-name">
                    <span className={`asset-logo asset-logo-${index}`}>{asset.ticker.slice(0, 1)}</span>
                    <span><strong>{asset.ticker}</strong><small>{asset.name}</small></span>
                  </div>
                </td>
                <td>{asset.quantity}</td>
                <td>{asset.average}</td>
                <td>{asset.price}</td>
                <td><span className="positive-return">{asset.return}</span></td>
                <td className="align-right value-cell">{asset.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <a className="text-link table-mobile-link" href="#assets">Ver carteira completa <Icon name="arrow" size={15} /></a>
    </section>
  );
}

function NextContributionCard() {
  return (
    <section className="contribution-card" id="planning">
      <div className="contribution-decoration decoration-one" />
      <div className="contribution-decoration decoration-two" />
      <div className="contribution-copy">
        <span className="eyebrow"><span className="sparkle">✳</span> ORGANIZE SEU FUTURO</span>
        <h2>Seu próximo aporte</h2>
        <p>Você tem <strong>R$ 1.500 disponíveis</strong> para investir?</p>
        <span className="contribution-detail">Veja quais partes da sua carteira estão abaixo das metas definidas por você.</span>
        <a className="contribution-button" href="#goals">Planejar meu aporte <Icon name="arrow" size={16} /></a>
      </div>
      <div className="contribution-art" aria-hidden="true">
        <div className="art-glow" />
        <div className="coin coin-back">R$</div>
        <div className="coin coin-front">R$</div>
        <div className="art-line art-line-one" />
        <div className="art-line art-line-two" />
        <div className="art-dot" />
      </div>
    </section>
  );
}

export function Dashboard() {
  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content" id="overview">
        <header className="topbar">
          <div className="breadcrumb"><span>Início</span><Icon name="chevron" size={14} /><strong>Visão geral</strong></div>
          <div className="topbar-actions">
            <button className="icon-button notification-button" aria-label="Notificações">
              <Icon name="bell" size={19} /><span />
            </button>
            <div className="topbar-divider" />
            <div className="topbar-user">
              <div className="avatar">SS</div>
              <div><strong>Silas Silva</strong><span>Minha conta</span></div>
              <Icon name="chevron" size={15} />
            </div>
          </div>
        </header>

        <div className="dashboard-body">
          <section className="welcome-row">
            <div>
              <p className="welcome-date"><Icon name="calendar" size={15} /> QUARTA-FEIRA, 03 DE DEZEMBRO</p>
              <h1>Olá, Silas <span>✦</span></h1>
              <p className="welcome-subtitle">Aqui está o resumo da sua carteira</p>
            </div>
            <button className="primary-button"><Icon name="plus" size={18} /> Registrar investimento</button>
          </section>

          <section className="metrics-grid" aria-label="Resumo da carteira">
            <MetricCard label="Patrimônio total" value="R$ 127.450,80" note={<><span className="mini-trend">↗ 8,2%</span> vs. mês anterior</>} icon="wallet" iconClass="metric-icon-green" trend="↗ 17,47%" />
            <MetricCard label="Total investido" value="R$ 108.500,00" note="Valor aplicado na carteira" icon="assets" iconClass="metric-icon-blue" />
            <MetricCard label="Rentabilidade" value="+17,47%" note="Acima do CDI no período" icon="overview" iconClass="metric-icon-purple" trend="↗ 2,4%" />
            <MetricCard label="Proventos acumulados" value="R$ 8.740,20" note="Recebidos ao longo do ano" icon="income" iconClass="metric-icon-gold" />
          </section>

          <div className="overview-grid">
            <section className="panel evolution-panel" aria-labelledby="evolution-title">
              <SectionHeading
                id="evolution-title"
                title="Evolução do patrimônio"
                description="Acompanhe o crescimento da sua carteira"
                action={<button className="period-select">Este ano <Icon name="chevron" size={14} /></button>}
              />
              <div className="chart-summary"><strong>R$ 127.450,80</strong><span className="chart-growth">↗ 17,47%</span></div>
              <p className="chart-caption">+ R$ 18.950,80 no período</p>
              <EvolutionChart />
            </section>
            <AllocationCard />
          </div>

          <PortfolioTable />
          <NextContributionCard />
          <footer className="dashboard-footer">Seus dados são privados e estão sempre sob seu controle. <span>APORTEI <b>·</b> 2026</span></footer>
        </div>
      </main>
    </div>
  );
}
