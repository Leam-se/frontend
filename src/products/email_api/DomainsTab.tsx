import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, Copy, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, Panel, fieldCls } from "@/components/common/ui";
import { apiDelete, apiGet, apiPost } from "@/lib/api";
import { errorMessage } from "@/shared/SubscriptionContext";
import { brl, type EmailDomain } from "./types";

const copy = (v: string) => navigator.clipboard?.writeText(v).then(() => toast.success("Copiado"), () => toast.error("Não foi possível copiar"));

export function DomainsTab() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["email-domains"], queryFn: () => apiGet<EmailDomain[]>("/email/domains") });
  const [name, setName] = useState("");
  const inv = () => qc.invalidateQueries({ queryKey: ["email-domains"] });
  const onErr = (e: unknown) => toast.error(errorMessage(e));
  const add = useMutation({ mutationFn: () => apiPost<EmailDomain>("/email/domains", { name: name.trim().toLowerCase() }), onSuccess: () => { setName(""); inv(); toast.success("Domínio cadastrado; aguardando configuração do administrador no Postal."); }, onError: onErr });
  const verify = useMutation({ mutationFn: (id: string) => apiPost<EmailDomain>(`/email/domains/${id}/verify`), onSuccess: (d) => { inv(); toast[d.status === "verified" ? "success" : "info"](d.status === "verified" ? "Domínio verificado! Envio liberado." : `Status: ${d.status}. A propagação do DNS pode levar algumas horas.`); }, onError: onErr });
  const del = useMutation({ mutationFn: (id: string) => apiDelete(`/email/domains/${id}`), onSuccess: () => { inv(); toast.success("Domínio removido"); }, onError: onErr });

  return (
    <div className="space-y-4">
      <Panel>
        <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
          <input className={fieldCls} placeholder="exemplo.com.br" value={name} onChange={(e) => setName(e.target.value)} required data-testid="domain-name-input" />
          <Button type="submit" disabled={add.isPending} data-testid="domain-add">Adicionar domínio</Button>
        </form>
        <p className="mt-2 text-xs text-dim">Após adicionar, o administrador cadastra o domínio no Postal e informa os registros DNS. O primeiro domínio é grátis; os demais custam R$ 0,010 por e-mail, faturados no fim do mês.</p>
      </Panel>
      {q.isPending && <Panel><p className="text-sm text-dim">Carregando domínios...</p></Panel>}
      {q.isError && <Panel><p className="text-sm text-red-400">Não foi possível carregar seus domínios. Tente atualizar a página.</p></Panel>}
      {q.isSuccess && q.data.length === 0 && <EmptyState title="Nenhum domínio" text="Adicione seu domínio para começar a enviar." />}
      {q.data?.map((d) => (
        <Panel key={d.id} data-testid={`domain-card-${d.name}`}>
          <div className="flex flex-wrap items-center gap-3">
            <p className="font-heading text-lg font-semibold text-white">{d.name}</p>
            <span className={`rounded px-2 py-0.5 text-xs ${d.status === "verified" ? "bg-emerald/15 text-emerald" : "bg-amber-400/15 text-amber-300"}`} data-testid={`domain-status-${d.name}`}>
              {d.status === "verified" ? "Verificado" : d.status === "pending_setup" ? "Aguardando administrador" : d.status === "pending_dns" ? "Aguardando DNS" : d.status}
            </span>
            <span className="rounded bg-line px-2 py-0.5 text-xs text-white">{d.free ? "Grátis" : "Pago por uso"}</span>
            <span className="text-xs text-dim">Este mês: {d.month_emails} e-mails · {brl(d.month_cost_brl_cents)}</span>
            <span className="flex-1" />
            <Button size="sm" variant="outline" disabled={verify.isPending} onClick={() => verify.mutate(d.id)} data-testid={`domain-verify-${d.name}`}><RefreshCw className="size-3.5" /> Verificar DNS</Button>
            <Button size="sm" variant="outline" onClick={() => confirm(`Remover ${d.name} do Email API? O domínio também deverá ser removido manualmente no Postal.`) && del.mutate(d.id)} aria-label="Remover domínio" data-testid={`domain-delete-${d.name}`}><Trash2 className="size-3.5" /></Button>
          </div>
          {d.status === "pending_setup" && <p className="mt-3 text-xs text-dim">O administrador precisa cadastrar este domínio no Postal e publicar os registros DNS aqui.</p>}
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="uppercase text-dim"><tr><th className="py-1">Registro</th><th>Tipo</th><th>Nome</th><th>Valor</th><th>Status</th></tr></thead>
              <tbody className="divide-y divide-line font-mono">
                {d.records.map((r, i) => (
                  <tr key={i}>
                    <td className="py-1.5 font-sans text-white">{r.record}</td><td>{r.type}</td>
                    <td><button className="inline-flex items-center gap-1 hover:text-white" onClick={() => copy(r.name)}>{r.name} <Copy className="size-3" /></button></td>
                    <td className="max-w-[320px]"><button className="inline-flex max-w-full items-center gap-1 truncate hover:text-white" onClick={() => copy(r.value)} title={r.value}><span className="truncate">{r.priority ? `${r.priority} ` : ""}{r.value}</span> <Copy className="size-3 shrink-0" /></button></td>
                    <td className={r.status === "verified" ? "text-emerald" : "text-amber-300"}>{r.status}</td>
                  </tr>
                ))}
                <tr>
                  <td className="py-1.5 font-sans text-white">DMARC</td><td>TXT</td>
                  <td><button className="inline-flex items-center gap-1 hover:text-white" onClick={() => copy(`_dmarc.${d.name}`)}>_dmarc <Copy className="size-3" /></button></td>
                  <td><button className="inline-flex items-center gap-1 hover:text-white" onClick={() => copy(`v=DMARC1; p=none; rua=mailto:dmarc@${d.name}`)}>{d.dmarc ?? `v=DMARC1; p=none; rua=mailto:dmarc@${d.name}`} <Copy className="size-3" /></button></td>
                  <td className={d.dmarc ? "text-emerald" : "text-amber-300"}>{d.dmarc ? "verified" : "recomendado"}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-sm text-[#CCCCCC]">
            <span className="text-xs text-dim">Rastreamento de aberturas e cliques é configurado pelo administrador no Postal.</span>
            {d.status === "verified" && <span className="flex items-center gap-1 text-emerald"><CheckCircle2 className="size-4" /> SPF e DKIM autenticados</span>}
          </div>
        </Panel>
      ))}
    </div>
  );
}
