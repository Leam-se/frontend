import { CodeBlock } from "./CodeBlock";
import { DocsLayout } from "./DocsLayout";

export default function WebhooksPage() {
  return (
    <DocsLayout title="Webhooks de e-mail" description="Receba eventos de entrega no seu sistema e valide a assinatura antes de processar cada chamada.">
      <section className="space-y-3">
        <h2 className="text-xl font-medium">Configurar um endpoint</h2>
        <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[#A7B2B8]">
          <li>Crie um endpoint HTTPS público no seu servidor para receber requisições POST.</li>
          <li>No painel, abra Email API → Webhooks e cadastre a URL e os eventos desejados.</li>
          <li>Copie e guarde o segredo de assinatura exibido ao criar o webhook.</li>
          <li>Valide a assinatura sobre o corpo bruto antes de interpretar o JSON.</li>
        </ol>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-medium">Assinatura da requisição</h2>
        <p className="text-sm leading-relaxed text-[#A7B2B8]">O cabeçalho <code className="text-white">X-Xesma-Signature</code> contém <code className="text-white">t=TIMESTAMP,v1=HEX</code>. O cálculo é HMAC-SHA256 do texto <code className="text-white">TIMESTAMP.corpo_bruto</code>, usando o segredo do webhook. Rejeite chamadas com diferença de horário superior a cinco minutos.</p>
        <CodeBlock title="Node.js">{`import { createHmac, timingSafeEqual } from "node:crypto";

function verifyXesmaWebhook(rawBody, header, secret) {
  const values = Object.fromEntries(
    header.split(",").map((part) => part.split("="))
  );
  const timestamp = values.t;
  const received = values.v1;
  if (!timestamp || !received) return false;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;

  const expected = createHmac("sha256", secret)
    .update(timestamp + "." + rawBody)
    .digest();
  const actual = Buffer.from(received, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}`}</CodeBlock>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-medium">Eventos de e-mail</h2>
        <p className="text-sm leading-relaxed text-[#A7B2B8]">Entre os eventos emitidos estão <code className="text-white">email.queued</code>, <code className="text-white">email.sent</code>, <code className="text-white">email.delivered</code>, <code className="text-white">email.bounced</code>, <code className="text-white">email.complained</code>, <code className="text-white">email.failed</code>, <code className="text-white">email.opened</code> e <code className="text-white">email.clicked</code>.</p>
      </section>
    </DocsLayout>
  );
}
