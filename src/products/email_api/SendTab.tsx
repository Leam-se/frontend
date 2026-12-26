import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, Panel, fieldCls } from "@/components/common/ui";
import { apiGet, apiPost } from "@/lib/api";
import { errorMessage } from "@/shared/SubscriptionContext";
import { cn } from "@/lib/utils";
import { STATUS_COLOR, type EmailDomain, type EmailLog, type LogsPage } from "./types";
import { LogDetail } from "./LogsTab";

export function SendTab() {
  const qc = useQueryClient();
  const domains = useQuery({ queryKey: ["email-domains"], queryFn: () => apiGet<EmailDomain[]>("/email/domains") });
  const recent = useQuery({ queryKey: ["email-logs", "recent"], queryFn: () => apiGet<LogsPage>("/email/logs?days=30"), refetchInterval: 5000 });
  const verified = (domains.data ?? []).filter((d) => d.status === "verified");
  const [f, setF] = useState({ local: "contato", domain: "", name: "", to: "", subject: "", html: "<p>Olá!</p>" });
  const [detail, setDetail] = useState<EmailLog | null>(null);
  const dom = f.domain || verified[0]?.name || "";
  const send = useMutation({
    mutationFn: () => apiPost<EmailLog>("/email/send", {
      from: f.name ? `${f.name} <${f.local}@${dom}>` : `${f.local}@${dom}`,
      to: f.to.split(/[,;\s]+/).filter(Boolean), subject: f.subject, html: f.html,
    } as never),
    onSuccess: (e) => { toast.success(e.status === "queued" ? "E-mail na fila de envio" : `Status: ${e.status}`); qc.invalidateQueries({ queryKey: ["email-logs"] }); },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Panel>
        <h2 className="mb-3 font-heading font-semibold text-white">Novo envio</h2>
        {verified.length === 0 ? (
          <EmptyState title="Nenhum domínio verificado" text="Adicione um domínio em Domains e configure o DNS para liberar o envio." />
        ) : (
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); send.mutate(); }}>
            <div className="grid gap-2 sm:grid-cols-[1fr_auto_1fr]">
              <input className={fieldCls} value={f.local} onChange={(e) => setF({ ...f, local: e.target.value })} aria-label="Remetente" data-testid="send-from-local" />
              <span className="self-center text-dim">@</span>
              <select className={fieldCls} value={dom} onChange={(e) => setF({ ...f, domain: e.target.value })} data-testid="send-from-domain">
                {verified.map((d) => <option key={d.id}>{d.name}</option>)}
              </select>
            </div>
            <input className={fieldCls} placeholder="Nome do remetente (opcional)" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
            <input className={fieldCls} placeholder="Destinatários (separe por vírgula, até 50)" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} required data-testid="send-to" />
            <input className={fieldCls} placeholder="Assunto" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} required data-testid="send-subject" />
            <textarea rows={7} className={cn(fieldCls, "h-auto py-2 font-mono text-xs")} value={f.html} onChange={(e) => setF({ ...f, html: e.target.value })} aria-label="Conteúdo HTML" data-testid="send-html" />
            <Button type="submit" disabled={send.isPending} data-testid="send-submit"><Send className="size-4" /> Enviar</Button>
          </form>
        )}
      </Panel>
      <Panel>
        <h2 className="mb-3 font-heading font-semibold text-white">Envios recentes</h2>
        <ul className="divide-y divide-line" data-testid="send-recent">
          {(recent.data?.items ?? []).slice(0, 12).map((e) => (
            <li key={e.id}>
              <button className="flex w-full items-center gap-3 py-2 text-left" onClick={() => setDetail(e)} data-testid={`send-recent-${e.id}`}>
                <span className="size-2 shrink-0 rounded-full" style={{ background: STATUS_COLOR[e.status] }} />
                <span className="min-w-0 flex-1"><span className="block truncate text-sm text-white">{e.subject}</span><span className="block truncate text-xs text-dim">{e.to.join(", ")}</span></span>
                <span className="text-xs text-dim">{e.status}</span>
              </button>
            </li>
          ))}
          {!recent.data?.items.length && <li className="py-6 text-center text-sm text-dim">Nenhum envio ainda</li>}
        </ul>
      </Panel>
      {detail && <LogDetail id={detail.id} onClose={() => setDetail(null)} />}
    </div>
  );
}
