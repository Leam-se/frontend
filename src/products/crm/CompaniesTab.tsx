import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState, Panel, fieldCls } from "@/components/common/ui";
import { apiDelete, apiPost, apiPut } from "@/lib/api";
import { errorMessage } from "@/shared/SubscriptionContext";
import { useCompanies, useContacts } from "./api";
import type { Company, CompanyIn } from "./types";

const empty: CompanyIn = { name: "", domain: "", industry: "", size: "", notes: "" };

export function CompaniesTab() {
  const qc = useQueryClient();
  const companies = useCompanies();
  const contacts = useContacts().data ?? [];
  const [form, setForm] = useState<{ id: string | null; v: CompanyIn } | null>(null);
  const save = useMutation({
    mutationFn: () => (form!.id ? apiPut<Company>(`/crm/companies/${form!.id}`, form!.v) : apiPost<Company>("/crm/companies", form!.v)),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["crm"] }); toast.success("Empresa salva"); setForm(null); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const del = useMutation({
    mutationFn: (id: string) => apiDelete(`/crm/companies/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["crm"] }); toast.success("Empresa removida"); },
  });
  const v = form?.v;
  const field = (k: keyof CompanyIn, label: string) => (
    <label className="text-sm">{label}<input className={fieldCls} value={v![k]} onChange={(e) => setForm({ ...form!, v: { ...v!, [k]: e.target.value } })} required={k === "name"} data-testid={`company-${k}`} /></label>
  );
  return (
    <div className="space-y-4">
      <div className="flex justify-end"><Button onClick={() => setForm({ id: null, v: empty })} data-testid="company-new"><Plus className="size-4" /> Nova empresa</Button></div>
      {companies.isLoading ? <div className="h-40 animate-pulse rounded-xl bg-panel" /> : !companies.data?.length ? (
        <EmptyState title="Nenhuma empresa" text="Cadastre as empresas dos seus contatos e negócios." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {companies.data.map((c) => (
            <Panel key={c.id} className="space-y-1" data-testid={`company-card-${c.id}`}>
              <div className="flex items-start justify-between">
                <p className="font-medium text-white">{c.name}</p>
                <div>
                  <Button size="icon" variant="ghost" onClick={() => setForm({ id: c.id, v: { ...c } })} aria-label="Editar" data-testid={`company-edit-${c.id}`}><Pencil className="size-4" /></Button>
                  <Button size="icon" variant="ghost" onClick={() => del.mutate(c.id)} aria-label="Excluir" data-testid={`company-delete-${c.id}`}><Trash2 className="size-4" /></Button>
                </div>
              </div>
              <p className="text-xs text-dim">{[c.industry, c.size, c.domain].filter(Boolean).join(" · ") || "Sem detalhes"}</p>
              <p className="text-xs text-dim">{contacts.filter((x) => x.company_id === c.id).length} contato(s)</p>
            </Panel>
          ))}
        </div>
      )}
      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="border-line bg-panel" data-testid="company-dialog">
          <DialogHeader><DialogTitle>{form?.id ? "Editar empresa" : "Nova empresa"}</DialogTitle></DialogHeader>
          {v && (
            <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
              {field("name", "Nome")}{field("domain", "Site/domínio")}{field("industry", "Segmento")}{field("size", "Porte")}
              <label className="text-sm sm:col-span-2">Notas<textarea className={`${fieldCls} h-20 py-2`} value={v.notes} onChange={(e) => setForm({ ...form!, v: { ...v, notes: e.target.value } })} data-testid="company-notes" /></label>
              <div className="flex justify-end sm:col-span-2"><Button type="submit" disabled={save.isPending} data-testid="company-save">Salvar</Button></div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
