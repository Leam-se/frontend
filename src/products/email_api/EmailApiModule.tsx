import { PageHeader } from "@/components/common/ui";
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

const TABS: Record<string, { title: string; subtitle: string; C: () => React.ReactNode }> = {
  email: { title: "Email", subtitle: "Envie e-mails individuais ou em lote pelos seus domínios verificados.", C: SendTab },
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
