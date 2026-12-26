import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { History, Pause, Play, Plus, Trash2, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState, Panel, fieldCls } from "@/components/common/ui";
import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/api";
import { errorMessage } from "@/shared/SubscriptionContext";
import { cn } from "@/lib/utils";
import type { Automation, Run, Step } from "./types";

type Draft = Omit<Automation, "id" | "runs" | "created_at">;
const blank = (): Draft => ({ name: "", from: "", status: "active", trigger: { type: "event", event: "user.signup", at: null, recipients: [] }, steps: [{ delay_minutes: 0, subject: "Bem-vindo, {{name}}!", html: "<p>Olá {{name}}, que bom ter você.</p>" }] });

export function AutomationsTab() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["email-automations"], queryFn: () => apiGet<Automation[]>("/email/automations") });
  const [edit, setEdit] = useState<{ id?: string; d: Draft } | null>(null);
  const [runs, setRuns] = useState<string | null>(null);
  const inv = () => qc.invalidateQueries({ queryKey: ["email-automations"] });
  const onErr = (e: unknown) => toast.error(errorMessage(e));
  const save = useMutation({
    mutationFn: () => (edit!.id ? apiPut(`/email/automations/${edit!.id}`, edit!.d as never) : apiPost("/email/automations", edit!.d as never)),
    onSuccess: () => { setEdit(null); inv(); toast.success("Automação salva"); }, onError: onErr,
  });
  const toggle = useMutation({ mutationFn: (a: Automation) => apiPut(`/email/automations/${a.id}`, { ...a, status: a.status === "active" ? "paused" : "active" } as never), onSuccess: inv, onError: onErr });
  const del = useMutation({ mutationFn: (id: string) => apiDelete(`/email/automations/${id}`), onSuccess: inv, onError: onErr });
  const run = useMutation({ mutationFn: ({ id, email }: { id: string; email: string }) => apiPost(`/email/automations/${id}/run`, { email, data: { name: email.split("@")[0] } }), onSuccess: (_, v) => { toast.success("Execução iniciada"); setRuns(v.id); inv(); }, onError: onErr });
  const d = edit?.d;
  const setD = (p: Partial<Draft>) => setEdit((e) => e && { ...e, d: { ...e.d, ...p } });
  const setStep = (i: number, p: Partial<Step>) => d && setD({ steps: d.steps.map((s, j) => (j === i ? { ...s, ...p } : s)) });

  return (
    <div className="space-y-4">
      <Button onClick={() => setEdit({ d: blank() })} data-testid="auto-new"><Plus className="size-4" /> Nova automação</Button>
      {!q.data?.length && <EmptyState title="Nenhuma automação" text="Crie sequências como boas-vindas, recuperação de carrinho ou lembretes." />}
      {q.data?.map((a) => (
        <Panel key={a.id} data-testid={`auto-card-${a.id}`}>
          <div className="flex flex-wrap items-center gap-2">
            <Zap className="size-4 text-amber-300" />
            <p className="font-medium text-white">{a.name}</p>
            <span className={cn("rounded px-2 py-0.5 text-xs", a.status === "active" ? "bg-emerald/15 text-emerald" : "bg-line text-dim")}>{a.status === "active" ? "Ativa" : "Pausada"}</span>
            <span className="text-xs text-dim">{a.trigger.type === "event" ? `Evento "${a.trigger.event}"` : a.trigger.type === "schedule" ? `Agendada ${a.trigger.at && new Date(a.trigger.at).toLocaleString()}` : "Manual"} · {a.steps.length} passo(s) · {a.runs} execuções</span>
            <span className="flex-1" />
            <Button size="sm" variant="outline" onClick={() => { const email = prompt("Enviar para qual e-mail?"); if (email) run.mutate({ id: a.id, email }); }} data-testid={`auto-run-${a.id}`}><Play className="size-3.5" /> Executar</Button>
            <Button size="sm" variant="outline" onClick={() => toggle.mutate(a)} aria-label="Pausar ou ativar">{a.status === "active" ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}</Button>
            <Button size="sm" variant="outline" onClick={() => setEdit({ id: a.id, d: { name: a.name, from: a.from, status: a.status, trigger: a.trigger, steps: a.steps } })}>Editar</Button>
            <Button size="sm" variant="outline" onClick={() => setRuns(runs === a.id ? null : a.id)} data-testid={`auto-history-${a.id}`}><History className="size-3.5" /></Button>
            <Button size="sm" variant="outline" onClick={() => confirm("Excluir automação?") && del.mutate(a.id)} aria-label="Excluir"><Trash2 className="size-3.5" /></Button>
          </div>
          {runs === a.id && <Runs id={a.id} />}
        </Panel>
      ))}
      {d && (
        <Dialog open onOpenChange={(v) => !v && setEdit(null)}>
          <DialogContent className="max-h-[92vh] overflow-y-auto border-line bg-panel sm:max-w-2xl" data-testid="auto-editor">
            <DialogHeader><DialogTitle className="text-white">Automação</DialogTitle></DialogHeader>
            <input className={fieldCls} placeholder="Nome" value={d.name} onChange={(e) => setD({ name: e.target.value })} data-testid="auto-name" />
            <input className={fieldCls} placeholder="Remetente (ex.: Loja <oi@seudominio.com>)" value={d.from} onChange={(e) => setD({ from: e.target.value })} data-testid="auto-from" />
            <div className="grid gap-2 sm:grid-cols-[160px_1fr]">
              <select className={fieldCls} value={d.trigger.type} onChange={(e) => setD({ trigger: { ...d.trigger, type: e.target.value as Draft["trigger"]["type"] } })} data-testid="auto-trigger">
                <option value="event">Gatilho: evento da API</option><option value="schedule">Gatilho: agendamento</option><option value="manual">Gatilho: manual</option>
              </select>
              {d.trigger.type === "event" && <input className={fieldCls} placeholder="Nome do evento (ex.: user.signup)" value={d.trigger.event} onChange={(e) => setD({ trigger: { ...d.trigger, event: e.target.value } })} data-testid="auto-event" />}
              {d.trigger.type === "schedule" && (
                <div className="grid gap-2">
                  <input type="datetime-local" className={fieldCls} value={d.trigger.at ? d.trigger.at.slice(0, 16) : ""} onChange={(e) => setD({ trigger: { ...d.trigger, at: new Date(e.target.value).toISOString() } })} />
                  <input className={fieldCls} placeholder="Destinatários separados por vírgula" value={d.trigger.recipients.join(", ")} onChange={(e) => setD({ trigger: { ...d.trigger, recipients: e.target.value.split(/[,;\s]+/).filter(Boolean) } })} />
                </div>
              )}
            </div>
            <p className="text-xs text-dim">Variáveis: {"{{name}}"}, {"{{email}}"} e qualquer campo enviado em data.</p>
            {d.steps.map((s, i) => (
              <div key={i} className="space-y-2 rounded-lg border border-line p-3">
                <div className="flex items-center gap-2 text-xs text-dim">Passo {i + 1} · esperar <input type="number" min={0} className={`${fieldCls} h-8 w-24`} value={s.delay_minutes} onChange={(e) => setStep(i, { delay_minutes: Number(e.target.value) })} /> minutos
                  {d.steps.length > 1 && <button className="ml-auto hover:text-red-400" onClick={() => setD({ steps: d.steps.filter((_, j) => j !== i) })}>remover</button>}</div>
                <input className={fieldCls} value={s.subject} onChange={(e) => setStep(i, { subject: e.target.value })} aria-label="Assunto" data-testid={`auto-step-subject-${i}`} />
                <textarea rows={3} className={cn(fieldCls, "h-auto py-2 font-mono text-xs")} value={s.html} onChange={(e) => setStep(i, { html: e.target.value })} aria-label="HTML" />
              </div>
            ))}
            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setD({ steps: [...d.steps, { delay_minutes: 1440, subject: "", html: "" }] })}><Plus className="size-4" /> Passo</Button>
              <Button onClick={() => save.mutate()} disabled={save.isPending} data-testid="auto-save">Salvar</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function Runs({ id }: { id: string }) {
  const q = useQuery({ queryKey: ["auto-runs", id], queryFn: () => apiGet<Run[]>(`/email/automations/${id}/runs`), refetchInterval: 5000 });
  return (
    <ul className="mt-3 divide-y divide-line text-xs" data-testid={`auto-runs-${id}`}>
      {q.data?.map((r) => (
        <li key={r.id} className="py-1.5">
          <span className="text-white">{r.email}</span> <span className="text-dim">· {r.trigger} · {r.status} · passo {r.step} · {new Date(r.created_at).toLocaleString()}</span>
          {r.history.map((h, i) => <p key={i} className={h.ok ? "text-dim" : "text-red-400"}>↳ passo {h.step + 1}: {h.detail}</p>)}
        </li>
      ))}
      {!q.data?.length && <li className="py-2 text-dim">Nenhuma execução</li>}
    </ul>
  );
}
