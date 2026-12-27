import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Panel, fieldCls } from "@/components/common/ui";
import { apiGet, apiPost } from "@/lib/api";
import { errorMessage } from "@/shared/SubscriptionContext";

interface SmtpSettings {
  host: string; port: number; tls: boolean; ssl: boolean; username: string; sender: string; domain: string;
}

export function SmtpTab() {
  const qc = useQueryClient();
  const saved = useQuery({ queryKey: ["smtp-settings"], queryFn: () => apiGet<SmtpSettings | null>("/email-api/smtp") });
  const [f, setF] = useState<SmtpSettings>({ host: "", port: 587, tls: true, ssl: false, username: "", sender: "", domain: "" });
  const [password, setPassword] = useState("");
  useEffect(() => {
    if (saved.data) setF(saved.data);
  }, [saved.data]);
  const save = useMutation({
    mutationFn: () => apiPost("/email-api/smtp", { ...f, password }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["smtp-settings"] }); toast.success("Configuração SMTP salva"); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const test = useMutation({
    mutationFn: () => apiPost("/email-api/smtp/test", {}),
    onSuccess: (r: unknown) => toast.success((r as { message?: string }).message ?? "E-mail de teste aceito"),
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <div className="space-y-4">
      <Panel>
        <p className="mb-3 text-sm text-dim">Esta configuração permite testar a conexão da conta; ela não substitui o servidor Postal usado para os envios do Email API.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <input className={fieldCls} placeholder="Host SMTP" value={f.host} onChange={e => setF({ ...f, host: e.target.value })} />
          <input className={fieldCls} type="number" placeholder="Porta" value={f.port} onChange={e => setF({ ...f, port: Number(e.target.value) })} />
          <input className={fieldCls} placeholder="Usuário" value={f.username} onChange={e => setF({ ...f, username: e.target.value })} />
          <input className={fieldCls} type="password" placeholder="Senha SMTP" value={password} onChange={e => setPassword(e.target.value)} />
          <input className={fieldCls} placeholder="Remetente" value={f.sender} onChange={e => setF({ ...f, sender: e.target.value })} />
          <input className={fieldCls} placeholder="Domínio" value={f.domain} onChange={e => setF({ ...f, domain: e.target.value })} />
        </div>
        <div className="mt-3 flex flex-wrap gap-4 text-sm text-dim">
          <label className="flex gap-2"><input type="checkbox" checked={f.tls} onChange={e => setF({ ...f, tls: e.target.checked })} /> TLS/STARTTLS</label>
          <label className="flex gap-2"><input type="checkbox" checked={f.ssl} onChange={e => setF({ ...f, ssl: e.target.checked })} /> SSL direto</label>
        </div>
        <div className="mt-4 flex gap-2"><Button onClick={() => save.mutate()} disabled={save.isPending}>Salvar configuração</Button><Button variant="outline" onClick={() => test.mutate()} disabled={test.isPending}>Enviar E-mail de Teste</Button></div>
      </Panel>
    </div>
  );
}
