import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Trash2, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel, fieldCls } from "@/components/common/ui";
import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/api";
import { errorMessage } from "@/shared/SubscriptionContext";
import { select, usePipelines, useSellers } from "./api";
import type { AutoAction, AutoTrigger, Automation, AutomationIn, Seller } from "./types";

const TRIGGER: Record<AutoTrigger, string> = { stage_entered: "Negócio entra na etapa", deal_created: "Negócio criado", contact_created: "Lead/contato criado" };
const ACTION: Record<AutoAction, string> = { create_task: "Criar tarefa de follow-up", add_tag: "Adicionar tag", assign_round_robin: "Distribuir para vendedor (rodízio)" };
const blank: AutomationIn = { name: "", trigger: "stage_entered", stage_id: null, action: "create_task", task_text: "", due_in_days: 1, tag: "", active: true };

export function AutomationsTab() {
  const qc = useQueryClient();
  const rules = useQuery({ queryKey: ["crm", "automations"], queryFn: () => apiGet<Automation[]>("/crm/automations") });
  const stages = (usePipelines().data ?? []).flatMap((p) => p.stages.map((s) => ({ ...s, label: `${p.name} › ${s.name}` })));
  const sellers = useSellers();
  const [f, setF] = useState<AutomationIn>(blank);
  const [seller, setSeller] = useState("");
  const inv = () => qc.invalidateQueries({ queryKey: ["crm"] });
  const create = useMutation({
    mutationFn: () => apiPost<Automation>("/crm/automations", f),
    onSuccess: () => { inv(); setF(blank); toast.success("Automação criada"); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const toggle = useMutation({ mutationFn: (r: Automation) => apiPut(`/crm/automations/${r.id}`, { ...r, active: !r.active }), onSuccess: inv, onError: (e) => toast.error(errorMessage(e)) });
  const remove = useMutation({ mutationFn: (id: string) => apiDelete(`/crm/automations/${id}`), onSuccess: inv });
  const addSeller = useMutation({
    mutationFn: () => apiPost<Seller>("/crm/sellers", { name: seller, email: "", active: true }),
    onSuccess: () => { inv(); setSeller(""); toast.success("Vendedor adicionado"); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const toggleSeller = useMutation({ mutationFn: (s: Seller) => apiPut(`/crm/sellers/${s.id}`, { ...s, active: !s.active }), onSuccess: inv });
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <Panel className="space-y-3" data-testid="automation-form">
          <p className="font-medium text-white">Nova automação</p>
          <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
            <label className="text-sm sm:col-span-2">Nome<input className={fieldCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required data-testid="automation-name" /></label>
            <label className="text-sm">Quando<select className={select} value={f.trigger} onChange={(e) => setF({ ...f, trigger: e.target.value as AutoTrigger })} data-testid="automation-trigger">
              {Object.entries(TRIGGER).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select></label>
            {f.trigger === "stage_entered" ? (
              <label className="text-sm">Etapa<select className={select} value={f.stage_id ?? ""} onChange={(e) => setF({ ...f, stage_id: e.target.value || null })} required data-testid="automation-stage">
                <option value="">Escolha…</option>{stages.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select></label>
            ) : <span />}
            <label className="text-sm">Então<select className={select} value={f.action} onChange={(e) => setF({ ...f, action: e.target.value as AutoAction })} data-testid="automation-action">
              {Object.entries(ACTION).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select></label>
            {f.action === "create_task" && (
              <>
                <label className="text-sm">Prazo (dias)<input type="number" min={0} className={fieldCls} value={f.due_in_days} onChange={(e) => setF({ ...f, due_in_days: Number(e.target.value) })} data-testid="automation-days" /></label>
                <label className="text-sm sm:col-span-2">Tarefa<input className={fieldCls} value={f.task_text} onChange={(e) => setF({ ...f, task_text: e.target.value })} placeholder="Ligar para confirmar a proposta" data-testid="automation-task" /></label>
              </>
            )}
            {f.action === "add_tag" && <label className="text-sm">Tag<input className={fieldCls} value={f.tag} onChange={(e) => setF({ ...f, tag: e.target.value })} required data-testid="automation-tag" /></label>}
            <div className="flex justify-end sm:col-span-2"><Button type="submit" disabled={create.isPending} data-testid="automation-save"><Zap className="size-4" /> Criar automação</Button></div>
          </form>
        </Panel>
        <ul className="space-y-2">
          {(rules.data ?? []).map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-2 rounded-xl border border-line bg-panel p-3" data-testid={`automation-${r.id}`}>
              <div className="min-w-0 text-sm">
                <p className="text-white">{r.name}</p>
                <p className="text-xs text-dim">{TRIGGER[r.trigger]}{r.stage_id && ` (${stages.find((s) => s.id === r.stage_id)?.label ?? "etapa"})`} → {ACTION[r.action]} · {r.runs} execução(ões)</p>
              </div>
              <div className="flex gap-1">
                <Button size="sm" variant="outline" onClick={() => toggle.mutate(r)} data-testid={`automation-toggle-${r.id}`}>{r.active ? "Pausar" : "Ativar"}</Button>
                <Button size="icon" variant="ghost" onClick={() => remove.mutate(r.id)} aria-label="Excluir" data-testid={`automation-delete-${r.id}`}><Trash2 className="size-4" /></Button>
              </div>
            </li>
          ))}
          {rules.data?.length === 0 && <li className="text-sm text-dim">Nenhuma automação ainda.</li>}
        </ul>
      </div>
      <Panel className="h-fit space-y-3" data-testid="sellers-panel">
        <p className="font-medium text-white">Vendedores (rodízio de leads)</p>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); addSeller.mutate(); }}>
          <input className={fieldCls} value={seller} onChange={(e) => setSeller(e.target.value)} placeholder="Nome do vendedor" required data-testid="seller-name" />
          <Button type="submit" size="icon" aria-label="Adicionar vendedor" data-testid="seller-add"><Plus className="size-4" /></Button>
        </form>
        <ul className="space-y-1.5">
          {(sellers.data ?? []).map((s) => (
            <li key={s.id} className="flex items-center justify-between text-sm" data-testid={`seller-${s.id}`}>
              <span className={s.active ? "text-white" : "text-dim line-through"}>{s.name}</span>
              <button className="text-xs text-cyan hover:underline" onClick={() => toggleSeller.mutate(s)} data-testid={`seller-toggle-${s.id}`}>{s.active ? "Desativar" : "Ativar"}</button>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
