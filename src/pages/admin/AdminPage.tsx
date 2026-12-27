import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthMe } from "@/shared/auth";
import { toast } from "sonner";
import { Ban, CheckCircle2, ChevronDown, LogOut, Plus, ShieldCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Panel, StatCard, fieldCls } from "@/components/common/ui";
import { apiGet, apiPost, apiPut } from "@/lib/api";
import { endSession } from "@/lib/session";
import { errorMessage } from "@/shared/SubscriptionContext";
import { BRAND, PRODUCTS, type ProductId } from "@/constants/products";
import type { PlanOut } from "@/shared/types";

interface AdminUser { user_id: string; email: string; full_name: string; company_name: string; country: string; doc_type: string; doc_masked: string; blocked: boolean; created_at: string; products: { product: string; plan_id: string; interval: string; source: string; expires_at: string | null }[] }
interface Overview { users: number; active: number; blocked: number; paying: number; by_product: Record<string, number>; email_domains: number; emails_month: number }
interface ProviderStatus { api_key: boolean; webhook: boolean; webhook_url: string | null }
interface GoogleOAuthStatus { configured: boolean; client_id: string; source: "database" | "environment" | null; redirect_uri: string }

export default function AdminPage() {
  return (
    <>
      <AdminAuth />
    </>
  );
}

function AdminGate() {
  const check = useQuery({ queryKey: ["admin-check"], queryFn: () => apiGet<{ is_admin: boolean }>("/admin/check") });
  if (!check.data) return <div className="grid min-h-dvh place-items-center bg-page"><img src={BRAND.logo} alt="Carregando" className="size-12 animate-pulse" /></div>;
  if (!check.data.is_admin) return <Navigate to="/app" replace />;
  return <Admin />;
}

function Admin() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [grantFor, setGrantFor] = useState<AdminUser | null>(null);
  const [creating, setCreating] = useState(false);
  const ov = useQuery({ queryKey: ["admin-overview"], queryFn: () => apiGet<Overview>("/admin/overview") }).data;
  const users = useQuery({ queryKey: ["admin-users", q, status], queryFn: () => apiGet<AdminUser[]>(`/admin/users?q=${encodeURIComponent(q)}&status=${status}`) });
  const prov = useQuery({ queryKey: ["admin-provider"], queryFn: () => apiGet<ProviderStatus>("/admin/email-provider") });
  const inv = () => { qc.invalidateQueries({ queryKey: ["admin-users"] }); qc.invalidateQueries({ queryKey: ["admin-overview"] }); };
  const onErr = (e: unknown) => toast.error(errorMessage(e));
  const setActive = useMutation({ mutationFn: (v: { id: string; active: boolean }) => apiPost(`/admin/users/${v.id}/status`, { active: v.active }), onSuccess: (_, v) => { inv(); toast.success(v.active ? "Conta reativada" : "Conta suspensa"); }, onError: onErr });
  const revoke = useMutation({ mutationFn: (v: { id: string; product: string }) => apiPost(`/admin/users/${v.id}/revoke`, { product: v.product }), onSuccess: () => { inv(); toast.success("Plano removido"); }, onError: onErr });
  const hook = useMutation({ mutationFn: () => apiPost<{ url: string }>("/admin/email-provider/webhook"), onSuccess: (r) => { qc.invalidateQueries({ queryKey: ["admin-provider"] }); toast.success(`Webhook registrado: ${r.url}`); }, onError: onErr });

  return (
    <div className="min-h-dvh bg-page px-4 py-6 text-[#CCCCCC] sm:px-8" data-testid="admin-page">
      <header className="mb-6 flex items-center gap-3">
        <img src={BRAND.logo} alt="xesma" className="size-8" />
        <div className="flex-1"><h1 className="font-heading text-xl font-semibold text-white">Administração xesma</h1><p className="text-xs text-dim">Dono do software · não é contado como usuário</p></div>
        <Button variant="outline" onClick={() => endSession("/")} data-testid="admin-logout"><LogOut className="size-4" /> Sair</Button>
      </header>
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Usuários / empresas" value={ov?.users ?? "—"} testId="admin-stat-users" />
        <StatCard label="Ativos" value={ov?.active ?? "—"} color="#10B981" testId="admin-stat-active" />
        <StatCard label="Suspensos" value={ov?.blocked ?? "—"} color="#F87171" testId="admin-stat-blocked" />
        <StatCard label="Pagantes (Stripe)" value={ov?.paying ?? "—"} color="#FBBF24" testId="admin-stat-paying" />
      </div>
      <div className="mb-6 flex flex-wrap gap-2 text-xs">
        {ov && Object.entries(ov.by_product).map(([p, n]) => <span key={p} className="rounded bg-line px-2 py-1 text-white">{PRODUCTS[p as ProductId]?.name}: {n} ativos</span>)}
        {ov && <span className="rounded bg-line px-2 py-1 text-white">Email API: {ov.email_domains} domínios · {ov.emails_month} e-mails no mês</span>}
      </div>
      <GoogleOAuthPanel />
      <Panel className="mb-6">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <ShieldCheck className="size-4 text-cyan" /> Provedor de e-mail: chave {prov.data?.api_key ? "configurada" : "ausente"} · webhook de entregas {prov.data?.webhook ? `ativo (${prov.data.webhook_url ?? "env"})` : "não configurado"}
          <Button size="sm" variant="outline" className="ml-auto" onClick={() => hook.mutate()} disabled={hook.isPending} data-testid="admin-setup-webhook">Registrar webhook de entregas</Button>
        </div>
      </Panel>
      <Panel>
        <div className="mb-3 flex flex-wrap gap-2">
          <input className={`${fieldCls} max-w-xs`} placeholder="Buscar nome, empresa ou e-mail" value={q} onChange={(e) => setQ(e.target.value)} data-testid="admin-search" />
          <select className={`${fieldCls} w-40`} value={status} onChange={(e) => setStatus(e.target.value)} data-testid="admin-filter">
            <option value="">Todos</option><option value="active">Ativos</option><option value="blocked">Suspensos</option>
          </select>
          <Button className="ml-auto" onClick={() => setCreating(true)} data-testid="admin-create-user"><Plus className="size-4" /> Criar conta</Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm" data-testid="admin-users-table">
            <thead className="text-xs uppercase text-dim"><tr><th className="py-2">Usuário</th><th>Empresa</th><th>Documento</th><th>Planos ativos</th><th>Status</th><th /></tr></thead>
            <tbody className="divide-y divide-line">
              {users.data?.map((u) => (
                <tr key={u.user_id} data-testid={`admin-user-${u.user_id}`}>
                  <td className="py-2"><p className="text-white">{u.full_name}</p><p className="text-xs text-dim">{u.email}</p></td>
                  <td>{u.company_name}<p className="text-xs text-dim">{u.country}</p></td>
                  <td className="text-xs">{u.doc_type} {u.doc_masked}</td>
                  <td className="text-xs">{u.products.map((p) => (
                    <span key={p.product} className="mr-1 inline-flex items-center gap-1 rounded bg-line px-1.5 py-0.5 text-white">{PRODUCTS[p.product as ProductId]?.name} · {p.plan_id}
                      <button className="text-dim hover:text-red-400" onClick={() => confirm("Remover este plano?") && revoke.mutate({ id: u.user_id, product: p.product })} aria-label="Remover plano">×</button></span>
                  ))}{!u.products.length && <span className="text-dim">Link na Bio grátis</span>}</td>
                  <td>{u.blocked ? <span className="text-red-400">Suspenso</span> : <span className="text-emerald">Ativo</span>}</td>
                  <td className="space-x-1 whitespace-nowrap text-right">
                    <Button size="sm" variant="outline" onClick={() => setGrantFor(u)} data-testid={`admin-grant-${u.user_id}`}>Liberar plano</Button>
                    {u.blocked
                      ? <Button size="sm" variant="outline" onClick={() => setActive.mutate({ id: u.user_id, active: true })} data-testid={`admin-activate-${u.user_id}`}><CheckCircle2 className="size-3.5" /> Reativar</Button>
                      : <Button size="sm" variant="outline" onClick={() => confirm(`Suspender ${u.full_name}? O acesso é bloqueado na hora.`) && setActive.mutate({ id: u.user_id, active: false })} data-testid={`admin-suspend-${u.user_id}`}><Ban className="size-3.5" /> Dar baixa</Button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!users.data?.length && <p className="flex items-center justify-center gap-2 py-8 text-sm text-dim"><Users className="size-4" /> Nenhum usuário</p>}
        </div>
      </Panel>
      {grantFor && <GrantDialog user={grantFor} onClose={() => setGrantFor(null)} onDone={inv} />}
      {creating && <CreateDialog onClose={() => setCreating(false)} onDone={inv} />}
    </div>
  );
}

function GoogleOAuthPanel() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const config = useQuery({
    queryKey: ["admin-google-oauth"],
    queryFn: () => apiGet<GoogleOAuthStatus>("/admin/google-oauth"),
  });
  const save = useMutation({
    mutationFn: () => apiPut("/admin/google-oauth", {
      client_id: clientId.trim(),
      ...(clientSecret ? { client_secret: clientSecret } : {}),
    }),
    onSuccess: () => {
      setClientId("");
      setClientSecret("");
      qc.invalidateQueries({ queryKey: ["admin-google-oauth"] });
      qc.invalidateQueries({ queryKey: ["auth-config"] });
      toast.success("Configuração do Google salva");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <Panel className="mb-6">
      <div className="flex flex-wrap items-center gap-3">
        <ShieldCheck className="size-4 text-cyan" />
        <div className="min-w-0 flex-1">
          <p className="text-sm text-white">Login com Google</p>
          <p className="text-xs text-dim">
            {config.data?.configured ? "Configurado e disponível" : "Ainda não configurado"}
            {config.data?.source === "environment" ? " · gerenciado pelas variáveis do Render" : ""}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          data-testid="admin-google-config-toggle"
        >
          {open ? "Fechar" : "Configurar"} <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
        </Button>
      </div>
      {open && (
        <form
          className="mt-5 grid gap-4 border-t border-line pt-5"
          onSubmit={(event) => {
            event.preventDefault();
            save.mutate();
          }}
          data-testid="admin-google-config-form"
        >
          <p className="text-sm text-dim">
            Cole as credenciais OAuth 2.0 do tipo Aplicativo da Web criadas no Google Cloud. O Client Secret fica guardado no backend e nunca é exibido novamente.
          </p>
          <label className="grid gap-1.5 text-sm text-[#CCCCCC]">
            Client ID
            <input
              className={fieldCls}
              value={clientId || config.data?.client_id || ""}
              onChange={(event) => setClientId(event.target.value)}
              placeholder="...apps.googleusercontent.com"
              autoComplete="off"
              required
              data-testid="admin-google-client-id"
            />
          </label>
          <label className="grid gap-1.5 text-sm text-[#CCCCCC]">
            Client Secret
            <input
              className={fieldCls}
              type="password"
              value={clientSecret}
              onChange={(event) => setClientSecret(event.target.value)}
              placeholder={config.data?.configured ? "Já configurado — preencha somente para substituir" : "Client Secret do Google"}
              autoComplete="new-password"
              minLength={10}
              required={!config.data?.configured}
              data-testid="admin-google-client-secret"
            />
          </label>
          {config.data?.redirect_uri && (
            <div className="grid gap-1.5 text-sm">
              <span className="text-[#CCCCCC]">URI de redirecionamento autorizado</span>
              <code className="break-all rounded-md border border-line bg-page px-3 py-2 text-xs text-cyan" data-testid="admin-google-redirect-uri">
                {config.data.redirect_uri}
              </code>
              <span className="text-xs text-dim">Adicione esta URI em Google Cloud → APIs e serviços → Credenciais → URIs de redirecionamento autorizados.</span>
            </div>
          )}
          <div>
            <Button type="submit" disabled={save.isPending || config.isLoading} data-testid="admin-google-config-save">
              {save.isPending ? "Salvando..." : "Salvar configuração"}
            </Button>
          </div>
        </form>
      )}
    </Panel>
  );
}

function GrantDialog({ user, onClose, onDone }: { user: AdminUser; onClose: () => void; onDone: () => void }) {
  const plans = useQuery({ queryKey: ["plans"], queryFn: () => apiGet<PlanOut[]>("/payments/plans") });
  const [sel, setSel] = useState("");
  const grant = useMutation({
    mutationFn: () => { const [product, plan_id, interval] = sel.split("|"); return apiPost(`/admin/users/${user.user_id}/grant`, { product, plan_id, interval }); },
    onSuccess: () => { toast.success("Plano liberado"); onDone(); onClose(); }, onError: (e) => toast.error(errorMessage(e)),
  });
  const opts = (plans.data ?? []).flatMap((p) => [...new Set(p.prices.map((x) => x.interval))].map((iv) => ({ v: `${p.product}|${p.plan_id}|${iv}`, l: `${PRODUCTS[p.product as ProductId]?.name} — ${p.name} (${iv === "week" ? "semana" : iv === "month" ? "mês" : "ano"})` })));
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="border-line bg-panel" data-testid="admin-grant-dialog">
        <DialogHeader><DialogTitle className="text-white">Liberar plano para {user.full_name}</DialogTitle></DialogHeader>
        <select className={fieldCls} value={sel} onChange={(e) => setSel(e.target.value)} data-testid="admin-grant-select"><option value="">Escolha o plano</option>{opts.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}</select>
        <p className="text-xs text-dim">Liberado sem cobrança pelo período do plano.</p>
        <Button disabled={!sel || grant.isPending} onClick={() => grant.mutate()} data-testid="admin-grant-confirm">Liberar</Button>
      </DialogContent>
    </Dialog>
  );
}

const DOCS: Record<string, string[]> = { BR: ["CPF", "CNPJ"], AO: ["BI", "NIF"], PT: ["NIF", "CC"], US: ["SSN", "EIN"], OTHER: ["PASSPORT"] };

function CreateDialog({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState({ email: "", password: "", full_name: "", company_name: "", country: "BR", doc_type: "CPF", doc_number: "", passport_country: "" });
  const create = useMutation({ mutationFn: () => apiPost("/admin/users", f), onSuccess: () => { toast.success("Conta criada. O usuário já pode entrar com e-mail e senha."); onDone(); onClose(); }, onError: (e) => toast.error(errorMessage(e)) });
  const set = (k: keyof typeof f, v: string) => setF((s) => ({ ...s, [k]: v, ...(k === "country" ? { doc_type: DOCS[v][0] } : {}) }));
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="border-line bg-panel" data-testid="admin-create-dialog">
        <DialogHeader><DialogTitle className="text-white">Criar conta de usuário / empresa</DialogTitle></DialogHeader>
        <form className="grid gap-2" onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
          <input className={fieldCls} type="email" placeholder="E-mail" value={f.email} onChange={(e) => set("email", e.target.value)} required data-testid="admin-new-email" />
          <input className={fieldCls} type="password" placeholder="Senha (mín. 8 caracteres)" minLength={8} value={f.password} onChange={(e) => set("password", e.target.value)} required data-testid="admin-new-password" />
          <input className={fieldCls} placeholder="Nome completo" value={f.full_name} onChange={(e) => set("full_name", e.target.value)} required data-testid="admin-new-name" />
          <input className={fieldCls} placeholder="Empresa / marca" value={f.company_name} onChange={(e) => set("company_name", e.target.value)} required data-testid="admin-new-company" />
          <div className="grid grid-cols-2 gap-2">
            <select className={fieldCls} value={f.country} onChange={(e) => set("country", e.target.value)} data-testid="admin-new-country"><option value="BR">Brasil</option><option value="AO">Angola</option><option value="PT">Portugal</option><option value="US">EUA</option><option value="OTHER">Outro país</option></select>
            <select className={fieldCls} value={f.doc_type} onChange={(e) => set("doc_type", e.target.value)} data-testid="admin-new-doctype">{DOCS[f.country].map((d) => <option key={d}>{d}</option>)}</select>
          </div>
          <input className={fieldCls} placeholder="Número do documento" value={f.doc_number} onChange={(e) => set("doc_number", e.target.value)} required data-testid="admin-new-doc" />
          {f.country === "OTHER" && <input className={fieldCls} placeholder="País emissor do passaporte" value={f.passport_country} onChange={(e) => set("passport_country", e.target.value)} required />}
          <Button type="submit" disabled={create.isPending} data-testid="admin-new-submit">Criar conta</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AdminAuth() {
  const { loading, signedIn } = useAuthMe();
  if (loading) return null;
  return signedIn ? <AdminGate /> : <Navigate to="/login" replace />;
}
