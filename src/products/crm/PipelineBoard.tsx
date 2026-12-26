import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { fieldCls } from "@/components/common/ui";
import { apiGet, apiPost } from "@/lib/api";
import { errorMessage } from "@/shared/SubscriptionContext";
import { cn } from "@/lib/utils";
import { announce, select, useMoney, usePipelines, useSellers } from "./api";
import { DealDialog } from "./DealDialog";
import { PipelineEditor } from "./PipelineEditor";
import type { Deal, WithAutomations } from "./types";

/** Kanban: drag deals between stages; each column shows count, total value and conversion from the first stage. */
export function PipelineBoard() {
  const qc = useQueryClient();
  const { fmt } = useMoney();
  const pipes = usePipelines();
  const sellers = useSellers().data ?? [];
  const [pid, setPid] = useState("");
  const pipeline = pipes.data?.find((p) => p.id === pid) ?? pipes.data?.[0];
  useEffect(() => { if (pipeline && pipeline.id !== pid) setPid(pipeline.id); }, [pipeline, pid]);
  const deals = useQuery({ queryKey: ["crm", "deals", pipeline?.id], queryFn: () => apiGet<Deal[]>(`/crm/deals?pipeline_id=${pipeline!.id}`), enabled: !!pipeline });
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ deal: Deal | null; stage: string } | null>(null);
  const [lost, setLost] = useState<{ deal: Deal; stage: string } | null>(null);
  const [reason, setReason] = useState("");
  const [editor, setEditor] = useState<"new" | "edit" | null>(null);

  const move = useMutation({
    mutationFn: (v: { id: string; stage: string; reason?: string }) => apiPost<WithAutomations<Deal>>(`/crm/deals/${v.id}/move`, { stage_id: v.stage, lost_reason: v.reason ?? "" }),
    onMutate: async (v) => {
      const key = ["crm", "deals", pipeline?.id];
      const prev = qc.getQueryData<Deal[]>(key);
      qc.setQueryData<Deal[]>(key, (ds) => ds?.map((d) => (d.id === v.id ? { ...d, stage_id: v.stage } : d)));
      return { prev, key };
    },
    onError: (e, _v, ctx) => { if (ctx) qc.setQueryData(ctx.key, ctx.prev); toast.error(errorMessage(e)); },
    onSuccess: (d) => announce(d.automations),
    onSettled: () => qc.invalidateQueries({ queryKey: ["crm"] }),
  });

  const byStage = useMemo(() => {
    const m: Record<string, Deal[]> = {};
    (deals.data ?? []).forEach((d) => (m[d.stage_id] ??= []).push(d));
    return m;
  }, [deals.data]);
  if (!pipeline) return <div className="h-64 animate-pulse rounded-xl bg-panel" />;
  const total = deals.data?.length ?? 0;

  const drop = (stageId: string) => {
    setOver(null);
    const d = deals.data?.find((x) => x.id === dragId);
    setDragId(null);
    if (!d || d.stage_id === stageId) return;
    if (pipeline.stages.find((s) => s.id === stageId)?.kind === "lost") { setReason(""); setLost({ deal: d, stage: stageId }); return; }
    move.mutate({ id: d.id, stage: stageId });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <select className={`${select} w-56`} value={pipeline.id} onChange={(e) => setPid(e.target.value)} data-testid="crm-pipeline-select">
          {pipes.data!.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <Button variant="outline" size="sm" onClick={() => setEditor("edit")} data-testid="crm-pipeline-edit"><Settings2 className="size-4" /> Etapas</Button>
        <Button variant="outline" size="sm" onClick={() => setEditor("new")} data-testid="crm-pipeline-new"><Plus className="size-4" /> Funil</Button>
        <div className="flex-1" />
        <Button onClick={() => setEditing({ deal: null, stage: pipeline.stages[0].id })} data-testid="crm-deal-new"><Plus className="size-4" /> Novo negócio</Button>
      </div>
      <div className="scroll-thin flex gap-3 overflow-x-auto pb-3" data-testid="crm-board">
        {pipeline.stages.map((s) => {
          const list = byStage[s.id] ?? [];
          const value = list.reduce((a, d) => a + d.value_cents, 0);
          const conv = total ? Math.round((list.length / total) * 100) : 0;
          return (
            <div
              key={s.id}
              onDragOver={(e) => { e.preventDefault(); setOver(s.id); }}
              onDragLeave={() => setOver((o) => (o === s.id ? null : o))}
              onDrop={() => drop(s.id)}
              className={cn("flex w-72 shrink-0 flex-col rounded-xl border bg-panel transition-colors", over === s.id ? "border-cyan" : "border-line")}
              data-testid={`crm-column-${s.id}`}
            >
              <div className="border-b border-line px-3 py-2.5">
                <div className="flex items-center justify-between">
                  <span className={cn("text-sm font-semibold", s.kind === "won" ? "text-emerald" : s.kind === "lost" ? "text-red-300" : "text-white")}>{s.name}</span>
                  <span className="rounded bg-line px-1.5 text-xs text-dim" data-testid={`crm-column-count-${s.id}`}>{list.length}</span>
                </div>
                <p className="mt-0.5 text-xs text-dim"><span className="text-white" data-testid={`crm-column-total-${s.id}`}>{fmt(value)}</span> · {conv}% dos negócios · {s.probability}% prob.</p>
              </div>
              <div className="min-h-24 flex-1 space-y-2 p-2">
                {list.map((d) => (
                  <button
                    key={d.id}
                    draggable
                    onDragStart={() => setDragId(d.id)}
                    onClick={() => setEditing({ deal: d, stage: d.stage_id })}
                    className={cn("w-full cursor-grab rounded-lg border border-line bg-page p-2.5 text-left transition-[border-color,transform] hover:border-line-2 active:cursor-grabbing", dragId === d.id && "opacity-50")}
                    data-testid={`crm-deal-${d.id}`}
                  >
                    <p className="truncate text-sm text-white">{d.title}</p>
                    <p className="text-xs text-cyan">{fmt(d.value_cents)}</p>
                    <p className="truncate text-[11px] text-dim">{sellers.find((x) => x.id === d.owner_id)?.name ?? "Sem responsável"}{d.lost_reason && ` · ${d.lost_reason}`}</p>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {editing && <DealDialog pipeline={pipeline} deal={editing.deal} stageId={editing.stage} onClose={() => setEditing(null)} />}
      {editor && <PipelineEditor open pipeline={editor === "edit" ? pipeline : null} onClose={() => setEditor(null)} onSaved={(id) => id && setPid(id)} />}
      <Dialog open={!!lost} onOpenChange={(o) => !o && setLost(null)}>
        <DialogContent className="border-line bg-panel" data-testid="crm-lost-dialog">
          <DialogHeader><DialogTitle>Motivo da perda</DialogTitle></DialogHeader>
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (lost) move.mutate({ id: lost.deal.id, stage: lost.stage, reason }); setLost(null); }}>
            <input className={fieldCls} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Preço, concorrente, sem orçamento…" required data-testid="crm-lost-reason" />
            <div className="flex justify-end"><Button type="submit" data-testid="crm-lost-confirm">Marcar como perdido</Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
