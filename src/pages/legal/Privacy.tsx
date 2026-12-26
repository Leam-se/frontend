import { COMPANY } from "@/constants/company";
import { LegalLayout } from "./LegalLayout";

export default function Privacy() {
  return (
    <LegalLayout title="Política de Privacidade">
      <p>Esta política explica como {COMPANY.legalName} ("{COMPANY.brand}"), inscrita sob {COMPANY.taxId}, trata dados pessoais conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018 – LGPD) e, quando aplicável, o RGPD europeu.</p>
      <h2>1. Dados que coletamos</h2>
      <ul>
        <li>Cadastro: nome, e-mail, empresa/marca, segmento e país.</li>
        <li>Documento de identificação (CPF, CNPJ, BI, NIF, Cartão de Cidadão, SSN, EIN ou passaporte): guardamos apenas um resumo criptográfico (hash) e uma versão mascarada, para impedir contas duplicadas.</li>
        <li>Assinaturas e pagamentos: plano contratado e histórico. Os dados de cartão são tratados exclusivamente pelo Stripe; não os armazenamos.</li>
        <li>Conteúdo dos produtos (páginas, leads, posts, documentos e currículos): salvo no armazenamento local do seu navegador.</li>
      </ul>
      <h2>2. Finalidades e bases legais</h2>
      <ul>
        <li>Execução de contrato: criar a conta e prestar os serviços contratados.</li>
        <li>Prevenção a fraudes (legítimo interesse): evitar múltiplas contas com o mesmo documento.</li>
        <li>Obrigação legal: registros fiscais de pagamentos.</li>
      </ul>
      <h2>3. Compartilhamento</h2>
      <p>Compartilhamos dados apenas com operadores necessários ao serviço: login com Google (somente se você escolher essa opção), envio de e-mails transacionais, processadores de pagamento e infraestrutura de hospedagem. Não vendemos dados pessoais.</p>
      <h2>4. Retenção</h2>
      <p>Mantemos os dados enquanto a conta estiver ativa e pelo prazo exigido por lei após o encerramento.</p>
      <h2>5. Seus direitos</h2>
      <p>Você pode solicitar confirmação, acesso, correção, portabilidade, anonimização ou eliminação dos seus dados e revogar consentimentos pelo e-mail {COMPANY.privacyEmail}. Encarregado de dados (DPO): {COMPANY.dpo}.</p>
      <h2>6. Segurança</h2>
      <p>Usamos conexão HTTPS, autenticação no servidor, senhas protegidas por hash pelo provedor de login, limitação de tentativas e cabeçalhos de segurança.</p>
      <h2>7. Contato</h2>
      <p>{COMPANY.legalName} · {COMPANY.address} · {COMPANY.contactEmail}</p>
    </LegalLayout>
  );
}
