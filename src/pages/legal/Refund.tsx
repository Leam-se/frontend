import { COMPANY } from "@/constants/company";
import { LegalLayout } from "./LegalLayout";

export default function Refund() {
  return (
    <LegalLayout title="Política de Reembolso">
      <h2>Direito de arrependimento — 7 dias</h2>
      <p>Conforme o art. 49 do Código de Defesa do Consumidor, você pode desistir de qualquer plano pago em até 7 (sete) dias corridos após a compra e receber o valor integral de volta.</p>
      <h2>Como solicitar</h2>
      <ul>
        <li>Cancele a assinatura na aba "Assinatura" do produto.</li>
        <li>Envie o pedido de reembolso para {COMPANY.contactEmail} informando o e-mail da conta e a data da compra.</li>
        <li>O estorno é feito no mesmo meio de pagamento, via Stripe, e pode levar de 5 a 10 dias úteis para aparecer na fatura.</li>
      </ul>
      <h2>Após 7 dias</h2>
      <p>Depois desse prazo, o cancelamento interrompe as próximas cobranças e o acesso continua até o fim do período já pago, sem reembolso proporcional.</p>
      <h2>Modo teste</h2>
      <p>Ativações em "modo teste" não geram cobrança e, portanto, não geram reembolso.</p>
    </LegalLayout>
  );
}
