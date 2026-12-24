import { Panel } from "@/components/common/ui";

const base = () => `${window.location.origin}/api/v1`;
const Code = ({ children }: { children: string }) => <pre className="scroll-thin overflow-x-auto rounded-lg bg-page p-3 font-mono text-xs text-[#D4D4D4]">{children}</pre>;

export function DocsTab() {
  const b = base();
  return (
    <div className="space-y-4" data-testid="api-docs">
      <Panel>
        <h2 className="font-heading font-semibold text-white">Autenticação</h2>
        <p className="my-2 text-sm text-dim">Envie a API Key no header <code>Authorization: Bearer xs_live_...</code>. Base URL: <code>{b}</code>. Limite: 120 requisições/minuto por chave, 50 destinatários por e-mail, 5.000 e-mails/dia por conta.</p>
      </Panel>
      <Panel>
        <h2 className="font-heading font-semibold text-white">POST /emails — enviar</h2>
        <Code>{`curl -X POST ${b}/emails \\
  -H "Authorization: Bearer xs_live_SUA_CHAVE" \\
  -H "Content-Type: application/json" \\
  -d '{"from":"Loja <oi@seudominio.com>","to":["cliente@email.com"],"subject":"Pedido confirmado","html":"<p>Obrigado!</p>"}'`}</Code>
        <p className="my-2 text-xs text-dim">Resposta 202:</p>
        <Code>{`{"id":"em_9f2c...","from":"Loja <oi@seudominio.com>","to":["cliente@email.com"],"subject":"Pedido confirmado","status":"queued","domain":"seudominio.com","created_at":"2026-12-24T12:00:00Z","error":null}`}</Code>
        <p className="mt-2 text-xs text-dim">Erros: 401 chave inválida · 403 domínio não verificado ou de outra conta · 402 fatura vencida · 422 dados inválidos · 429 limite excedido.</p>
      </Panel>
      <Panel>
        <h2 className="font-heading font-semibold text-white">GET /emails/{"{id}"} — status (chave de acesso total)</h2>
        <Code>{`curl ${b}/emails/em_9f2c... -H "Authorization: Bearer xs_live_SUA_CHAVE"`}</Code>
        <Code>{`{"id":"em_9f2c...","status":"delivered","opened":true,"clicked":false,"events":[{"type":"queued","at":"..."},{"type":"sent","at":"..."},{"type":"delivered","at":"..."}], ...}`}</Code>
      </Panel>
      <Panel>
        <h2 className="font-heading font-semibold text-white">POST /events — disparar automações</h2>
        <Code>{`curl -X POST ${b}/events -H "Authorization: Bearer xs_live_SUA_CHAVE" -H "Content-Type: application/json" \\
  -d '{"event":"user.signup","email":"ana@email.com","data":{"name":"Ana"}}'`}</Code>
        <Code>{`{"event":"user.signup","runs_started":1,"run_ids":["run_..."]}`}</Code>
      </Panel>
      <Panel>
        <h2 className="font-heading font-semibold text-white">Webhooks</h2>
        <p className="my-2 text-sm text-dim">Eventos: email.queued, email.sent, email.delivered, email.delivery_delayed, email.bounced, email.complained, email.failed, email.opened, email.clicked. Validação em Node.js:</p>
        <Code>{`const [t, v1] = req.headers["x-xesma-signature"].split(",").map(p => p.split("=")[1]);
const expected = crypto.createHmac("sha256", WEBHOOK_SECRET).update(t + "." + rawBody).digest("hex");
const ok = crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(v1)) && Date.now()/1000 - Number(t) < 300;`}</Code>
      </Panel>
    </div>
  );
}
