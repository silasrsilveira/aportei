import Link from "next/link";
import { LegalPage } from "../components/legal-page";
import { formatVersionDate, LEGAL_VERSIONS } from "@/lib/legal/versions";

export const metadata = {
  title: "Termos de Uso | Aportei",
  description:
    "Termos de Uso do Aportei. Leia as condições de uso da plataforma de organização e acompanhamento de investimentos.",
};

export default function TermosPage() {
  return (
    <LegalPage 
      title="Termos de Uso" 
      lastUpdated={formatVersionDate(LEGAL_VERSIONS.termos)}
      version={LEGAL_VERSIONS.termos}
      legalType="termos"
    >
      <section id="sobre">
        <h2>1. Sobre o Aportei</h2>
        <p>
          O Aportei é uma plataforma digital que funciona como ferramenta de organização,
          acompanhamento e simulação de investimentos. Permite que você registre suas carteiras,
          movimentações (compras e vendas) e defina metas de alocação por classe de ativos.
        </p>
      </section>

      <section id="aceitacao">
        <h2>2. Aceitação dos Termos</h2>
        <p>
          Ao criar uma conta e usar o Aportei, você concorda com estes Termos de Uso. Se não
          concordar com alguma disposição, não utilize a plataforma. Nós nos reservamos o direito
          de modificar estes termos a qualquer momento.
        </p>
      </section>

      <section id="cadastro">
        <h2>3. Cadastro e Conta</h2>
        <p>
          Para usar o Aportei, você deve criar uma conta fornecendo um email válido e uma senha
          segura. Você é responsável por manter a confidencialidade de suas credenciais e pelas
          atividades realizadas em sua conta.
        </p>
        <p>
          Você concorda em fornecer informações precisas e atualizadas. Qualquer uso não autorizado
          de sua conta deve ser reportado imediatamente.
        </p>
      </section>

      <section id="funcionalidades">
        <h2>4. Funcionalidades</h2>
        <p>
          O Aportei oferece funcionalidades como:
        </p>
        <ul>
          <li>Registro de carteiras de investimentos</li>
          <li>Registro de movimentações (compras, vendas, outros movimentos)</li>
          <li>Definição de metas de alocação por classe de ativos</li>
          <li>Acompanhamento de posições e rentabilidade</li>
          <li>Simulação de aportes baseada em metas definidas</li>
          <li>Visualização de dados de mercado e indicadores</li>
        </ul>
        <p>
          Essas funcionalidades estão sujeitas à disponibilidade e podem ser alteradas, melhoradas
          ou descontinuadas a qualquer momento.
        </p>
      </section>

      <section id="dados-investimentos">
        <h2>5. Dados de Investimentos</h2>
        <p>
          Seus dados de investimentos (carteiras, movimentações, metas) são informações que você
          insere manualmente na plataforma. Você é o responsável pela precisão e integridade desses
          dados. O Aportei não realiza validação automática de dados contra bases externas.
        </p>
        <p>
          Sugerimos que você mantenha registros próprios e externos para fins de auditoria e
          conformidade fiscal.
        </p>
      </section>

      <section id="dados-mercado">
        <h2>6. Dados de Mercado</h2>
        <p>
          Informações de cotações, indicadores e dados fundamentalistas disponibilizados no Aportei
          provêm de provedores externos. Essas informações:
        </p>
        <ul>
          <li>Podem possuir data de referência e não refletem necessariamente situação em tempo real</li>
          <li>
            Estão sujeitas a atrasos, indisponibilidades ou inconsistências originadas de provedores
            terceiros
          </li>
          <li>Não devem ser consideradas como consultoria financeira</li>
        </ul>
        <p>
          Recomendamos que você confirme informações relevantes em fontes oficiais antes de tomar
          decisões de investimento.
        </p>
      </section>

      <section id="simulacoes">
        <h2>7. Simulações e Metas</h2>
        <p>
          Metas de alocação são definidas exclusivamente por você. As simulações do Aportei utilizam
          essas metas como base, junto com seus dados de investimentos, para sugerir próximos passos
          na organização de sua carteira.
        </p>
        <p>
          Simulações são ferramentas auxiliares e não representam recomendações de investimento ou
          garantias de resultados.
        </p>
      </section>

      <section id="ausencia-recomendacao">
        <h2>8. Ausência de Recomendação de Investimentos</h2>
        <p className="legal-important">
          <strong>O Aportei é uma ferramenta de organização, acompanhamento e simulação.</strong> O
          Aportei não realiza recomendação individualizada de compra ou venda de ativos e não
          substitui avaliação profissional independente.
        </p>
        <p>
          Especificamente:
        </p>
        <ul>
          <li>Metas são definidas exclusivamente por você</li>
          <li>Simulações utilizam essas metas definidas por você</li>
          <li>Decisões de investimento permanecem sob sua total responsabilidade</li>
          <li>Rentabilidade passada não representa garantia de resultados futuros</li>
        </ul>
        <p>
          Consulte um profissional qualificado antes de tomar decisões significativas sobre
          investimentos.
        </p>
      </section>

      <section id="responsabilidades">
        <h2>9. Responsabilidades do Usuário</h2>
        <p>Você concorda em:</p>
        <ul>
          <li>Usar o Aportei de forma lícita e ética</li>
          <li>Não tentar contornar medidas de segurança</li>
          <li>Não utilizar a plataforma para fraude, lavagem de dinheiro ou outras atividades ilícitas</li>
          <li>Respeitar os direitos de propriedade intelectual do Aportei</li>
          <li>Manter sigilo sobre sua senha e credenciais</li>
        </ul>
      </section>

      <section id="disponibilidade">
        <h2>10. Disponibilidade do Serviço</h2>
        <p>
          O Aportei é fornecido "como está". Embora nos esforçemos para manter alta disponibilidade,
          não garantimos que o serviço será ininterrupto ou livre de erros.
        </p>
        <p>
          Manutenções programadas e indisponibilidades podem ocorrer. Nós não somos responsáveis por
          danos resultantes de interrupções de serviço, perda de dados ou indisponibilidades causadas
          por fatores fora do nosso controle.
        </p>
      </section>

      <section id="planos">
        <h2>11. Planos e Pagamentos</h2>
        <p>
          O Aportei pode oferecer diferentes planos de serviço, incluindo opções gratuitas e pagas.
          Cobranças de planos pagos serão realizadas conforme o método de pagamento registrado em
          sua conta.
        </p>
        <p>
          Você pode cancelar uma assinatura paga a qualquer momento através das configurações de sua
          conta. Reembolsos, quando aplicáveis, seguem a política específica do plano contratado.
        </p>
      </section>

      <section id="propriedade">
        <h2>12. Propriedade Intelectual</h2>
        <p>
          Todo o conteúdo do Aportei, incluindo código, design, textos e gráficos, é protegido por
          direitos autorais e leis de propriedade intelectual. Você não pode reproduzir, modificar ou
          distribuir esse conteúdo sem autorização.
        </p>
        <p>
          Seus dados de investimentos permanecem sua propriedade. Ao usar o Aportei, você concede à
          plataforma licença para armazenar, processar e exibir esses dados conforme necessário para
          oferecer o serviço.
        </p>
      </section>

      <section id="suspensao">
        <h2>13. Suspensão e Encerramento</h2>
        <p>
          Podemos suspender ou encerrar sua conta se detectarmos violação destes termos, atividades
          ilícitas ou abuso da plataforma.
        </p>
        <p>
          Você pode solicitar o encerramento de sua conta a qualquer momento através das
          configurações. Dados serão tratados conforme a Política de Privacidade.
        </p>
      </section>

      <section id="alteracoes">
        <h2>14. Alterações dos Termos</h2>
        <p>
          Nós nos reservamos o direito de modificar estes Termos de Uso a qualquer momento. Alterações
          significativas serão notificadas por email ou através de aviso na plataforma. O uso continuado
          do Aportei após alterações constitui aceitação dos novos termos.
        </p>
      </section>

      <section id="legislacao">
        <h2>15. Legislação Aplicável</h2>
        <p>
          Estes Termos de Uso são regidos pelas leis da República Federativa do Brasil. Qualquer
          disputa será resolvida conforme a lei aplicável.
        </p>
      </section>

      <section id="contato">
        <h2>16. Contato</h2>
        <p>
          Para dúvidas sobre os Termos de Uso, entre em contato conosco através da seção de Contato
          do Aportei ou envie um email para a caixa de entrada da plataforma.
        </p>
      </section>
    </LegalPage>
  );
}
