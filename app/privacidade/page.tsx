import { LegalPage } from "../components/legal-page";
import { formatVersionDate, LEGAL_VERSIONS } from "@/lib/legal/versions";

export const metadata = {
  title: "Política de Privacidade | Aportei",
  description:
    "Política de Privacidade do Aportei. Saiba como seus dados são coletados, usados e protegidos na plataforma.",
};

export default function PrivacidadePage() {
  return (
    <LegalPage 
      title="Política de Privacidade" 
      lastUpdated={formatVersionDate(LEGAL_VERSIONS.privacidade)}
      version={LEGAL_VERSIONS.privacidade}
      legalType="privacidade"
    >
      <section id="quem-somos">
        <h2>1. Quem Somos</h2>
        <p>
          O Aportei é uma plataforma digital de organização, acompanhamento e simulação de
          investimentos. Esta Política de Privacidade descreve como coletamos, usamos e protegemos
          suas informações pessoais.
        </p>
      </section>

      <section id="dados-tratados">
        <h2>2. Quais Dados Podem Ser Tratados</h2>
        <p>
          Conforme você utilize o Aportei, podemos coletar e processar os seguintes dados:
        </p>
        <ul>
          <li>Nome</li>
          <li>E-mail</li>
          <li>Identificador único de conta (ID de usuário)</li>
          <li>Carteiras cadastradas</li>
          <li>Movimentações de investimentos registradas manualmente</li>
          <li>Metas de alocação por classe de ativos</li>
          <li>Planejamentos de aportes salvos</li>
          <li>Informações técnicas (endereço IP, navegador, dispositivo, timestamp de acesso)</li>
        </ul>
      </section>

      <section id="dados-conta">
        <h2>3. Dados da Conta</h2>
        <p>
          Quando você cria uma conta no Aportei, coletamos seu nome e endereço de e-mail. Esses dados
          são necessários para criar sua conta, permitir login e comunicações importantes sobre sua
          conta.
        </p>
        <p>
          Você pode atualizar essas informações nas configurações de sua conta a qualquer momento.
        </p>
      </section>

      <section id="dados-investimentos-privacidade">
        <h2>4. Dados Cadastrados Sobre Investimentos</h2>
        <p>
          Dados sobre investimentos são informações que você insere manualmente na plataforma:
        </p>
        <ul>
          <li>Carteiras: identificação de seus portfólios de investimento</li>
          <li>
            Movimentações: registros de compras, vendas e outros movimentos que você insere
          </li>
          <li>Metas: seus objetivos de alocação por classe de ativos</li>
          <li>Planejamentos: simulações e planos de aportes que você cria</li>
        </ul>
        <p>
          O Aportei não coleta automaticamente dados de corretoras, Open Finance, ou sistemas
          externos. Todos os dados de investimento são inseridos e mantidos por você.
        </p>
      </section>

      <section id="dados-tecnicos">
        <h2>5. Dados Técnicos e Segurança</h2>
        <p>
          Coletamos automaticamente certos dados técnicos para segurança, funcionamento e melhoria do
          serviço:
        </p>
        <ul>
          <li>Endereço IP</li>
          <li>Tipo e versão de navegador</li>
          <li>Sistema operacional</li>
          <li>Data e hora de acesso</li>
          <li>Padrões de uso da plataforma</li>
        </ul>
        <p>
          Essas informações nos ajudam a detectar atividades fraudulentas, proteger sua conta e
          melhorar a experiência de uso.
        </p>
      </section>

      <section id="para-que-usamos">
        <h2>6. Para Que Usamos os Dados</h2>
        <p>Seus dados são utilizados para:</p>
        <ul>
          <li>Criar e manter sua conta</li>
          <li>Oferecer as funcionalidades do Aportei</li>
          <li>Processar e armazenar seus dados de investimento</li>
          <li>Enviar comunicações importantes sobre sua conta ou o serviço</li>
          <li>Garantir segurança e prevenir fraudes</li>
          <li>Analisar e melhorar a plataforma</li>
          <li>Conformidade com obrigações legais</li>
        </ul>
        <p>
          Não utilizamos seus dados para criar perfis de risco, realizar julgamentos automatizados
          que afetem significativamente você, ou para fins de marketing sem seu consentimento
          específico.
        </p>
      </section>

      <section id="bases-legais">
        <h2>7. Bases Legais</h2>
        <p>Processamos seus dados com base em:</p>
        <ul>
          <li>
            <strong>Execução de contrato:</strong> Para criar sua conta e oferecer os serviços
          </li>
          <li>
            <strong>Consentimento:</strong> Para marketing ou usos que requerem permissão específica
          </li>
          <li>
            <strong>Obrigações legais:</strong> Quando exigido por lei ou regulação
          </li>
          <li>
            <strong>Interesses legítimos:</strong> Para segurança, prevenção de fraudes e melhoria
            do serviço
          </li>
        </ul>
      </section>

      <section id="prestadores">
        <h2>8. Prestadores de Serviços e Compartilhamento</h2>
        <p>
          Seus dados podem ser compartilhados com prestadores de serviços que nos auxiliam na
          operação do Aportei:
        </p>
        <ul>
          <li>
            <strong>Infraestrutura:</strong> Provedores de hospedagem e banco de dados (incluindo
            Supabase para autenticação e armazenamento)
          </li>
          <li>
            <strong>Dados de Mercado:</strong> Provedores externos de cotações e dados fundamentalistas
          </li>
          <li>
            <strong>Segurança:</strong> Ferramentas de detecção de fraudes e segurança
          </li>
        </ul>
        <p>
          Esses prestadores são obrigados a manter sigilo sobre seus dados e utilizá-los apenas
          conforme necessário para prestar os serviços contratados.
        </p>
        <p>
          Seus dados não serão vendidos a terceiros, divulgados publicamente, ou compartilhados com
          finalidades de marketing sem seu consentimento.
        </p>
      </section>

      <section id="armazenamento">
        <h2>9. Armazenamento e Segurança</h2>
        <p>
          Implementamos medidas técnicas e organizacionais para proteger seus dados contra acesso não
          autorizado, alteração ou divulgação:
        </p>
        <ul>
          <li>Criptografia em trânsito (HTTPS/TLS)</li>
          <li>Autenticação segura baseada em Supabase</li>
          <li>Controles de acesso e permissões</li>
          <li>Monitoramento de segurança</li>
        </ul>
        <p>
          Embora implementemos proteções robustas, nenhum método de armazenamento é 100% seguro.
          Você é responsável por manter sua senha confidencial.
        </p>
      </section>

      <section id="retencao">
        <h2>10. Retenção</h2>
        <p>
          Seus dados de investimento são retidos enquanto sua conta estiver ativa. Dados técnicos e
          logs podem ser retidos por períodos limitados conforme necessário para segurança e
          conformidade legal.
        </p>
        <p>
          Se você solicitar a exclusão de sua conta, seus dados pessoais serão removidos conforme
          descrito na Seção 12, sujeito a obrigações legais de retenção.
        </p>
      </section>

      <section id="direitos">
        <h2>11. Direitos do Titular</h2>
        <p>
          Sob a legislação brasileira (Lei Geral de Proteção de Dados Pessoais - LGPD), você possui
          os seguintes direitos:
        </p>
        <ul>
          <li>
            <strong>Confirmação:</strong> Confirmar se realizamos tratamento de seus dados
          </li>
          <li>
            <strong>Acesso:</strong> Acessar seus dados pessoais e informações sobre como são
            utilizados
          </li>
          <li>
            <strong>Correção:</strong> Corrigir dados imprecisos ou incompletos
          </li>
          <li>
            <strong>Informações sobre compartilhamento:</strong> Conhecer com quem compartilhamos seus
            dados
          </li>
          <li>
            <strong>Portabilidade:</strong> Receber seus dados em formato estruturado e portável
          </li>
          <li>
            <strong>Eliminação:</strong> Solicitar exclusão de dados quando permitido por lei
          </li>
          <li>
            <strong>Revogação:</strong> Revogar consentimento para tratamento baseado em consentimento
          </li>
        </ul>
        <p>
          Para exercer esses direitos, entre em contato através do formulário de Contato do Aportei.
          Responderemos em até 30 dias, conforme a lei aplicável.
        </p>
      </section>

      <section id="exclusao">
        <h2>12. Exclusão da Conta e Dados</h2>
        <p>
          Você pode solicitar a exclusão de sua conta a qualquer momento através das configurações do
          Aportei ou por contato direto.
        </p>
        <p>
          Ao excluir sua conta:
        </p>
        <ul>
          <li>Seus dados pessoais (nome, e-mail) serão removidos</li>
          <li>Seus dados de investimento (carteiras, movimentações, metas) serão removidos</li>
          <li>Sua conta não poderá mais ser utilizada</li>
        </ul>
        <p>
          Dados técnicos e logs podem ser retidos por período limitado para fins de segurança,
          conformidade legal ou resolução de disputas.
        </p>
      </section>

      <section id="cookies">
        <h2>13. Cookies e Tecnologias Semelhantes</h2>
        <p>
          O Aportei utiliza cookies e tecnologias semelhantes para manter sua sessão autenticada,
          lembrar preferências e analisar o uso da plataforma.
        </p>
        <p>
          Cookies essenciais são necessários para o funcionamento do Aportei. Você pode desativar
          cookies no navegador, mas isso pode impedir o funcionamento correto da plataforma.
        </p>
      </section>

      <section id="alteracoes-privacidade">
        <h2>14. Alterações desta Política</h2>
        <p>
          Podemos atualizar esta Política de Privacidade de tempos em tempos. Alterações significativas
          serão notificadas por email ou aviso na plataforma. O uso continuado do Aportei após
          alterações constitui aceitação da política revisada.
        </p>
      </section>

      <section id="contato-privacidade">
        <h2>15. Contato Sobre Privacidade</h2>
        <p>
          Para dúvidas sobre esta Política de Privacidade, exercer seus direitos de titular de dados,
          ou reportar preocupações sobre privacidade, entre em contato conosco através do formulário
          de Contato do Aportei.
        </p>
        <p>
          Comprometemo-nos a resolver preocupações de privacidade de forma justa e rápida.
        </p>
      </section>
    </LegalPage>
  );
}
