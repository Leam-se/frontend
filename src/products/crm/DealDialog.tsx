import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, Mail, MessageSquare, Phone, CalendarClock, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { fieldCls } from "@/components/common/ui";
import { apiGet, apiPost, apiPut } from "@/lib/api";
import { errorMessage } from "@/shared/SubscriptionContext";
import { announce, fromCents, select, toCents, useCompanies, useContacts, useSellers } from "./api";
import type { Activity, ActivityType, Deal, DealIn, Pipeline, WithAutomations } from "./types";

export const ACT_ICON: Record<string, typeof Mail> = { note: MessageSquare, email: Mail, call: Phone, task: CalendarClock, meeting: Users };
export const ACT_LABEL: Record<ActivityType, string> = { note: "Nota", email: "E-mail", call: "Ligação", task: "Tarefa", meeting: "Reunião" };

/** Create/edit a deal; when editing, also shows its timeline and lets you log interactions. */
export function DealDialog({ pipeline, deal, stageId, onClose }: { pipeline: Pipeline; deal: Deal | null; stageId: string; onClose: () => void }) {
  const qc = useQueryClient();
  const contacts = useContacts().data ?? [];
  const companies = useCompanies().data ?? [];
  const sellers = useSellers().data ?? [];
  const [f, setF] = useState<DealIn>(deal ? { ...deal } : {
    title: "", pipeline_id: pipeline.id, stage_id: stageId, value_cents: 0, contact_id: null, company_id: null,
    owner_id: null, expected_close: null, tags: [], source: "",
  });
  const [value, setValue] = useState(fromCents(f.value_cents));
  const save = useMutation({
    mutationFn: () => {
      const body = { ...f, value_cents: toCents(value), expected_close: f.expected_close || null };
      return deal ? apiPut<Deal>(`/crm/deals/${deal.id}`, body) : apiPost<WithAutomations<Deal>>("/crm/deals", body);
    },
    onSuccess: (d) => { qc.invalidateQueries({ queryKey: ["crm"] }); toast.success("Negócio salvo"); announce((d as WithAutomations<Deal>).automations); onClose(); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto border-line bg-panel" data-testid="deal-dialog">
        <DialogHeader><DialogTitle>{deal ? deal.title : "Novo negócio"}</DialogTitle></DialogHeader>
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
          <label className="text-sm sm:col-span-2">Título<input className={fieldCls} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required data-testid="deal-title" /></label>
          <label className="text-sm">Valor<input className={fieldCls} inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} data-testid="deal-value" /></label>
          <label className="text-sm">Previsão de fechamento<input type="date" className={fieldCls} value={f.expected_close?.slice(0, 10) ?? ""} onChange={(e) => setF({ ...f, expected_close: e.target.value ? `${e.target.value}T12:00:00Z` : null })} data-testid="deal-close" /></label>
          {!deal && (
            <label className="text-sm">Etapa<select className={select} value={f.stage_id} onChange={(e) => setF({ ...f, stage_id: e.target.value })} data-testid="deal-stage">
              {pipeline.stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select></label>
          )}
          <label className="text-sm">Contato<select className={select} value={f.contact_id ?? ""} onChange={(e) => setF({ ...f, contact_id: e.target.value || null })} data-testid="deal-contact">
            <option value="">—</option>{contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></label>
          <label className="text-sm">Empresa<select className={select} value={f.company_id ?? ""} onChange={(e) => setF({ ...f, company_id: e.target.value || null })} data-testid="deal-company">
            <option value="">—</option>{companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></label>
          <label className="text-sm">Responsável<select className={select} value={f.owner_id ?? ""} onChange={(e) => setF({ ...f, owner_id: e.target.value || null })} data-testid="deal-owner">
            <option value="">Automático / nenhum</option>{sellers.filter((s) => s.active).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select></label>
          <label className="text-sm">Origem<input className={fieldCls} value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })} placeholder="Site, indicação…" data-testid="deal-source" /></label>
          <label className="text-sm">Tags (vírgula)<input className={fieldCls} value={f.tags.join(", ")} onChange={(e) => setF({ ...f, tags: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) })} data-testid="deal-tags" /></label>
          <div className="flex justify-end sm:col-span-2"><Button type="submit" disabled={save.isPending} data-testid="deal-save">Salvar negócio</Button></div>
        </form>
        {deal && <MoveControl pipeline={pipeline} deal={deal} onMoved={onClose} />}
        {deal && <Timeline dealId={deal.id} />}
      </DialogContent>
    </Dialog>
  );
}

export function Timeline({ dealId, contactId }: { dealId?: string; contactId?: string }) {
  const qc = useQueryClient();
  const key = ["crm", "activities", dealId ?? "", contactId ?? ""];
  const q = useQuery({ queryKey: key, queryFn: () => apiGet<Activity[]>(`/crm/activities?${dealId ? `deal_id=${dealId}` : `contact_id=${contactId}`}`) });
  const [type, setType] = useState<ActivityType>("note");
  const [text, setText] = useState("");
  const [due, setDue] = useState("");
  const add = useMutation({
    mutationFn: () => apiPost<Activity>("/crm/activities", { type, text, deal_id: dealId ?? null, contact_id: dealId ? null : contactId ?? null, due_at: due ? new Date(due).toISOString() : null }),
    onSuccess: () => { setText(""); setDue(""); qc.invalidateQueries({ queryKey: ["crm"] }); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <div className="space-y-3 border-t border-line pt-4" data-testid="crm-timeline">
      <p className="text-xs font-semibold uppercase tracking-wider text-dim">Histórico de interações</p>
      <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
        <select className={`${select} w-32`} value={type} onChange={(e) => setType(e.target.value as ActivityType)} data-testid="activity-type">
          {Object.entries(ACT_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <input className={`${fieldCls} min-w-40 flex-1`} value={text} onChange={(e) => setText(e.target.value)} placeholder="Descreva a interação" required data-testid="activity-text" />
        {type === "task" && <input type="datetime-local" className={`${fieldCls} w-52`} value={due} onChange={(e) => setDue(e.target.value)} required data-testid="activity-due" />}
        <Button type="submit" size="sm" disabled={add.isPending} data-testid="activity-add">Registrar</Button>
      </form>
      <ul className="max-h-64 space-y-2 overflow-y-auto">
        {(q.data ?? []).map((a) => {
          const I = ACT_ICON[a.type] ?? MessageSquare;
          return (
            <li key={a.id} className="flex gap-2 text-sm" data-testid={`timeline-item-${a.id}`}>
              <I className="mt-0.5 size-4 shrink-0 text-cyan" />
              <div className="min-w-0">
                <p className="text-[#CCCCCC]">{a.text} {a.type === "task" && (a.done ? <CheckCircle2 className="inline size-3.5 text-emerald" /> : <span className="text-xs text-amber-300">· até {a.due_at ? new Date(a.due_at).toLocaleString() : ""}</span>)}</p>
                <p className="text-xs text-dim">{ACT_LABEL[a.type]} · {a.author} · {new Date(a.created_at).toLocaleString()}</p>
              </div>
            </li>
          );
        })}
        {q.data?.length === 0 && <li className="text-sm text-dim">Nenhuma interação ainda.</li>}
      </ul>
    </div>
  );
}

/** Move without dragging (touch, keyboard): pick the stage; a lost stage asks for the reason. */
function MoveControl({ pipeline, deal, onMoved }: { pipeline: Pipeline; deal: Deal; onMoved: () => void }) {
  const qc = useQueryClient();
  const [stage, setStage] = useState(deal.stage_id);
  const [reason, setReason] = useState("");
  const isLost = pipeline.stages.find((s) => s.id === stage)?.kind === "lost";
  const move = useMutation({
    mutationFn: () => apiPost<WithAutomations<Deal>>(`/crm/deals/${deal.id}/move`, { stage_id: stage, lost_reason: reason }),
    onSuccess: (d) => { qc.invalidateQueries({ queryKey: ["crm"] }); toast.success("Etapa atualizada"); announce(d.automations); onMoved(); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <form className="flex flex-wrap items-end gap-2 border-t border-line pt-4" onSubmit={(e) => { e.preventDefault(); move.mutate(); }} data-testid="deal-move-form">
      <label className="text-sm">Mover para etapa<select className={`${select} w-52`} value={stage} onChange={(e) => setStage(e.target.value)} data-testid="deal-move-stage">
        {pipeline.stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select></label>
      {isLost && <input className={`${fieldCls} min-w-40 flex-1`} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Motivo da perda" required data-testid="deal-move-reason" />}
      <Button type="submit" variant="outline" disabled={stage === deal.stage_id || move.isPending} data-testid="deal-move-submit">Mover</Button>
    </form>
  );
}
