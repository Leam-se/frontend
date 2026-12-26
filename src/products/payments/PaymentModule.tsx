import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy, KeyRound, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, Panel, StatCard, fieldCls } from "@/components/common/ui";
import { apiDelete, apiGet, apiPost } from "@/lib/api";
import { errorMessage } from "@/shared/SubscriptionContext";

interface PaymentKey { id: string; name: string; environment: string; type: string; masked: string; revoked: boolean; created_at: string }
interface Payment { id: string; amount: number; method: string; status: string; environment: string; created_at: string }

export default function PaymentModule({ tab }: { tab: string }) {
  const qc = useQueryClient();
  const [environment, setEnvironment] = useState<"test" | "live">("test");
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const keys = useQuery({ queryKey: ["xsm-keys", environment], queryFn: () => apiGet<PaymentKey[]>(`/xsm/keys?environment=${environment}`) });
  const payments = useQuery({ queryKey: ["xsm-payments", environment], queryFn: () => apiGet<{ total: number; items: Payment[] }>(`/xsm/payments?environment=${environment}&page_size=100`) });
  const usage = useQuery({ queryKey: ["xsm-usage", environment], queryFn: () => apiGet<{ transactions: number; amount_due: number }>(`/xsm/usage?environment=${environment}`), refetchInterval: 5000 });
  const ledger = useQuery({ queryKey: ["xsm-ledger", environment], queryFn: () => apiGet<{ available: number; blocked: number; settled: number; items: unknown[] }>(`/xsm/ledger?environment=${environment}`) });
  const createKey = useMutation({
    mutationFn: (type: "public" | "secret") => apiPost<PaymentKey & { key: string }>("/xsm/keys", { type, environment, name: type === "public" ? "Checkout" : "Backend" }),
    onSuccess: (r) => { qc.invalidateQueries({ queryKey: ["xsm-keys", environment] }); setCreatedKey(r.key); toast.success("Chave criada. Copie e guarde em local seguro."); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const revoke = useMutation({ mutationFn: (id: string) => apiDelete(`/xsm/keys/${id}`), onSuccess: () => { qc.invalidateQueries({ queryKey: ["xsm-keys", environment] }); toast.success("Chave revogada"); } });
  const createPayment = useMutation({
    mutationFn: (body: { amount: number; method: string }) => apiPost<Payment>("/xsm/payments", { ...body, environment, currency: "BRL" }),
    onSuccess: () => { qc.invalidateQueries(); toast.success("Pagamento processado"); },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const envSelector = (
    <div className="flex rounded-lg border border-line p-1" data-testid="xsm-env-selector">
      <button onClick={() => setEnvironment("test")} className={`rounded px-3 py-1.5 text-xs ${environment === "test" ? "bg-emerald text-[#0D1117]" : "text-dim"}`}>Sandbox (Teste)</button>
      <button onClick={() => setEnvironment("live")} className={`rounded px-3 py-1.5 text-xs ${environment === "live" ? "bg-emerald text-[#0D1117]" : "text-dim"}`}>Produção</button>
    </div>
  );

  if (tab === "chaves") return <>
    <PageHeader title="Chaves API" subtitle="Use a chave secreta no backend. A chave pública não autentica as operações do SDK." actions={envSelector} />
    <div className="mb-4 flex gap-2">
      <Button onClick={() => createKey.mutate("public")} disabled={createKey.isPending}><KeyRound className="size-4" /> Criar chave pública</Button>
      <Button variant="outline" onClick={() => createKey.mutate("secret")} disabled={createKey.isPending}><KeyRound className="size-4" /> Criar chave secreta</Button>
    </div>
    {createdKey && <Panel className="mb-4 border-amber-400/40">
      <p className="text-sm text-amber-200">Copie agora; a chave completa não será exibida novamente.</p>
      <p className="mt-2 break-all font-mono text-xs text-white">{createdKey}</p>
      <Button className="mt-3" variant="outline" onClick={() => {
        if (!navigator.clipboard) return toast.error("A cópia não está disponível neste navegador.");
        void navigator.clipboard.writeText(createdKey).then(() => toast.success("Chave copiada")).catch((e: unknown) => toast.error(errorMessage(e)));
      }}><Copy className="size-4" /> Copiar</Button>
    </Panel>}
    <Panel>{!keys.data?.length ? <EmptyState title="Nenhuma chave" text="Crie uma chave para este ambiente." /> : <div className="divide-y divide-line">{keys.data.map(k => <div key={k.id} className="flex items-center gap-3 py-3"><div className="min-w-0 flex-1"><p className="font-mono text-sm text-white">{k.masked}</p><p className="text-xs text-dim">{k.type} · criada em {new Date(k.created_at).toLocaleString()} · {k.revoked ? "revogada" : "ativa"}</p></div>{!k.revoked && <Button size="sm" variant="outline" onClick={() => revoke.mutate(k.id)}>Revogar</Button>}</div>)}</div>}</Panel>
  </>;
  if (tab === "transacoes") return (
    <>
      <PageHeader title="Transações" subtitle="Filtre pagamentos por ambiente e status." actions={envSelector} />
      <Panel>
        <div className="divide-y divide-line">
          {payments.data?.items.map(p => (
            <div key={p.id} className="grid gap-2 py-3 text-sm sm:grid-cols-5">
              <span className="font-mono text-white">{p.id}</span>
              <span>{p.method.toUpperCase()}</span>
              <span>R$ {p.amount.toFixed(2)}</span>
              <span className={p.status === "paid" ? "text-emerald" : p.status === "failed" ? "text-red-400" : "text-amber-300"}>{p.status}</span>
              <span className="text-dim">{new Date(p.created_at).toLocaleString()}</span>
            </div>
          ))}
        </div>
        {!payments.data?.items.length && <EmptyState title="Nenhuma transação" text="Crie uma cobrança no Checkout." />}
      </Panel>
    </>
  );
  if (tab === "ledger") return <><PageHeader title="Ledger contábil" subtitle="Partidas dobradas e saldos por ambiente." actions={envSelector} /><div className="grid gap-3 sm:grid-cols-3"><StatCard label="Disponível" value={`R$ ${ledger.data?.available.toFixed(2) ?? "0,00"}`} /><StatCard label="Bloqueado" value={`R$ ${(ledger.data?.blocked ?? 0).toFixed(2)}`} /><StatCard label="Liquidado" value={`R$ ${(ledger.data?.settled ?? 0).toFixed(2)}`} /></div><Panel className="mt-4"><p className="text-sm text-dim">{ledger.data?.items.length ?? 0} lançamentos no extrato.</p></Panel></>;
  if (tab === "checkout") return <CheckoutTab environment={environment} envSelector={envSelector} onCreate={(v) => createPayment.mutate(v)} busy={createPayment.isPending} />;
  if (tab === "webhooks") return <WebhookTab environment={environment} envSelector={envSelector} />;
  if (tab === "docs") return <><PageHeader title="Documentação" subtitle="API de pagamentos Xesma." actions={envSelector} /><Panel><pre className="overflow-x-auto text-xs text-cyan">{`POST /api/xsm/payments\nAuthorization: Bearer xsm_sec_${environment}_...\n{"environment":"${environment}","method":"pix","amount":99.90,"currency":"BRL"}`}</pre></Panel></>;
  return <><PageHeader title="Xesma Pagamento" subtitle="Orquestrador multi-adquirente · cobrado por transação, sem mensalidade." actions={envSelector} /><div className="grid gap-3 sm:grid-cols-3"><StatCard label="Transações aprovadas" value={usage.data?.transactions ?? 0} hint={environment === "test" ? "Sandbox" : "Produção"} /><StatCard label="Consumo" value={`R$ ${(usage.data?.amount_due ?? 0).toFixed(2)}`} hint="1,99% + R$ 0,39 por aprovação" /><StatCard label="Modelo" value="Pay-as-you-go" hint="Sem planos ou mensalidade" /></div></>;
}

function CheckoutTab({ environment, envSelector, onCreate, busy }: { environment: string; envSelector: React.ReactNode; onCreate: (v: { amount: number; method: string }) => void; busy: boolean }) {
  const [amount, setAmount] = useState("99.90");
  const [method, setMethod] = useState("pix");
  return <><PageHeader title="Checkout" subtitle="Crie uma cobrança PIX, cartão ou boleto." actions={envSelector} /><Panel><div className="grid gap-3 sm:grid-cols-3"><input className={fieldCls} value={amount} onChange={e => setAmount(e.target.value)} aria-label="Valor" /><select className={fieldCls} value={method} onChange={e => setMethod(e.target.value)}><option value="pix">PIX</option><option value="card">Cartão</option><option value="boleto">Boleto</option></select><Button disabled={busy} onClick={() => onCreate({ amount: Number(amount), method })}><Plus className="size-4" /> Criar pagamento</Button></div><p className="mt-3 text-xs text-dim">Ambiente: {environment === "test" ? "Sandbox" : "Produção"}</p></Panel></>;
}

function WebhookTab({ environment, envSelector }: { environment: string; envSelector: React.ReactNode }) {
  const qc = useQueryClient();
  const rows = useQuery({ queryKey: ["xsm-webhooks", environment], queryFn: () => apiGet<{ id: string; url: string; events: string[] }[]>(`/xsm/webhooks?environment=${environment}`) });
  const [url, setUrl] = useState("");
  const save = useMutation({ mutationFn: () => apiPost("/xsm/webhooks", { url, environment, events: ["payment.created", "payment.paid", "payment.failed", "payment.refunded", "ledger.settled"] }), onSuccess: () => { setUrl(""); qc.invalidateQueries({ queryKey: ["xsm-webhooks", environment] }); toast.success("Webhook configurado"); }, onError: e => toast.error(errorMessage(e)) });
  return <><PageHeader title="Webhooks" subtitle="Eventos assinados com HMAC." actions={envSelector} /><Panel><div className="flex gap-2"><input className={fieldCls} value={url} onChange={e => setUrl(e.target.value)} placeholder="https://seu-dominio.com/webhooks/xesma" /><Button onClick={() => save.mutate()}><Plus className="size-4" /> Adicionar</Button></div><div className="mt-4 divide-y divide-line">{rows.data?.map(r => <div key={r.id} className="py-3 text-sm"><p className="text-white">{r.url}</p><p className="text-xs text-dim">{r.events.join(", ")}</p></div>)}</div></Panel></>;
}
