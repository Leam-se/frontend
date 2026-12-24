import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Panel, fieldCls } from "@/components/common/ui";
import { apiGet } from "@/lib/api";
import { STATUS_COLOR, type EmailDomain, type EmailLog, type LogsPage } from "./types";

export function LogDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const q = useQuery({ queryKey: ["email-log", id], queryFn: () => apiGet<EmailLog>(`/email/logs/${id}`), refetchInterval: 4000 });
  const e = q.data;
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-line bg-panel sm:max-w-2xl" data-testid="log-detail">
        <DialogHeader><DialogTitle className="text-white">Detalhes do envio</DialogTitle></DialogHeader>
        {e && (
          <div className="space-y-3 text-sm">
            <dl className="grid grid-cols-[120px_1fr] gap-x-3 gap-y-1">
              {([["ID", e.id], ["Status", e.status], ["Remetente", e.from], ["Destinatários", e.to.join(", ")], ["Assunto", e.subject], ["Domínio", e.domain],
                ["Data", new Date(e.created_at).toLocaleString()], ["Origem", e.source], ["Tentativas", String(e.attempts)], ["Código", String(e.response_code ?? "—")],
                ["ID no provedor", e.provider_id ?? "—"], ["Erro", e.error ?? "—"], ["Aberto / clique", `${e.opened ? "sim" : "não"} / ${e.clicked ? "sim" : "não"}`]] as const).map(([k, v]) => (
                <div key={k} className="contents"><dt className="text-dim">{k}</dt><dd className="break-all text-white" data-testid={`log-field-${k}`}>{v}</dd></div>
              ))}
            </dl>
            {!!e.skipped?.length && <p className="text-xs text-amber-300">Suprimidos (bounce/reclamação anterior): {e.skipped.join(", ")}</p>}
            <div>
              <p className="mb-1 text-xs uppercase tracking-wider text-dim">Linha do tempo</p>
              <ol className="space-y-1">{e.events?.map((ev, i) => <li key={i} className="text-xs"><b className="text-white">{ev.type}</b> <span className="text-dim">{new Date(ev.at).toLocaleString()} · {ev.detail}</span></li>)}</ol>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function LogsTab() {
  const [f, setF] = useState({ q: "", status: "", domain: "", days: 30, page: 1 });
  const [open, setOpen] = useState<string | null>(null);
  const domains = useQuery({ queryKey: ["email-domains"], queryFn: () => apiGet<EmailDomain[]>("/email/domains") });
  const qs = new URLSearchParams({ q: f.q, status: f.status, domain: f.domain, days: String(f.days), page: String(f.page) }).toString();
  const logs = useQuery({ queryKey: ["email-logs", qs], queryFn: () => apiGet<LogsPage>(`/email/logs?${qs}`), refetchInterval: 8000 });
  const pages = Math.max(1, Math.ceil((logs.data?.total ?? 0) / 25));
  return (
    <Panel>
      <div className="mb-3 grid gap-2 sm:grid-cols-[1fr_150px_170px_130px]">
        <input className={fieldCls} placeholder="Buscar por ID, assunto, remetente ou destinatário" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value, page: 1 })} data-testid="logs-search" />
        <select className={fieldCls} value={f.status} onChange={(e) => setF({ ...f, status: e.target.value, page: 1 })} data-testid="logs-status">
          <option value="">Todos os status</option>{Object.keys(STATUS_COLOR).map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className={fieldCls} value={f.domain} onChange={(e) => setF({ ...f, domain: e.target.value, page: 1 })} data-testid="logs-domain">
          <option value="">Todos os domínios</option>{domains.data?.map((d) => <option key={d.id}>{d.name}</option>)}
        </select>
        <select className={fieldCls} value={f.days} onChange={(e) => setF({ ...f, days: Number(e.target.value), page: 1 })}>
          {[1, 7, 30, 90, 365].map((d) => <option key={d} value={d}>Últimos {d} dias</option>)}
        </select>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm" data-testid="logs-table">
          <thead className="text-xs uppercase text-dim"><tr><th className="py-2">Status</th><th>Assunto</th><th>Remetente</th><th>Destinatário</th><th>Domínio</th><th>Data</th><th>Código</th></tr></thead>
          <tbody className="divide-y divide-line">
            {logs.data?.items.map((e) => (
              <tr key={e.id} className="cursor-pointer hover:bg-line/40" onClick={() => setOpen(e.id)} data-testid={`logs-row-${e.id}`}>
                <td className="py-2"><span className="inline-flex items-center gap-1.5 text-xs"><span className="size-2 rounded-full" style={{ background: STATUS_COLOR[e.status] }} />{e.status}</span></td>
                <td className="max-w-[200px] truncate text-white">{e.subject}</td><td className="max-w-[160px] truncate text-dim">{e.from}</td>
                <td className="max-w-[160px] truncate text-dim">{e.to.join(", ")}</td><td className="text-dim">{e.domain}</td>
                <td className="whitespace-nowrap text-dim">{new Date(e.created_at).toLocaleString()}</td><td className="text-dim">{e.response_code ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!logs.data?.items.length && <p className="py-8 text-center text-sm text-dim">Nenhum envio encontrado</p>}
      </div>
      <div className="mt-3 flex items-center justify-between text-xs text-dim">
        <span>{logs.data?.total ?? 0} envios</span>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" disabled={f.page <= 1} onClick={() => setF({ ...f, page: f.page - 1 })}>Anterior</Button>
          <span className="self-center">{f.page}/{pages}</span>
          <Button size="sm" variant="outline" disabled={f.page >= pages} onClick={() => setF({ ...f, page: f.page + 1 })}>Próxima</Button>
        </div>
      </div>
      {open && <LogDetail id={open} onClose={() => setOpen(null)} />}
    </Panel>
  );
}
