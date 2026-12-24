import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Panel, StatCard, fieldCls } from "@/components/common/ui";
import { apiGet } from "@/lib/api";
import { brl, type EmailDomain, type Metrics } from "./types";

export function MetricsTab() {
  const [days, setDays] = useState(30);
  const [domain, setDomain] = useState("");
  const domains = useQuery({ queryKey: ["email-domains"], queryFn: () => apiGet<EmailDomain[]>("/email/domains") });
  const m = useQuery({ queryKey: ["email-metrics", days, domain], queryFn: () => apiGet<Metrics>(`/email/metrics?days=${days}&domain=${encodeURIComponent(domain)}`) }).data;
  const max = Math.max(1, ...(m?.series ?? []).map((s) => s.total));
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <select className={`${fieldCls} w-44`} value={days} onChange={(e) => setDays(Number(e.target.value))} data-testid="metrics-period">
          {[7, 30, 90, 365].map((d) => <option key={d} value={d}>Últimos {d} dias</option>)}
        </select>
        <select className={`${fieldCls} w-52`} value={domain} onChange={(e) => setDomain(e.target.value)} data-testid="metrics-domain">
          <option value="">Todos os domínios</option>{domains.data?.map((d) => <option key={d.id}>{d.name}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Enviados" value={m?.total ?? 0} testId="metric-total" />
        <StatCard label="Entregues" value={m?.delivered ?? 0} color="#10B981" testId="metric-delivered" />
        <StatCard label="Rejeitados" value={m?.rejected ?? 0} color="#F59E0B" testId="metric-rejected" />
        <StatCard label="Bounces" value={m?.bounced ?? 0} color="#F87171" testId="metric-bounced" />
        <StatCard label="Taxa de entrega" value={`${m?.delivery_rate ?? 0}%`} color="#10B981" testId="metric-delivery-rate" />
        <StatCard label="Taxa de abertura" value={`${m?.open_rate ?? 0}%`} color="#38BDF8" testId="metric-open-rate" />
        <StatCard label="Taxa de cliques" value={`${m?.click_rate ?? 0}%`} color="#818CF8" testId="metric-click-rate" />
        <StatCard label="Reclamações" value={m?.complained ?? 0} color="#F87171" />
      </div>
      <p className="text-xs text-dim">Aberturas e cliques só são medidos nos domínios com rastreamento ativado em Domains.</p>
      <Panel>
        <h2 className="mb-3 font-heading font-semibold text-white">Envios por dia</h2>
        <div className="flex h-44 items-end gap-1" data-testid="metrics-chart">
          {(m?.series ?? []).map((s) => (
            <div key={s.day} className="group relative flex flex-1 flex-col justify-end" title={`${s.day}: ${s.total} enviados, ${s.delivered} entregues, ${s.bounced} bounces`}>
              <div className="rounded-t bg-emerald/80" style={{ height: `${(s.delivered / max) * 160}px` }} />
              <div className="bg-sky-500/60" style={{ height: `${((s.total - s.delivered - s.bounced) / max) * 160}px` }} />
              <div className="bg-red-400/80" style={{ height: `${(s.bounced / max) * 160}px` }} />
            </div>
          ))}
          {!m?.series.length && <p className="m-auto text-sm text-dim">Sem envios no período</p>}
        </div>
      </Panel>
      <Panel>
        <h2 className="mb-3 font-heading font-semibold text-white">Consumo por domínio</h2>
        <table className="w-full text-sm" data-testid="metrics-usage">
          <thead className="text-left text-xs uppercase text-dim"><tr><th className="py-1">Mês</th><th>Domínio</th><th>E-mails</th><th>Cobrados</th><th>Valor</th></tr></thead>
          <tbody className="divide-y divide-line">
            {m?.usage.map((u) => <tr key={`${u.month}-${u.domain_id}`}><td className="py-1.5 text-dim">{u.month}</td><td className="text-white">{u.domain}</td><td>{u.emails}</td><td>{u.billable}</td><td>{brl(u.cost_brl_cents)}</td></tr>)}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
