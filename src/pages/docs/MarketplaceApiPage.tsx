import { CodeBlock } from "./CodeBlock";
import { DocsLayout } from "./DocsLayout";

export default function MarketplaceApiPage() {
  return (
    <DocsLayout title="API do marketplace" description="Referência das rotas de lojistas, produtos, pedidos e consumo do módulo Marketplace.">
      <aside className="rounded-xl border border-amber-300/20 bg-amber-300/[0.05] p-4 text-sm leading-relaxed text-[#C8B98F]">
        <strong className="text-amber-200">Autenticação:</strong> crie uma chave no módulo Marketplace → Chaves API e envie-a como <code>Authorization: Bearer mkt_live_...</code>. Mantenha a chave somente no servidor e revogue-a no painel se for exposta.
      </aside>
      <section className="space-y-3">
        <h2 className="text-xl font-medium">Rotas disponíveis</h2>
        <CodeBlock>{`GET    /api/mkt/usage
POST   /api/mkt/sellers
GET    /api/mkt/sellers
PATCH  /api/mkt/sellers/{id}/approve
POST   /api/mkt/products
GET    /api/mkt/products
POST   /api/mkt/orders
GET    /api/mkt/orders?page=1&page_size=25`}</CodeBlock>
        <p className="text-sm leading-relaxed text-[#A7B2B8]">Crie, liste ou revogue chaves no painel em Marketplace → Chaves API; o gerenciamento de chaves requer a sessão do painel.</p>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-medium">Fluxo pelo painel</h2>
        <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[#A7B2B8]">
          <li>Cadastre um lojista; ele começa com status pendente.</li>
          <li>Aprove o lojista antes de cadastrar produtos para ele.</li>
          <li>Cadastre produtos com preço e estoque disponível.</li>
          <li>Crie pedidos para produtos existentes; o pedido registra comissão e repasse.</li>
        </ol>
      </section>
      <CodeBlock title="Exemplo de cadastro de produto">{`POST /api/mkt/products
Authorization: Bearer mkt_live_SUA_CHAVE
Content-Type: application/json

{
  "seller_id": "seller_ID_DO_LOJISTA",
  "name": "Produto exemplo",
  "price": 49.90,
  "stock": 20
}`}</CodeBlock>
      <p className="text-sm leading-relaxed text-[#A7B2B8]">As chamadas autenticadas por API key estão limitadas a 120 requisições por minuto por chave. O SDK Node.js inclui métodos para essas operações.</p>
    </DocsLayout>
  );
}
