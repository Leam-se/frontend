import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel, fieldCls } from "@/components/common/ui";
import { apiGet, apiPost, apiPut } from "@/lib/api";
import { errorMessage } from "@/shared/SubscriptionContext";
import { useMoney } from "./api";
import { ACT_LABEL } from "./DealDialog";
import type { Activity, Alerts } from "./types";

/** Follow-up agenda, overdue tasks and stale deals (no activity for N days). */
export function ActivitiesTab() {
  const qc = useQueryClient();
  const { fmt } = useMoney();
  const tasks = useQuery({ queryKey: ["crm", "tasks"], queryFn: () => apiGet<Activity[]>("/crm/activities?open_tasks=true") });
  const alerts = useQuery({ queryKey: ["crm", "alerts"], queryFn: () => apiGet<Alerts>("/crm/alerts") });
  const [days, setDays] = useState<string>("");
  const done = useMutation({
    mutationFn: (id: string) => apiPost(`/crm/activities/${id}/done`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["crm"] }); toast.success("Tarefa concluída"); },
  });
  const saveDays = useMutation({
    mutationFn: () => apiPut("/crm/settings", { stale_days: Number(days) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["crm"] }); toast.success("Alerta atualizado"); setDays(""); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const now = Date.now();
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel className="space-y-3" data-testid="crm-agenda">
        <p className="font-medium text-white">Agenda de follow-ups</p>
        <ul className="space-y-2">
          {(tasks.data ?? []).map((t) => {
            const late = t.due_at && new Date(t.due_at).getTime() < now;
            return (
              <li key={t.id} className="flex items-start justify-between gap-2 rounded-lg border border-line p-2.5" data-testid={`crm-task-${t.id}`}>
                <div className="min-w-0 text-sm">
                  <p className="text-[#CCCCCC]">{t.text}</p>
                  <p className={late ? "text-xs text-red-300" : "text-xs text-dim"}><Clock className="mr-1 inline size-3" />{t.due_at ? new Date(t.due_at).toLocaleString() : ""}{late && " · atrasada"} · {t.author}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => done.mutate(t.id)} data-testid={`crm-task-done-${t.id}`}><CheckCircle2 className="size-4" /> Concluir</Button>
              </li>
            );
          })}
          {tasks.data?.length === 0 && <li className="text-sm text-dim">Nenhum follow-up pendente. Crie tarefas no histórico de um negócio ou contato.</li>}
        </ul>
      </Panel>
      <Panel className="space-y-3" data-testid="crm-alerts">
        <p className="flex items-center gap-2 font-medium text-white"><AlertTriangle className="size-4 text-amber-300" /> Negócios parados</p>
        <form className="flex items-center gap-2 text-sm text-dim" onSubmit={(e) => { e.preventDefault(); saveDays.mutate(); }}>
          Alertar quando sem atividade por
          <input type="number" min={1} max={180} className={`${fieldCls} w-20`} placeholder={String(alerts.data?.stale_days ?? 7)} value={days} onChange={(e) => setDays(e.target.value)} data-testid="crm-stale-days" />
          dias <Button size="sm" variant="outline" type="submit" disabled={!days} data-testid="crm-stale-save">Salvar</Button>
        </form>
        <ul className="space-y-2">
          {(alerts.data?.stale_deals ?? []).map((d) => (
            <li key={d.id} className="flex justify-between rounded-lg border border-amber-400/30 bg-amber-400/5 p-2.5 text-sm" data-testid={`crm-stale-${d.id}`}>
              <span className="text-white">{d.title}</span>
              <span className="text-xs text-dim">{fmt(d.value_cents)} · última atividade {new Date(d.last_activity_at).toLocaleDateString()}</span>
            </li>
          ))}
          {alerts.data?.stale_deals.length === 0 && <li className="text-sm text-dim">Nenhum negócio parado.</li>}
        </ul>
        {!!alerts.data?.overdue_tasks.length && <p className="text-sm text-red-300" data-testid="crm-overdue-count">{alerts.data.overdue_tasks.length} {ACT_LABEL.task.toLowerCase()}(s) atrasada(s)</p>}
      </Panel>
    </div>
  );
}
