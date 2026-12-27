import { COMPANY } from "@/constants/company";
import { LegalLayout } from "./LegalLayout";

export default function Terms() {
  return (
    <LegalLayout title="Termos de Serviço">
      <p>Ao criar uma conta na {COMPANY.brand} você concorda com estes termos, oferecidos por {COMPANY.legalName} ({COMPANY.taxId}).</p>
      <h2>1. Conta</h2>
      <p>Cada pessoa ou empresa pode manter uma única conta, vinculada a um documento válido do seu país. Você é responsável pela veracidade dos dados e pela guarda do seu acesso.</p>
      <h2>2. Produtos e planos</h2>
      <p>Cada produto possui planos próprios, com preços exibidos na moeda do país informado no cadastro. O Link na Bio tem plano gratuito. Os planos pagos renovam automaticamente até o cancelamento.</p>
      <h2>3. Uso aceitável</h2>
      <ul>
        <li>É proibido usar a plataforma para spam, fraude, conteúdo ilegal ou que viole direitos de terceiros.</li>
        <li>Você deve ter autorização para tratar os dados de leads, clientes e signatários que inserir.</li>
      </ul>
      <h2>4. Assinatura eletrônica</h2>
      <p>Os documentos assinados recebem protocolo e resumo criptográfico (SHA-256). A assinatura eletrônica simples não equivale a certificado digital ICP-Brasil; avalie se o seu caso exige assinatura qualificada.</p>
      <h2>5. Recursos em desenvolvimento</h2>
      <p>Módulos marcados como "Em breve" ou com cadeato cinza, ainda não estão disponíveis. Conexões com WhatsApp e redes sociais estão em fase de demonstração e não publicam conteúdo de forma automática.</p>
      <h2>6. Cancelamento e reembolso</h2>
      <p>Você pode cancelar a qualquer momento na aba Assinatura do produto. Reembolsos seguem a Política de Reembolso.</p>
      <h2>7. Responsabilidade</h2>
      <p>O serviço é prestado com esforços razoáveis de disponibilidade. Não nos responsabilizamos por perdas decorrentes de uso indevido ou de dados apagados do seu navegador.</p>
      <h2>8. Foro</h2>
      <p>Aplica-se a legislação brasileira, respeitados os direitos do consumidor do país de residência. Contato: {COMPANY.contactEmail}.</p>
    </LegalLayout>
  );
}
