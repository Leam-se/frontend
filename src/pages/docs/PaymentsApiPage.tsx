import { CodeBlock } from "./CodeBlock";
import { DocsLayout } from "./DocsLayout";

export default function PaymentsApiPage() {
  return (
    <DocsLayout title="API de pagamentos" description="Referência das operações disponíveis no módulo Xesma Pagamento e seus requisitos atuais de autenticação.">
      <aside className="rounded-xl border border-amber-300/20 bg-amber-300/[0.05] p-4 text-sm leading-relaxed text-[#C8B98F]">
        <strong className="text-amber-200">Importante:</strong> autentique chamadas de servidor para servidor com uma chave <code>xsm_sec_...</code> no cabeçalho Bearer. As transações deste módulo são simuladas; nenhum provedor de pagamento real está conectado, portanto o ambiente live não coleta fundos.
      </aside>
      <section className="space-y-3">
        <h2 className="text-xl font-medium">Rotas disponíveis</h2>
        <CodeBlock>{`GET    /api/xsm/usage?environment=test
POST   /api/xsm/payments
GET    /api/xsm/payments?environment=test
POST   /api/xsm/payments/{id}/refund
GET    /api/xsm/ledger?environment=test
GET    /api/xsm/webhooks?environment=test
POST   /api/xsm/webhooks`}</CodeBlock>
        <p className="text-sm leading-relaxed text-[#A7B2B8]">Crie, liste ou revogue chaves pelo painel em Xesma Pagamento → Chaves API. O endpoint de gerenciamento de chaves não aceita API key.</p>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-medium">Criar pagamento</h2>
        <p className="text-sm leading-relaxed text-[#A7B2B8]">Crie uma chave secreta em Xesma Pagamento → Chaves API e use-a no header <code className="text-white">Authorization: Bearer xsm_sec_...</code>. Escolha o ambiente correspondente à chave.</p>
        <CodeBlock title="POST /api/xsm/payments · Authorization: Bearer xsm_sec_test_...">{`{
  "environment": "test",
  "method": "pix",
  "amount": 99.90,
  "currency": "BRL"
}`}</CodeBlock>
        <p className="text-sm leading-relaxed text-[#A7B2B8]">Para reduzir erros de integração, use o SDK Node.js em <code className="text-white">/documentos/sdk</code>.</p>
      </section>
    </DocsLayout>
  );
}
