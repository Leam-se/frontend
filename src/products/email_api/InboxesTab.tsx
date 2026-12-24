import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Inbox as InboxIcon, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel, fieldCls } from "@/components/common/ui";
import { apiDelete, apiGet, apiPost } from "@/lib/api";
import { errorMessage } from "@/shared/SubscriptionContext";
import type { EmailDomain, Inbox } from "./types";

export function InboxesTab() {
  const qc = useQueryClient();
  const inboxes = useQuery({ queryKey: ["email-inboxes"], queryFn: () => apiGet<Inbox[]>("/email/inboxes") });
  const domains = useQuery({ queryKey: ["email-domains"], queryFn: () => apiGet<EmailDomain[]>("/email/domains") });
  const [f, setF] = useState({ local_part: "", domain_id: "", label: "", forward_to: "" });
  const inv = () => qc.invalidateQueries({ queryKey: ["email-inboxes"] });
  const create = useMutation({ mutationFn: () => apiPost("/email/inboxes", { ...f, domain_id: f.domain_id || domains.data?.[0]?.id }), onSuccess: () => { setF({ ...f, local_part: "", label: "" }); inv(); toast.success("Inbox criada"); }, onError: (e) => toast.error(errorMessage(e)) });
  const del = useMutation({ mutationFn: (id: string) => apiDelete(`/email/inboxes/${id}`), onSuccess: inv });
  return (
    <div className="space-y-4">
      <p className="rounded-lg border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-200" data-testid="inbox-notice">
        O recebimento de e-mails ainda não está ativo: estas caixas organizam os endereços, mas nenhuma mensagem é recebida até configurarmos a infraestrutura de entrada (MX de recebimento).
      </p>
      <Panel>
        <form className="grid gap-2 sm:grid-cols-[1fr_auto_200px_1fr_auto]" onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
          <input className={fieldCls} placeholder="suporte" value={f.local_part} onChange={(e) => setF({ ...f, local_part: e.target.value.toLowerCase() })} required data-testid="inbox-local" />
          <span className="self-center text-dim">@</span>
          <select className={fieldCls} value={f.domain_id} onChange={(e) => setF({ ...f, domain_id: e.target.value })} data-testid="inbox-domain">
            {domains.data?.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <input className={fieldCls} placeholder="Descrição (opcional)" value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} />
          <Button type="submit" disabled={!domains.data?.length} data-testid="inbox-create">Criar</Button>
        </form>
      </Panel>
      <Panel>
        <ul className="divide-y divide-line">
          {inboxes.data?.map((i) => (
            <li key={i.id} className="flex items-center gap-3 py-2 text-sm">
              <InboxIcon className="size-4 text-dim" /><span className="text-white">{i.address}</span><span className="text-dim">{i.label}</span>
              <span className="ml-auto rounded bg-line px-2 py-0.5 text-xs text-dim">Recebimento não configurado</span>
              <button onClick={() => del.mutate(i.id)} className="text-dim hover:text-red-400" aria-label="Excluir inbox"><Trash2 className="size-4" /></button>
            </li>
          ))}
          {!inboxes.data?.length && <li className="py-4 text-center text-sm text-dim">Nenhuma inbox</li>}
        </ul>
      </Panel>
    </div>
  );
}
