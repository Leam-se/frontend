import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { fieldCls } from "@/components/common/ui";
import { apiDelete, apiPost, apiPut } from "@/lib/api";
import { errorMessage } from "@/shared/SubscriptionContext";
import { select } from "./api";
import type { Pipeline, Stage, StageKind } from "./types";

const blank: Stage[] = [
  { id: "", name: "Lead", kind: "open", probability: 10 }, { id: "", name: "Proposta", kind: "open", probability: 50 },
  { id: "", name: "Ganho", kind: "won", probability: 100 }, { id: "", name: "Perdido", kind: "lost", probability: 0 },
];

/** Create or edit a pipeline and its stages (name, type and win probability). */
export function PipelineEditor({ open, pipeline, onClose, onSaved }: { open: boolean; pipeline: Pipeline | null; onClose: () => void; onSaved: (id: string) => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState(pipeline?.name ?? "Novo funil");
  const [stages, setStages] = useState<Stage[]>(pipeline?.stages ?? blank);
  const save = useMutation({
    mutationFn: () => (pipeline ? apiPut<Pipeline>(`/crm/pipelines/${pipeline.id}`, { name, stages }) : apiPost<Pipeline>("/crm/pipelines", { name, stages })),
    onSuccess: (p) => { qc.invalidateQueries({ queryKey: ["crm"] }); toast.success("Funil salvo"); onSaved(p.id); onClose(); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const del = useMutation({
    mutationFn: () => apiDelete(`/crm/pipelines/${pipeline!.id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["crm"] }); toast.success("Funil removido"); onSaved(""); onClose(); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const set = (i: number, patch: Partial<Stage>) => setStages(stages.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xl border-line bg-panel" data-testid="pipeline-editor">
        <DialogHeader><DialogTitle>{pipeline ? "Editar funil" : "Novo funil"}</DialogTitle></DialogHeader>
        <input className={fieldCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome do funil" data-testid="pipeline-name" />
        <div className="space-y-2">
          {stages.map((s, i) => (
            <div key={i} className="grid grid-cols-[1fr_110px_70px_32px] gap-2">
              <input className={fieldCls} value={s.name} onChange={(e) => set(i, { name: e.target.value })} data-testid={`pipeline-stage-name-${i}`} />
              <select className={select} value={s.kind} onChange={(e) => set(i, { kind: e.target.value as StageKind })} data-testid={`pipeline-stage-kind-${i}`}>
                <option value="open">Aberta</option><option value="won">Ganho</option><option value="lost">Perdido</option>
              </select>
              <input type="number" min={0} max={100} className={fieldCls} value={s.probability} onChange={(e) => set(i, { probability: Number(e.target.value) })} aria-label="Probabilidade %" />
              <button className="text-dim hover:text-red-400" onClick={() => setStages(stages.filter((_, j) => j !== i))} aria-label="Remover etapa" data-testid={`pipeline-stage-remove-${i}`}><Trash2 className="size-4" /></button>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={() => setStages([...stages.slice(0, -2), { id: "", name: "Nova etapa", kind: "open", probability: 50 }, ...stages.slice(-2)])} data-testid="pipeline-add-stage"><Plus className="size-4" /> Etapa</Button>
          <p className="text-xs text-dim">Probabilidade (%) é usada na receita prevista. O funil precisa de uma etapa Ganho e uma Perdido.</p>
        </div>
        <div className="flex justify-between">
          {pipeline ? <Button variant="outline" className="text-red-300" onClick={() => del.mutate()} data-testid="pipeline-delete">Excluir funil</Button> : <span />}
          <Button onClick={() => save.mutate()} disabled={save.isPending} data-testid="pipeline-save">Salvar</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
