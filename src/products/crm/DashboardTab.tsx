import { useQuery } from "@tanstack/react-query";
import { Panel, StatCard } from "@/components/common/ui";
import { apiGet } from "@/lib/api";
import { useMoney, usePipelines } from "./api";
import type { Dashboard } from "./types";

/** Live sales metrics for the main pipeline (refreshes every 30 s and after any change). */
export function DashboardTab() {
  const { fmt } = useMoney();
  const pipeline = usePipelines().data?.[0];
  const q = useQuery({
    queryKey: ["crm", "dashboard", pipeline?.id],
    queryFn: () => apiGet<Dashboard>(`/crm/dashboard?pipeline_id=${pipeline!.id}`),
    enabled: !!pipeline, refetchInterval: 30_000,
  });
  const d = q.data;
  if (!d) return <div className="h-64 animate-pulse rounded-xl bg-panel" />;
  const maxStage = Math.max(1, ...d.by_stage.map((s) => s.value_cents));
  return (
    <div className="space-y-4" data-testid="crm-dashboard">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Receita prevista" value={fmt(d.forecast_cents)} hint={`em aberto: ${fmt(d.pipeline_value_cents)}`} color="#22D3EE" testId="crm-kpi-forecast" />
        <StatCard label="Ticket médio" value={fmt(d.avg_ticket_cents)} hint={`ganho: ${fmt(d.won_value_cents)}`} color="#10B981" testId="crm-kpi-ticket" />
        <StatCard label="Taxa de conversão" value={`${d.conversion_rate}%`} hint={`${d.counts.won} ganhos · ${d.counts.lost} perdidos`} color="#FBBF24" testId="crm-kpi-conversion" />
        <StatCard label="Negócios parados" value={d.stale_count} hint={`${d.counts.open} em aberto`} color="#F87171" testId="crm-kpi-stale" />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel className="space-y-2 lg:col-span-2">
          <p className="font-medium text-white">Valor por etapa ({pipeline?.name})</p>
          {d.by_stage.map((s) => (
            <div key={s.stage_id} className="space-y-1" data-testid={`crm-stage-bar-${s.stage_id}`}>
              <div className="flex justify-between text-xs"><span className="text-[#CCCCCC]">{s.name} · {s.count}</span><span className="text-dim">{fmt(s.value_cents)}</span></div>
              <div className="h-2 rounded-full bg-line"><div className="h-2 rounded-full bg-cyan transition-[width] duration-500" style={{ width: `${(s.value_cents / maxStage) * 100}%` }} /></div>
            </div>
          ))}
        </Panel>
        <Panel className="space-y-2">
          <p className="font-medium text-white">Motivos de perda</p>
          {d.loss_reasons.map((r) => <p key={r.reason} className="flex justify-between text-sm"><span>{r.reason}</span><span className="text-dim">{r.count}</span></p>)}
          {!d.loss_reasons.length && <p className="text-sm text-dim">Nenhuma perda registrada.</p>}
        </Panel>
      </div>
      <Panel className="space-y-2" data-testid="crm-ranking">
        <p className="font-medium text-white">Ranking de vendedores</p>
        {d.ranking.map((r, i) => (
          <p key={r.seller} className="flex justify-between text-sm"><span><span className="mr-2 text-dim">{i + 1}º</span>{r.seller}</span><span className="text-dim">{r.won} ganho(s) · <span className="text-emerald">{fmt(r.value_cents)}</span></span></p>
        ))}
        {!d.ranking.length && <p className="text-sm text-dim">Ganhe o primeiro negócio para montar o ranking.</p>}
      </Panel>
    </div>
  );
}
