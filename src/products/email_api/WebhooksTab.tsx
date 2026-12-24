import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { RotateCcw, Send, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel, fieldCls } from "@/components/common/ui";
import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api";
import { errorMessage } from "@/shared/SubscriptionContext";
import { EVENTS, type Delivery, type Webhook } from "./types";

export function WebhooksTab() {
  const qc = useQueryClient();
  const hooks = useQuery({ queryKey: ["email-webhooks"], queryFn: () => apiGet<Webhook[]>("/email/webhooks") });
  const [url, setUrl] = useState("");
  const [events, setEvents] = useState<string[]>(["email.delivered", "email.bounced"]);
  const [open, setOpen] = useState<string | null>(null);
  const [fresh, setFresh] = useState<Webhook | null>(null);
  const inv = () => qc.invalidateQueries({ queryKey: ["email-webhooks"] });
  const onErr = (e: unknown) => toast.error(errorMessage(e));
  const create = useMutation({ mutationFn: () => apiPost<Webhook>("/email/webhooks", { url, events, active: true }), onSuccess: (w) => { setFresh(w); setUrl(""); inv(); toast.success("Webhook criado"); }, onError: onErr });
  const toggle = useMutation({ mutationFn: (w: Webhook) => apiPatch(`/email/webhooks/${w.id}`, { url: w.url, events: w.events, active: !w.active }), onSuccess: inv, onError: onErr });
  const del = useMutation({ mutationFn: (id: string) => apiDelete(`/email/webhooks/${id}`), onSuccess: inv, onError: onErr });
  const test = useMutation({ mutationFn: (id: string) => apiPost(`/email/webhooks/${id}/test`), onSuccess: (_, id) => { setOpen(id); toast.success("Evento de teste enviado"); setTimeout(() => qc.invalidateQueries({ queryKey: ["webhook-deliveries"] }), 4000); }, onError: onErr });
  return (
    <div className="space-y-4">
      <Panel>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
          <input className={fieldCls} placeholder="https://seusistema.com/webhooks/xesma" value={url} onChange={(e) => setUrl(e.target.value)} required data-testid="webhook-url" />
          <div className="flex flex-wrap gap-2">
            {EVENTS.map((ev) => (
              <label key={ev} className="flex items-center gap-1.5 rounded-md border border-line-2 px-2 py-1 text-xs text-[#CCCCCC]">
                <input type="checkbox" checked={events.includes(ev)} onChange={(e) => setEvents(e.target.checked ? [...events, ev] : events.filter((x) => x !== ev))} data-testid={`webhook-event-${ev}`} />{ev}
              </label>
            ))}
          </div>
          <Button type="submit" disabled={!events.length} data-testid="webhook-create">Cadastrar webhook</Button>
        </form>
      </Panel>
      {hooks.data?.map((w) => (
        <Panel key={w.id} data-testid={`webhook-card-${w.id}`}>
          <div className="flex flex-wrap items-center gap-2">
            <p className="min-w-0 flex-1 truncate font-mono text-sm text-white">{w.url}</p>
            <label className="flex items-center gap-1.5 text-xs text-dim"><input type="checkbox" checked={w.active} onChange={() => toggle.mutate(w)} data-testid={`webhook-active-${w.id}`} /> Ativo</label>
            <Button size="sm" variant="outline" onClick={() => test.mutate(w.id)} data-testid={`webhook-test-${w.id}`}><Send className="size-3.5" /> Testar</Button>
            <Button size="sm" variant="outline" onClick={() => setOpen(open === w.id ? null : w.id)} data-testid={`webhook-history-${w.id}`}>Entregas</Button>
            <Button size="sm" variant="outline" onClick={() => confirm("Excluir webhook?") && del.mutate(w.id)} aria-label="Excluir"><Trash2 className="size-3.5" /></Button>
          </div>
          <p className="mt-1 text-xs text-dim">{w.events.join(" · ")}</p>
          {fresh?.id === w.id && fresh.secret ? (
            <p className="mt-2 break-all rounded bg-page p-2 font-mono text-xs text-amber-200" data-testid={`webhook-secret-value-${w.id}`}>Copie agora, ele não será exibido novamente: {fresh.secret}</p>
          ) : (
            <p className="mt-2 font-mono text-xs text-dim" data-testid={`webhook-secret-hint-${w.id}`}>Segredo de assinatura: {w.secret_hint ?? "oculto"}</p>
          )}
          {open === w.id && <Deliveries id={w.id} />}
        </Panel>
      ))}
      <Panel>
        <p className="text-sm text-white">Validando a assinatura</p>
        <p className="mt-1 text-xs text-dim">Cada requisição traz <code>X-Xesma-Signature: t=TIMESTAMP,v1=HEX</code>. Calcule HMAC-SHA256 com o segredo sobre <code>TIMESTAMP + "." + corpo bruto</code> e compare com v1. Rejeite timestamps com mais de 5 minutos.</p>
      </Panel>
    </div>
  );
}

function Deliveries({ id }: { id: string }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["webhook-deliveries", id], queryFn: () => apiGet<Delivery[]>(`/email/webhooks/${id}/deliveries`), refetchInterval: 5000 });
  const resend = useMutation({ mutationFn: (did: string) => apiPost(`/email/webhooks/deliveries/${did}/resend`), onSuccess: () => { toast.success("Reenvio agendado"); qc.invalidateQueries({ queryKey: ["webhook-deliveries", id] }); } });
  return (
    <ul className="mt-3 divide-y divide-line text-xs" data-testid={`webhook-deliveries-${id}`}>
      {q.data?.map((d) => (
        <li key={d.id} className="flex items-center gap-3 py-1.5">
          <span className={d.status === "delivered" ? "text-emerald" : d.status === "failed" ? "text-red-400" : "text-amber-300"}>{d.status}</span>
          <span className="text-white">{d.event}</span>
          <span className="text-dim">{new Date(d.created_at).toLocaleString()} · tentativas {d.attempts} · {d.response_code ?? "—"} {d.error ?? ""}</span>
          <span className="flex-1" />
          {d.status !== "delivered" && <Button size="sm" variant="outline" onClick={() => resend.mutate(d.id)} data-testid={`delivery-resend-${d.id}`}><RotateCcw className="size-3" /> Reenviar</Button>}
        </li>
      ))}
      {!q.data?.length && <li className="py-2 text-dim">Nenhuma entrega ainda</li>}
    </ul>
  );
}
