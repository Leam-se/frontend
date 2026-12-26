import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { History, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState, Panel, fieldCls } from "@/components/common/ui";
import { apiDelete, apiPost, apiPut } from "@/lib/api";
import { errorMessage } from "@/shared/SubscriptionContext";
import { announce, select, useCompanies, useContacts, useSellers } from "./api";
import { Timeline } from "./DealDialog";
import type { Contact, ContactIn, WithAutomations } from "./types";

const empty: ContactIn = { name: "", email: "", phone: "", company_id: null, role: "", tags: [], source: "", owner_id: null };

export function ContactsTab() {
  const qc = useQueryClient();
  const contacts = useContacts();
  const companies = useCompanies().data ?? [];
  const sellers = useSellers().data ?? [];
  const [q, setQ] = useState("");
  const [form, setForm] = useState<{ id: string | null; v: ContactIn } | null>(null);
  const [history, setHistory] = useState<Contact | null>(null);
  const save = useMutation({
    mutationFn: () => (form!.id ? apiPut<Contact>(`/crm/contacts/${form!.id}`, form!.v) : apiPost<WithAutomations<Contact>>("/crm/contacts", form!.v)),
    onSuccess: (c) => { qc.invalidateQueries({ queryKey: ["crm"] }); toast.success("Contato salvo"); announce((c as WithAutomations<Contact>).automations); setForm(null); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const del = useMutation({
    mutationFn: (id: string) => apiDelete(`/crm/contacts/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["crm"] }); toast.success("Contato removido"); },
  });
  const list = (contacts.data ?? []).filter((c) => !q || `${c.name} ${c.email} ${c.phone} ${c.tags.join(" ")}`.toLowerCase().includes(q.toLowerCase()));
  const v = form?.v;
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <input className={`${fieldCls} max-w-sm`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nome, e-mail, telefone ou tag" data-testid="contacts-search" />
        <div className="flex-1" />
        <Button onClick={() => setForm({ id: null, v: empty })} data-testid="contact-new"><Plus className="size-4" /> Novo contato</Button>
      </div>
      {contacts.isLoading ? <div className="h-40 animate-pulse rounded-xl bg-panel" /> : list.length === 0 ? (
        <EmptyState title="Nenhum contato" text="Cadastre leads e clientes para acompanhar o histórico." />
      ) : (
        <Panel className="overflow-x-auto p-0">
          <table className="w-full text-sm" data-testid="contacts-table">
            <thead className="text-left text-xs text-dim"><tr><th className="p-3">Nome</th><th>Empresa</th><th>Contato</th><th>Origem</th><th>Tags</th><th /></tr></thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.id} className="border-t border-line" data-testid={`contact-row-${c.id}`}>
                  <td className="p-3 text-white">{c.name}<div className="text-xs text-dim">{c.role}</div></td>
                  <td>{companies.find((x) => x.id === c.company_id)?.name ?? "—"}</td>
                  <td className="text-xs">{c.email}<div className="text-dim">{c.phone}</div></td>
                  <td>{c.source || "—"}</td>
                  <td>{c.tags.map((t) => <span key={t} className="mr-1 rounded bg-cyan/10 px-1.5 text-xs text-cyan">{t}</span>)}</td>
                  <td className="whitespace-nowrap pr-3 text-right">
                    <Button size="icon" variant="ghost" onClick={() => setHistory(c)} aria-label="Histórico" data-testid={`contact-history-${c.id}`}><History className="size-4" /></Button>
                    <Button size="icon" variant="ghost" onClick={() => setForm({ id: c.id, v: { ...c } })} aria-label="Editar" data-testid={`contact-edit-${c.id}`}><Pencil className="size-4" /></Button>
                    <Button size="icon" variant="ghost" onClick={() => del.mutate(c.id)} aria-label="Excluir" data-testid={`contact-delete-${c.id}`}><Trash2 className="size-4" /></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}
      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="max-w-xl border-line bg-panel" data-testid="contact-dialog">
          <DialogHeader><DialogTitle>{form?.id ? "Editar contato" : "Novo contato"}</DialogTitle></DialogHeader>
          {v && (
            <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
              <label className="text-sm sm:col-span-2">Nome<input className={fieldCls} value={v.name} onChange={(e) => setForm({ ...form!, v: { ...v, name: e.target.value } })} required data-testid="contact-name" /></label>
              <label className="text-sm">E-mail<input type="email" className={fieldCls} value={v.email} onChange={(e) => setForm({ ...form!, v: { ...v, email: e.target.value } })} data-testid="contact-email" /></label>
              <label className="text-sm">Telefone<input className={fieldCls} value={v.phone} onChange={(e) => setForm({ ...form!, v: { ...v, phone: e.target.value } })} data-testid="contact-phone" /></label>
              <label className="text-sm">Empresa<select className={select} value={v.company_id ?? ""} onChange={(e) => setForm({ ...form!, v: { ...v, company_id: e.target.value || null } })} data-testid="contact-company">
                <option value="">—</option>{companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select></label>
              <label className="text-sm">Cargo<input className={fieldCls} value={v.role} onChange={(e) => setForm({ ...form!, v: { ...v, role: e.target.value } })} data-testid="contact-role" /></label>
              <label className="text-sm">Origem do lead<input className={fieldCls} value={v.source} onChange={(e) => setForm({ ...form!, v: { ...v, source: e.target.value } })} placeholder="Site, Instagram, indicação" data-testid="contact-source" /></label>
              <label className="text-sm">Responsável<select className={select} value={v.owner_id ?? ""} onChange={(e) => setForm({ ...form!, v: { ...v, owner_id: e.target.value || null } })} data-testid="contact-owner">
                <option value="">Automático / nenhum</option>{sellers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select></label>
              <label className="text-sm sm:col-span-2">Tags (vírgula)<input className={fieldCls} value={v.tags.join(", ")} onChange={(e) => setForm({ ...form!, v: { ...v, tags: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) } })} data-testid="contact-tags" /></label>
              <div className="flex justify-end sm:col-span-2"><Button type="submit" disabled={save.isPending} data-testid="contact-save">Salvar</Button></div>
            </form>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={!!history} onOpenChange={(o) => !o && setHistory(null)}>
        <DialogContent className="max-w-xl border-line bg-panel" data-testid="contact-history-dialog">
          <DialogHeader><DialogTitle>{history?.name}</DialogTitle></DialogHeader>
          {history && <Timeline contactId={history.id} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
