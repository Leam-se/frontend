import { PageHeader, Panel, StatCard, fieldCls } from "@/components/common/ui";
import { SendTab } from "./SendTab";
import { MetricsTab } from "./MetricsTab";
import { InboxesTab } from "./InboxesTab";
import { AutomationsTab } from "./AutomationsTab";
import { DomainsTab } from "./DomainsTab";
import { LogsTab } from "./LogsTab";
import { KeysTab } from "./KeysTab";
import { WebhooksTab } from "./WebhooksTab";
import { BillingTab } from "./BillingTab";
import { DocsTab } from "./DocsTab";
import { ProviderBanner } from "./ProviderBanner";
import { SmtpTab } from "./SmtpTab";

const TABS: Record<string, { title: string; subtitle: string; C: () => React.ReactNode }> = {
  email: { title: "Email", subtitle: "Envie e-mails individuais ou em lote pelos seus domínios verificados.", C: SendTab },
  smtp: { title: "SMTP Próprio", subtitle: "Teste uma conexão SMTP da conta. Os envios do Email API usam o servidor Postal da Xesma.", C: SmtpTab },
  warming: { title: "Aquecimento de IP", subtitle: "Limites diários, horários e incremento gradual da fila.", C: WarmingTab },
  metricas: { title: "Métricas", subtitle: "Entregas, bounces, aberturas, cliques e consumo por domínio.", C: MetricsTab },
  inboxes: { title: "Inboxes", subtitle: "Endereços de caixa de entrada por domínio.", C: InboxesTab },
  automations: { title: "Automations", subtitle: "Sequências automáticas disparadas por evento, agenda ou manualmente.", C: AutomationsTab },
  domains: { title: "Domains", subtitle: "Adicione e autentique domínios (SPF, DKIM e DMARC). 1º domínio grátis.", C: DomainsTab },
  logs: { title: "Logs", subtitle: "Histórico detalhado de cada envio.", C: LogsTab },
  "api-keys": { title: "API Keys", subtitle: "Chaves para a API de envio. A chave completa aparece só uma vez.", C: KeysTab },
  webhooks: { title: "Webhooks", subtitle: "Receba eventos de entrega no seu sistema, com assinatura HMAC.", C: WebhooksTab },
  faturamento: { title: "Consumo e fatura", subtitle: "Sem mensalidade: 1º domínio grátis e os demais pagos pelo uso, faturados no fim do mês.", C: BillingTab },
  docs: { title: "Documentação da API", subtitle: "Exemplos de requisições e respostas.", C: DocsTab },
};

function WarmingTab() {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Limite inicial diário" value="50" hint="e-mails/dia" />
        <StatCard label="Incremento" value="+25%" hint="por dia até o teto" />
        <StatCard label="Status da fila" value="Ativa" hint="pausa ao atingir o limite" />
      </div>
      <Panel>
        <div className="grid gap-3 sm:grid-cols-3">
          <input className={fieldCls} type="number" defaultValue={50} aria-label="Limite diário" />
          <input className={fieldCls} type="number" defaultValue={25} aria-label="Incremento percentual" />
          <input className={fieldCls} type="number" defaultValue={1000} aria-label="Teto máximo" />
        </div>
      </Panel>
    </div>
  );
}

export default function EmailApiModule({ tab }: { tab: string }) {
  const t = TABS[tab] ?? TABS.email;
  return (
    <>
      <PageHeader title={t.title} subtitle={t.subtitle} />
      {tab !== "docs" && <ProviderBanner />}
      <t.C />
    </>
  );
}
