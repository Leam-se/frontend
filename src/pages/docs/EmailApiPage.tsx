import { CodeBlock } from "./CodeBlock";
import { DocsLayout } from "./DocsLayout";

export default function EmailApiPage() {
  return (
    <DocsLayout title="Email API" description="Envie e-mails transacionais, dispare automações e consulte mensagens usando uma API key.">
      <section className="space-y-3">
        <h2 className="text-xl font-medium">Autenticação e base URL</h2>
        <p className="text-sm leading-relaxed text-[#A7B2B8]">
          Use uma chave criada em <strong className="text-white">Email API → API Keys</strong>. Envie-a no cabeçalho Bearer. A base é <code className="text-[#D4E2E8]">https://api.xesma.com/api/v1</code>.
        </p>
        <CodeBlock>{`Authorization: Bearer xs_live_SUA_CHAVE`}</CodeBlock>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-medium">Enviar e-mail</h2>
        <p className="text-sm text-[#A7B2B8]"><code className="text-white">POST /emails</code> aceita um destinatário ou uma lista. Informe ao menos um dos campos <code className="text-white">html</code> e <code className="text-white">text</code>.</p>
        <CodeBlock title="JSON">{`{
  "from": "Equipe <oi@seu-dominio.com>",
  "to": ["pessoa@exemplo.com"],
  "subject": "Bem-vindo",
  "html": "<h1>Olá!</h1>",
  "text": "Olá!",
  "reply_to": "suporte@seu-dominio.com",
  "tags": { "origem": "cadastro" }
}`}</CodeBlock>
        <CodeBlock title="cURL">{`curl -X POST "https://api.xesma.com/api/v1/emails" \\
  -H "Authorization: Bearer xs_live_SUA_CHAVE" \\
  -H "Content-Type: application/json" \\
  -d '{"from":"Equipe <oi@seu-dominio.com>","to":"pessoa@exemplo.com","subject":"Bem-vindo","text":"Olá!"}'`}</CodeBlock>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-medium">Rotas disponíveis</h2>
        <ul className="space-y-2 text-sm text-[#A7B2B8]">
          <li><code className="text-white">POST /emails</code> — enfileira um e-mail; retorna HTTP 202.</li>
          <li><code className="text-white">GET /emails/{"{id}"}</code> — consulta status e eventos; requer chave com acesso total.</li>
          <li><code className="text-white">POST /events</code> — dispara automações do tipo evento.</li>
          <li><code className="text-white">GET /domains</code> — lista domínios e estados de verificação.</li>
        </ul>
        <p className="text-sm leading-relaxed text-[#A7B2B8]">A implementação limita cada chave a 120 requisições por minuto. Há também limites por conta e até 50 destinatários por mensagem; veja o consumo no painel.</p>
      </section>
    </DocsLayout>
  );
}
