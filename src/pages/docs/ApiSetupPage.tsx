import { CodeBlock } from "./CodeBlock";
import { DocsLayout } from "./DocsLayout";

export default function ApiSetupPage() {
  return (
    <DocsLayout title="Email API por REST" description="Integre a Email API diretamente por HTTPS e JSON, sem dependências adicionais.">
      <section className="space-y-3">
        <h2 className="text-xl font-medium">1. Prepare sua conta</h2>
        <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[#A7B2B8]">
          <li>Entre no painel Xesma e abra <strong className="text-white">Email API → Domínios</strong>.</li>
          <li>Adicione seu domínio de envio e publique os registros DNS exibidos pela plataforma. Aguarde a verificação.</li>
          <li>Abra <strong className="text-white">Email API → API Keys</strong> e crie uma chave. Escolha “Somente envio” se não precisar consultar mensagens.</li>
          <li>Guarde a chave em um gerenciador de segredos ou variável de ambiente do seu servidor.</li>
        </ol>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-medium">2. Configure a URL</h2>
        <p className="text-sm leading-relaxed text-[#A7B2B8]">
          A base da Email API é <code className="rounded bg-white/10 px-1.5 py-0.5 text-[#D4E2E8]">https://api.xesma.com/api/v1</code>. Não envie a chave em código de navegador, aplicativo público ou repositório.
        </p>
        <CodeBlock title="Variável de ambiente">{`XESMA_API_BASE=https://api.xesma.com/api/v1
XESMA_EMAIL_API_KEY=xs_live_SUA_CHAVE`}</CodeBlock>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-medium">3. Faça a primeira chamada</h2>
        <p className="text-sm text-[#A7B2B8]">O endereço do remetente deve pertencer a um domínio verificado na conta.</p>
        <CodeBlock title="cURL">{`curl -X POST "$XESMA_API_BASE/emails" \\
  -H "Authorization: Bearer $XESMA_EMAIL_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "from": "Loja <oi@seu-dominio.com>",
    "to": "cliente@exemplo.com",
    "subject": "Pedido confirmado",
    "text": "Seu pedido foi confirmado."
  }'`}</CodeBlock>
        <p className="text-sm leading-relaxed text-[#A7B2B8]">Uma resposta HTTP <code className="text-white">202</code> indica que a mensagem foi aceita para processamento; consulte o guia Email API para ver status e limites.</p>
      </section>
      <aside className="rounded-xl border border-[#22D3EE]/20 bg-[#22D3EE]/[0.05] p-4 text-sm leading-relaxed text-[#A7B2B8]">
        Prefere um cliente Node.js? Veja <a href="/documentos/sdk" className="text-[#67D9E8] underline underline-offset-2">instalação do SDK Xesma</a>.
      </aside>
    </DocsLayout>
  );
}
