import { CodeBlock } from "./CodeBlock";
import { DocsLayout } from "./DocsLayout";

export default function PaymentsApiPage() {
  return (
    <DocsLayout title="API de pagamentos" description="Referência das operações disponíveis no módulo Xesma Pagamento e seus requisitos atuais de autenticação.">
      <aside className="rounded-xl border border-amber-300/20 bg-amber-300/[0.05] p-4 text-sm leading-relaxed text-[#C8B98F]">
        <strong className="text-amber-200">Importante:</strong> chamadas de servidor para servidor usam uma chave <code>xsm_sec_...</code> no cabeçalho Bearer. O ambiente de teste é simulado. Produção usa Stripe Checkout e Connect, exige uma conta Stripe verificada e aceita somente empresas cadastradas no Brasil; Angola permanece bloqueada.
      </aside>
      <section className="space-y-3">
        <h2 className="text-xl font-medium">Rotas disponíveis</h2>
        <CodeBlock>{`GET    /api/xsm/usage?environment=test
GET    /api/xsm/connect/account
POST   /api/xsm/connect/onboarding-link
POST   /api/xsm/payments
GET    /api/xsm/payments?environment=test
POST   /api/xsm/payments/{id}/refund
GET    /api/xsm/ledger?environment=test
GET    /api/xsm/webhooks?environment=test
POST   /api/xsm/webhooks
POST   /api/stripe/webhook`}</CodeBlock>
        <p className="text-sm leading-relaxed text-[#A7B2B8]">Crie, liste ou revogue chaves pelo painel em Xesma Pagamento → Chaves API. O endpoint de gerenciamento de chaves não aceita API key.</p>
        <p className="text-sm leading-relaxed text-[#A7B2B8]">A conexão Stripe é feita pelo painel em Xesma Pagamento → Repasses. O webhook Stripe deve enviar <code>checkout.session.completed</code>, <code>checkout.session.async_payment_succeeded</code>, <code>checkout.session.async_payment_failed</code>, <code>checkout.session.expired</code> e <code>charge.refunded</code> para <code>/api/stripe/webhook</code>.</p>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-medium">Criar pagamento</h2>
        <p className="text-sm leading-relaxed text-[#A7B2B8]">Use a chave secreta no header <code className="text-white">Authorization: Bearer xsm_sec_...</code>. Em produção, informe uma chave de idempotência e URLs HTTPS para retorno do comprador; a resposta traz <code>checkout_url</code>. O pagamento só é confirmado pelo webhook do Stripe. As taxas Stripe e Xesma são descontadas do repasse à empresa.</p>
        <CodeBlock title="POST /api/xsm/payments · Sandbox">{`{
  "environment": "test",
  "method": "pix",
  "amount": 99.90,
  "currency": "BRL"
}`}</CodeBlock>
        <CodeBlock title="POST /api/xsm/payments · Produção · Authorization: Bearer xsm_sec_live_...">{`Idempotency-Key: pedido-12345

{
  "environment": "live",
  "method": "pix",
  "amount": 99.90,
  "currency": "BRL",
  "success_url": "https://loja.example/pagamento/concluido",
  "cancel_url": "https://loja.example/carrinho"
}`}</CodeBlock>
        <p className="text-sm leading-relaxed text-[#A7B2B8]">Para reduzir erros de integração, use o SDK Node.js em <code className="text-white">/documentos/sdk</code>.</p>
      </section>
    </DocsLayout>
  );
}
