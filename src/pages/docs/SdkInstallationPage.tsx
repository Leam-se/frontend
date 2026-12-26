import { CodeBlock } from "./CodeBlock";
import { DocsLayout } from "./DocsLayout";

export default function SdkInstallationPage() {
  return (
    <DocsLayout title="SDK Node.js" description="Cliente JavaScript/TypeScript para usar Email API, Xesma Pagamento e Marketplace no backend do seu sistema.">
      <aside className="rounded-xl border border-amber-300/20 bg-amber-300/[0.05] p-4 text-sm leading-relaxed text-[#C8B98F]">
        O nome do pacote é <code>@xesma/sdk</code>. Ele está incluído no repositório Xesma, mas ainda não foi publicado no npm; por isso, clientes externos ainda não conseguem instalá-lo pelo registro público.
      </aside>
      <section className="space-y-3">
        <h2 className="text-xl font-medium">1. Instalar para clientes (após publicação)</h2>
        <p className="text-sm leading-relaxed text-[#A7B2B8]">Quando a Xesma publicar o pacote no npm, qualquer projeto Node.js poderá instalar pelo nome:</p>
        <CodeBlock title="Terminal">{`npm install @xesma/sdk`}</CodeBlock>
        <p className="text-sm leading-relaxed text-[#A7B2B8]">Esse comando ainda não funcionará até a publicação do pacote pela Xesma.</p>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-medium">Instalação local durante o desenvolvimento</h2>
        <p className="text-sm leading-relaxed text-[#A7B2B8]">Enquanto o SDK não estiver publicado, instale apontando para a pasta <code>sdk</code> dentro do repositório Xesma. O caminho varia conforme onde o repositório está salvo:</p>
        <CodeBlock title="Exemplo para esta máquina">{`npm install /app/sdk`}</CodeBlock>
        <p className="text-sm text-[#A7B2B8]"><code>/app/sdk</code> é só o caminho local neste ambiente. O nome do pacote continua sendo <code>@xesma/sdk</code>.</p>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-medium">2. Requisitos</h2>
        <p className="text-sm text-[#A7B2B8]">O servidor precisa usar Node.js 18 ou superior. O SDK não precisa de dependências externas.</p>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-medium">3. Criar e guardar as chaves</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#A7B2B8]">
          <li>Email API: crie uma chave em <strong className="text-white">Email API → API Keys</strong>.</li>
          <li>Pagamentos: crie uma chave <code className="text-white">secret</code> em <strong className="text-white">Xesma Pagamento → Chaves API</strong>; a chave <code className="text-white">public</code> não serve para chamadas do SDK.</li>
          <li>Marketplace: crie uma chave em <strong className="text-white">Marketplace → Chaves API</strong>.</li>
          <li>Guarde cada segredo nas variáveis de ambiente do backend. Nunca envie essas chaves para o frontend/browser ou para o Git.</li>
        </ul>
        <CodeBlock title=".env do servidor">{`XESMA_API_BASE=https://api.xesma.com/api
XESMA_EMAIL_API_KEY=xs_live_SUA_CHAVE
XESMA_PAYMENTS_API_KEY=xsm_sec_test_SUA_CHAVE
XESMA_MARKETPLACE_API_KEY=mkt_live_SUA_CHAVE`}</CodeBlock>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-medium">4. Usar no backend</h2>
        <CodeBlock title="JavaScript / TypeScript">{`import { XesmaClient } from "@xesma/sdk";

const xesma = new XesmaClient({
  baseUrl: process.env.XESMA_API_BASE,
  emailApiKey: process.env.XESMA_EMAIL_API_KEY,
  paymentsApiKey: process.env.XESMA_PAYMENTS_API_KEY,
  marketplaceApiKey: process.env.XESMA_MARKETPLACE_API_KEY,
});

const email = await xesma.email.send({
  from: "Loja <oi@seu-dominio-verificado.com>",
  to: "cliente@exemplo.com",
  subject: "Pedido confirmado",
  text: "Obrigado pelo pedido.",
});

const usage = await xesma.payments.getUsage("test");
const sellers = await xesma.marketplace.listSellers();`}</CodeBlock>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-medium">O que está incluído</h2>
        <p className="text-sm leading-relaxed text-[#A7B2B8]">O cliente traz métodos para enviar/consultar e-mails e disparar eventos; criar, consultar e reembolsar pagamentos; e gerenciar lojistas, produtos e pedidos. Erros HTTP são lançados como <code className="text-white">XesmaError</code>, com status e corpo da resposta.</p>
        <p className="text-sm leading-relaxed text-[#A7B2B8]">Pagamentos continuam simulados neste sistema. O SDK não processa cobranças reais até que um provedor de pagamentos seja integrado.</p>
      </section>
    </DocsLayout>
  );
}
