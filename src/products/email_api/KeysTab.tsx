import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel, fieldCls } from "@/components/common/ui";
import { apiDelete, apiGet, apiPost } from "@/lib/api";
import { errorMessage } from "@/shared/SubscriptionContext";
import type { ApiKey, EmailDomain } from "./types";

export function KeysTab() {
  const qc = useQueryClient();
  const keys = useQuery({ queryKey: ["email-keys"], queryFn: () => apiGet<ApiKey[]>("/email/keys") });
  const domains = useQuery({ queryKey: ["email-domains"], queryFn: () => apiGet<EmailDomain[]>("/email/domains") });
  const [f, setF] = useState({ name: "", permission: "sending", domain_id: "" });
  const [created, setCreated] = useState<string | null>(null);
  const create = useMutation({
    mutationFn: () => apiPost<ApiKey>("/email/keys", { ...f, domain_id: f.domain_id || null } as never),
    onSuccess: (k) => { setCreated(k.key ?? null); setF({ ...f, name: "" }); qc.invalidateQueries({ queryKey: ["email-keys"] }); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const revoke = useMutation({ mutationFn: (id: string) => apiDelete(`/email/keys/${id}`), onSuccess: () => { qc.invalidateQueries({ queryKey: ["email-keys"] }); toast.success("Chave revogada imediatamente"); } });
  return (
    <div className="space-y-4">
      <Panel>
        <form className="grid gap-2 sm:grid-cols-[1fr_170px_200px_auto]" onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
          <input className={fieldCls} placeholder="Nome da chave (ex.: Produção)" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required data-testid="key-name" />
          <select className={fieldCls} value={f.permission} onChange={(e) => setF({ ...f, permission: e.target.value })} data-testid="key-permission">
            <option value="sending">Somente envio</option><option value="full">Acesso total</option>
          </select>
          <select className={fieldCls} value={f.domain_id} onChange={(e) => setF({ ...f, domain_id: e.target.value })} data-testid="key-domain">
            <option value="">Todos os domínios</option>{domains.data?.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <Button type="submit" data-testid="key-create"><KeyRound className="size-4" /> Criar</Button>
        </form>
        {created && (
          <div className="mt-3 rounded-lg border border-amber-400/40 bg-amber-400/10 p-3 text-sm" data-testid="key-created-box">
            <p className="mb-2 text-amber-200">Copie agora: por segurança, esta chave não será exibida novamente.</p>
            <div className="flex gap-2">
              <input readOnly value={created} className={`${fieldCls} font-mono text-xs`} data-testid="key-created-value" />
              <Button variant="outline" onClick={() => navigator.clipboard?.writeText(created).then(() => toast.success("Chave copiada"))} data-testid="key-copy"><Copy className="size-4" /></Button>
            </div>
          </div>
        )}
      </Panel>
      <Panel>
        <table className="w-full text-left text-sm" data-testid="keys-table">
          <thead className="text-xs uppercase text-dim"><tr><th className="py-1">Nome</th><th>Chave</th><th>Permissão</th><th>Criada</th><th>Último uso</th><th /></tr></thead>
          <tbody className="divide-y divide-line">
            {keys.data?.map((k) => (
              <tr key={k.id} className={k.revoked ? "opacity-50" : ""}>
                <td className="py-2 text-white">{k.name}</td><td className="font-mono text-xs text-dim">{k.prefix}…</td>
                <td className="text-dim">{k.permission === "full" ? "Acesso total" : "Somente envio"}</td>
                <td className="text-dim">{new Date(k.created_at).toLocaleDateString()}</td>
                <td className="text-dim">{k.last_used_at ? new Date(k.last_used_at).toLocaleString() : "Nunca"}</td>
                <td className="text-right">{k.revoked ? <span className="text-xs text-red-400">Revogada</span> : <Button size="sm" variant="outline" onClick={() => confirm("Revogar esta chave agora?") && revoke.mutate(k.id)} data-testid={`key-revoke-${k.id}`}>Revogar</Button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
