import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AUTH_KEY, useAuthMe } from "@/shared/auth";
import { toast } from "sonner";
import { Ban, CheckCircle2, ChevronDown, CreditCard, LayoutDashboard, LogOut, Mail, Maximize2, Minimize2, Plus, ShieldCheck, UserCog, UserRound, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Panel, StatCard, fieldCls } from "@/components/common/ui";
import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/api";
import { endSession } from "@/lib/session";
import { errorMessage } from "@/shared/SubscriptionContext";
import { BRAND, PRODUCTS, type ProductId } from "@/constants/products";
import type { PlanOut } from "@/shared/types";

interface AdminUser { user_id: string; email: string; full_name: string; company_name: string; country: string; doc_type: string; doc_masked: string; blocked: boolean; created_at: string; products: { product: string; plan_id: string; interval: string; source: string; expires_at: string | null }[] }
interface Overview { users: number; active: number; blocked: number; paying: number; by_product: Record<string, number>; email_domains: number; emails_month: number }
interface PostalStatus { configured: boolean; base_url: string; test_from: string; tested_at: string | null; webhook_configured: boolean }
interface GoogleOAuthStatus { configured: boolean; client_id: string; source: "database" | "environment" | null; redirect_uri: string }
interface InstagramOAuthStatus { configured: boolean; app_id: string; config_id: string; source: "database" | "environment" | null; redirect_uri: string }
interface BillingSummary { paid: number; pending: number; failed: number; canceled_subscriptions: number; revenue: { currency: string; amount_cents: number; transactions: number }[] }
interface BillingTransaction { session_id: string; user_email: string; user_name: string; product: string; plan_id: string; interval: string; status: string; amount_cents: number; currency: string; created_at: string; updated_at: string }
interface AdminAccess { is_admin: boolean; is_owner: boolean; role: "owner" | "full" | "limited" | null; permissions: string[] }
interface AdminProfile { user_id: string; name: string; email: string; picture: string; email_verified: boolean; company_name: string; role: string; permissions: string[]; is_owner: boolean; created_at: string | null }
interface AdminEntry { user_id: string; email: string; name: string; role: "full" | "limited"; permissions: string[]; created_at: string }
interface AdminInvitation { id: string; email: string; role: "full" | "limited"; permissions: string[]; created_at: string; expires_at: string }
interface AdminsData { admins: AdminEntry[]; invitations: AdminInvitation[]; permission_labels: Record<string, string> }
interface PlatformSmtpStatus { configured: boolean; password_configured: boolean; host?: string; port?: number; tls?: boolean; ssl?: boolean; username?: string; sender?: string; domain?: string }
interface PlatformSmtpForm { host: string; port: number; tls: boolean; ssl: boolean; username: string; password: string; sender: string; domain: string }
interface TestModeStatus { enabled: boolean }
interface PostalDnsRecord { record: string; type: "TXT" | "CNAME" | "MX" | "A" | "AAAA"; name: string; value: string; priority?: number | null; status?: string }
interface PostalDomain { id: string; name: string; account: string; user_email: string; status: string; records: PostalDnsRecord[] }
type AdminSection = "overview" | "users" | "billing" | "admins" | "profile";

function isPostalDnsRecord(value: unknown): value is PostalDnsRecord {
  if (typeof value !== "object" || value === null) return false;
  return "record" in value && typeof value.record === "string"
    && "type" in value && ["TXT", "CNAME", "MX", "A", "AAAA"].includes(String(value.type))
    && "name" in value && typeof value.name === "string"
    && "value" in value && typeof value.value === "string"
    && (!("priority" in value) || value.priority == null || Number.isInteger(value.priority));
}

export default function AdminPage() {
  return (
    <>
      <AdminAuth />
    </>
  );
}

function AdminGate() {
  const check = useQuery({ queryKey: ["admin-check"], queryFn: () => apiGet<AdminAccess>("/admin/check") });
  if (!check.data) return <div className="grid min-h-dvh place-items-center bg-page"><img src={BRAND.logo} alt="Carregando" className="size-12 animate-pulse" /></div>;
  if (!check.data.is_admin) return <Navigate to="/app" replace />;
  return <Admin access={check.data} />;
}

function Admin({ access }: { access: AdminAccess }) {
  const qc = useQueryClient();
  const [section, setSection] = useState<AdminSection>(() =>
    access.is_owner || access.role === "full" || access.permissions.includes("overview")
      ? "overview"
      : access.permissions.includes("users") ? "users"
        : access.permissions.includes("billing") ? "billing" : "profile",
  );
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [grantFor, setGrantFor] = useState<AdminUser | null>(null);
  const [creating, setCreating] = useState(false);
  const can = (permission: string) => access.is_owner || access.role === "full" || access.permissions.includes(permission);
  const ov = useQuery({ queryKey: ["admin-overview"], queryFn: () => apiGet<Overview>("/admin/overview"), enabled: can("overview") }).data;
  const users = useQuery({ queryKey: ["admin-users", q, status], queryFn: () => apiGet<AdminUser[]>(`/admin/users?q=${encodeURIComponent(q)}&status=${status}`), enabled: can("users") });
  const inv = () => { qc.invalidateQueries({ queryKey: ["admin-users"] }); qc.invalidateQueries({ queryKey: ["admin-overview"] }); };
  const onErr = (e: unknown) => toast.error(errorMessage(e));
  const setActive = useMutation({ mutationFn: (v: { id: string; active: boolean }) => apiPost(`/admin/users/${v.id}/status`, { active: v.active }), onSuccess: (_, v) => { inv(); toast.success(v.active ? "Conta reativada" : "Conta suspensa"); }, onError: onErr });
  const revoke = useMutation({ mutationFn: (v: { id: string; product: string }) => apiPost(`/admin/users/${v.id}/revoke`, { product: v.product }), onSuccess: () => { inv(); toast.success("Plano removido"); }, onError: onErr });
  const navItems: { id: AdminSection; label: string; Icon: typeof LayoutDashboard }[] = [
    ...(can("overview") ? [{ id: "overview" as const, label: "Visão geral", Icon: LayoutDashboard }] : []),
    ...(can("users") ? [{ id: "users" as const, label: "Usuários", Icon: Users }] : []),
    ...(can("billing") ? [{ id: "billing" as const, label: "Faturamento", Icon: CreditCard }] : []),
    ...(access.is_owner ? [{ id: "admins" as const, label: "Administradores", Icon: UserCog }] : []),
    { id: "profile", label: "Meu perfil", Icon: UserRound },
  ];
  const titles: Record<AdminSection, string> = {
    overview: "Visão geral", users: "Usuários e empresas", billing: "Faturamento",
    admins: "Administradores", profile: "Meu perfil",
  };

  return (
    <div className="min-h-dvh bg-page text-[#CCCCCC] lg:flex" data-testid="admin-page">
      <aside className="border-b border-line bg-panel p-4 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-64 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r lg:p-5">
        <div className="mb-5 flex items-center gap-3 lg:mb-8">
          <img src={BRAND.logo} alt="xesma" className="size-8" />
          <div><p className="font-heading font-semibold text-white">xesma</p><p className="text-xs text-dim">Administração</p></div>
        </div>
        <nav className="flex gap-2 overflow-x-auto lg:flex-col" aria-label="Menu de administração">
          {navItems.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSection(id)}
              className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
                section === id ? "bg-cyan/10 text-cyan" : "text-[#AEB6BE] hover:bg-white/5 hover:text-white"
              }`}
              aria-current={section === id ? "page" : undefined}
              data-testid={`admin-nav-${id}`}
            >
              <Icon className="size-4" />{label}
            </button>
          ))}
        </nav>
        <div className="mt-5 flex items-center justify-between border-t border-line pt-4 lg:mt-auto">
          <p className="text-xs text-dim">{access.is_owner ? "Dono da plataforma" : access.role === "full" ? "Administrador · total" : "Administrador · limitado"}</p>
          <Button variant="outline" size="sm" onClick={() => endSession("/")} data-testid="admin-logout"><LogOut className="size-4" /> Sair</Button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 lg:py-8">
        <header className="mb-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-heading text-2xl font-semibold text-white">{titles[section]}</h1>
              <p className="mt-1 text-sm text-dim">Administração da plataforma Xesma</p>
            </div>
            <FullscreenButton />
          </div>
        </header>

        {section === "overview" && (
          <>
            <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
              <StatCard label="Usuários / empresas" value={ov?.users ?? "—"} testId="admin-stat-users" />
              <StatCard label="Ativos" value={ov?.active ?? "—"} color="#10B981" testId="admin-stat-active" />
              <StatCard label="Suspensos" value={ov?.blocked ?? "—"} color="#F87171" testId="admin-stat-blocked" />
              <StatCard label="Pagantes (Stripe)" value={ov?.paying ?? "—"} color="#FBBF24" testId="admin-stat-paying" />
            </div>
            <div className="mb-6 flex flex-wrap gap-2 text-xs">
              {ov && Object.entries(ov.by_product).map(([p, n]) => <span key={p} className="rounded bg-line px-2 py-1 text-white">{PRODUCTS[p as ProductId]?.name}: {n} ativos</span>)}
              {ov && <span className="rounded bg-line px-2 py-1 text-white">Email API: {ov.email_domains} domínios · {ov.emails_month} e-mails no mês</span>}
            </div>
            {can("platform_settings") && (
              <>
                <GoogleOAuthPanel />
                <InstagramOAuthPanel />
              </>
            )}
            {access.is_owner && <PostalEmailApiPanel />}
            {access.is_owner && <PostalDomainsPanel />}
            {access.is_owner && <PlatformSmtpPanel />}
            {access.is_owner && <TestModePanel />}
          </>
        )}

        {section === "users" && can("users") && (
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
        )}

        {section === "billing" && can("billing") && <BillingPanel />}
        {section === "admins" && access.is_owner && <AdminAccessPanel />}
        {section === "profile" && <AdminProfilePanel />}
        {grantFor && <GrantDialog user={grantFor} onClose={() => setGrantFor(null)} onDone={inv} />}
        {creating && <CreateDialog onClose={() => setCreating(false)} onDone={inv} />}
      </main>
    </div>
  );
}

function FullscreenButton() {
  const [fullScreen, setFullScreen] = useState(false);
  useEffect(() => {
    const sync = () => setFullScreen(document.fullscreenElement !== null);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  const toggle = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      toast.error("O navegador não permitiu alterar o modo de tela cheia.");
    }
  };
  return (
    <Button type="button" variant="outline" onClick={toggle} aria-pressed={fullScreen} data-testid="admin-fullscreen">
      {fullScreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
      {fullScreen ? "Sair da tela cheia" : "Expandir tela"}
    </Button>
  );
}

function AdminProfilePanel() {
  const { user } = useAuthMe();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const profile = useQuery({
    queryKey: ["admin-profile"],
    queryFn: () => apiGet<AdminProfile>("/admin/me"),
  });
  useEffect(() => {
    if (profile.data) setName(profile.data.name);
  }, [profile.data]);
  const save = useMutation({
    mutationFn: () => apiPut("/admin/me", { name: name.trim() }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-profile"] });
      qc.invalidateQueries({ queryKey: AUTH_KEY });
      toast.success("Perfil atualizado");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const access = profile.data;
  const names: Record<string, string> = {
    overview: "Visão geral",
    users: "Gerenciar usuários",
    billing: "Faturamento",
    platform_settings: "Configurações da plataforma",
  };
  const roleName = access?.role === "owner" ? "Dono da plataforma"
    : access?.role === "full" ? "Administrador — acesso total"
      : "Administrador — acesso limitado";
  return (
    <Panel data-testid="admin-profile">
      {profile.isError && <p className="mb-4 text-sm text-red-400">Não foi possível carregar os dados do perfil.</p>}
      <div className="flex flex-wrap items-center gap-4">
        {user?.picture
          ? <img src={user.picture} alt="" className="size-16 rounded-full border border-line object-cover" />
          : <div className="grid size-16 place-items-center rounded-full border border-cyan/30 bg-cyan/10 text-xl font-semibold text-cyan">{(access?.name || user?.name || "?").slice(0, 1).toUpperCase()}</div>}
        <div className="min-w-0 flex-1">
          <h2 className="font-heading text-xl font-semibold text-white">{access?.name || user?.name || "Administrador"}</h2>
          <p className="break-all text-sm text-dim">{access?.email || user?.email}</p>
          <span className="mt-2 inline-flex rounded-full border border-cyan/30 bg-cyan/10 px-2.5 py-1 text-xs text-cyan">{roleName}</span>
        </div>
      </div>
      <form className="mt-6 grid gap-4 border-t border-line pt-5 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); save.mutate(); }}>
        <label className="grid gap-1.5 text-sm text-[#CCCCCC]">Nome do perfil
          <input className={fieldCls} value={name} minLength={2} maxLength={120} onChange={(event) => setName(event.target.value)} required data-testid="admin-profile-name" />
        </label>
        <div><p className="text-xs uppercase text-dim">E-mail verificado</p><p className="mt-1 text-sm text-white">{access?.email_verified ? "Sim" : "Não"}</p></div>
        <div><p className="text-xs uppercase text-dim">Empresa</p><p className="mt-1 text-sm text-white">{access?.company_name || "Conta da plataforma"}</p></div>
        {access?.role !== "owner" && (
          <div className="sm:col-span-2">
            <p className="text-xs uppercase text-dim">Permissões do painel</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(access?.permissions ?? []).map((permission) => (
                <span key={permission} className="rounded bg-line px-2 py-1 text-xs text-white">{names[permission] ?? permission}</span>
              ))}
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
          <Button type="submit" disabled={save.isPending || name.trim().length < 2}>{save.isPending ? "Salvando..." : "Salvar perfil"}</Button>
          <Button type="button" variant="outline" render={<Link to="/esqueci-senha" />}>Redefinir senha</Button>
        </div>
      </form>
    </Panel>
  );
}

const ACCESS_PERMISSIONS = ["overview", "users", "billing", "platform_settings"] as const;

function PermissionPicker({
  selected,
  onChange,
  labels,
}: {
  selected: string[];
  onChange: (selected: string[]) => void;
  labels?: Record<string, string>;
}) {
  const toggle = (permission: string, checked: boolean) => {
    onChange(checked
      ? [...new Set([...selected, permission])]
      : selected.filter((item) => item !== permission));
  };
  return (
    <fieldset className="grid gap-2 sm:grid-cols-2">
      <legend className="mb-2 text-sm text-white">Áreas permitidas</legend>
      {ACCESS_PERMISSIONS.map((permission) => (
        <label key={permission} className="flex items-center gap-2 rounded-md border border-line px-3 py-2 text-sm text-[#CCCCCC]">
          <input
            type="checkbox"
            checked={selected.includes(permission)}
            onChange={(event) => toggle(permission, event.target.checked)}
            data-testid={`admin-permission-${permission}`}
          />
          {labels?.[permission] ?? ({
            overview: "Visão geral",
            users: "Gerenciar usuários",
            billing: "Faturamento",
            platform_settings: "Configurações da plataforma",
          }[permission])}
        </label>
      ))}
    </fieldset>
  );
}

function AdminAccessPanel() {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ["admin-accounts"], queryFn: () => apiGet<AdminsData>("/admin/admins") });
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"full" | "limited">("limited");
  const [permissions, setPermissions] = useState<string[]>(["overview", "users"]);
  const [editing, setEditing] = useState<AdminEntry | null>(null);
  const err = (error: unknown) => toast.error(errorMessage(error));
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-accounts"] });
  const invite = useMutation({
    mutationFn: () => apiPost("/admin/admins/invitations", {
      email: email.trim(),
      role,
      permissions: role === "full" ? [...ACCESS_PERMISSIONS] : permissions,
    }),
    onSuccess: () => {
      setEmail("");
      toast.success("Convite enviado por e-mail");
      refresh();
    },
    onError: err,
  });
  const revoke = useMutation({
    mutationFn: (uid: string) => apiDelete(`/admin/admins/${uid}`),
    onSuccess: () => { toast.success("Acesso de administrador removido"); refresh(); },
    onError: err,
  });
  const revokeInvite = useMutation({
    mutationFn: (id: string) => apiDelete(`/admin/admins/invitations/${id}`),
    onSuccess: () => { toast.success("Convite cancelado"); refresh(); },
    onError: err,
  });
  return (
    <div className="space-y-5" data-testid="admin-access-management">
      <Panel>
        <h2 className="font-heading text-lg font-semibold text-white">Convidar administrador</h2>
        <p className="mt-1 text-sm text-dim">Somente o dono pode conceder, alterar ou remover acesso administrativo. A pessoa convidada precisa confirmar o mesmo e-mail e aceitar o link em até 7 dias.</p>
        <form
          className="mt-4 grid gap-4"
          onSubmit={(event) => { event.preventDefault(); invite.mutate(); }}
          data-testid="admin-invite-form"
        >
          <label className="grid gap-1.5 text-sm text-[#CCCCCC]">
            E-mail do convite
            <input className={fieldCls} type="email" required maxLength={320} value={email} onChange={(event) => setEmail(event.target.value)} data-testid="admin-invite-email" />
          </label>
          <label className="grid gap-1.5 text-sm text-[#CCCCCC]">
            Nível de acesso
            <select className={fieldCls} value={role} onChange={(event) => setRole(event.target.value as "full" | "limited")} data-testid="admin-invite-role">
              <option value="full">Acesso total</option>
              <option value="limited">Acesso limitado</option>
            </select>
          </label>
          {role === "limited" && <PermissionPicker selected={permissions} onChange={setPermissions} />}
          {role === "full" && <p className="text-xs text-dim">Acesso a todas as áreas do painel. Convites e SMTP central continuam exclusivos do dono.</p>}
          <div><Button type="submit" disabled={invite.isPending || (role === "limited" && !permissions.length)}><Mail className="size-4" />{invite.isPending ? "Enviando..." : "Enviar convite"}</Button></div>
        </form>
      </Panel>

      {list.isError && <Panel><p className="text-sm text-red-400">Não foi possível carregar a lista de administradores.</p></Panel>}
      <Panel>
        <h2 className="mb-4 font-heading text-lg font-semibold text-white">Administradores ativos</h2>
        {list.isLoading ? <p className="text-sm text-dim">Carregando...</p> : (
          <div className="divide-y divide-line">
            {list.data?.admins.map((admin) => (
              <div key={admin.user_id} className="flex flex-wrap items-center gap-3 py-3" data-testid={`admin-access-${admin.user_id}`}>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-white">{admin.name || admin.email}</p>
                  {admin.name && <p className="break-all text-xs text-dim">{admin.email}</p>}
                  <p className="mt-1 text-xs text-cyan">{admin.role === "full" ? "Acesso total às áreas do painel" : `Limitado: ${admin.permissions.map((p) => list.data?.permission_labels[p] ?? p).join(", ")}`}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => setEditing(admin)} data-testid={`admin-access-edit-${admin.user_id}`}>Editar acesso</Button>
                <Button size="sm" variant="outline" onClick={() => confirm(`Remover o acesso administrativo de ${admin.email}?`) && revoke.mutate(admin.user_id)} disabled={revoke.isPending} data-testid={`admin-access-revoke-${admin.user_id}`}>Remover</Button>
              </div>
            ))}
            {!list.data?.admins.length && <p className="py-5 text-sm text-dim">Nenhum outro administrador ativo.</p>}
          </div>
        )}
      </Panel>

      {list.data?.invitations.length ? (
        <Panel>
          <h2 className="mb-4 font-heading text-lg font-semibold text-white">Convites pendentes</h2>
          <div className="divide-y divide-line">
            {list.data.invitations.map((invitation) => (
              <div key={invitation.id} className="flex flex-wrap items-center gap-3 py-3" data-testid={`admin-invitation-${invitation.id}`}>
                <div className="min-w-0 flex-1">
                  <p className="break-all text-sm text-white">{invitation.email}</p>
                  <p className="text-xs text-dim">{invitation.role === "full" ? "Acesso total" : `Limitado: ${invitation.permissions.map((p) => list.data?.permission_labels[p] ?? p).join(", ")}`} · expira {new Date(invitation.expires_at).toLocaleDateString("pt-BR")}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => revokeInvite.mutate(invitation.id)} disabled={revokeInvite.isPending}>Cancelar convite</Button>
              </div>
            ))}
          </div>
        </Panel>
      ) : null}

      {editing && <AdminAccessEditor admin={editing} labels={list.data?.permission_labels ?? {}} onClose={() => setEditing(null)} onSaved={refresh} />}
    </div>
  );
}

function AdminAccessEditor({
  admin,
  labels,
  onClose,
  onSaved,
}: {
  admin: AdminEntry;
  labels: Record<string, string>;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [role, setRole] = useState<"full" | "limited">(admin.role);
  const [permissions, setPermissions] = useState(admin.permissions);
  const save = useMutation({
    mutationFn: () => apiPut(`/admin/admins/${admin.user_id}`, {
      role,
      permissions: role === "full" ? [...ACCESS_PERMISSIONS] : permissions,
    }),
    onSuccess: () => { toast.success("Acesso atualizado"); onSaved(); onClose(); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent data-testid="admin-access-editor">
        <DialogHeader><DialogTitle>Editar acesso administrativo</DialogTitle></DialogHeader>
        <p className="break-all text-sm text-dim">{admin.email}</p>
        <label className="grid gap-1.5 text-sm text-[#CCCCCC]">
          Nível de acesso
          <select className={fieldCls} value={role} onChange={(event) => setRole(event.target.value as "full" | "limited")}>
            <option value="full">Acesso total</option>
            <option value="limited">Acesso limitado</option>
          </select>
        </label>
        {role === "limited" && <PermissionPicker selected={permissions} onChange={setPermissions} labels={labels} />}
        {role === "full" && <p className="text-xs text-dim">A gestão de administradores e o SMTP central continuam exclusivos do dono.</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
          <Button type="button" onClick={() => save.mutate()} disabled={save.isPending || (role === "limited" && !permissions.length)}>Salvar acesso</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function PlatformSmtpPanel() {
  const qc = useQueryClient();
  const [form, setForm] = useState<PlatformSmtpForm>({
    host: "", port: 587, tls: true, ssl: false, username: "", password: "", sender: "", domain: "",
  });
  const config = useQuery({
    queryKey: ["admin-platform-smtp"],
    queryFn: () => apiGet<PlatformSmtpStatus>("/admin/platform-smtp"),
  });
  useEffect(() => {
    if (config.data) {
      setForm((previous) => ({
        ...previous,
        host: config.data.host ?? "",
        port: config.data.port ?? 587,
        tls: config.data.tls ?? true,
        ssl: config.data.ssl ?? false,
        username: config.data.username ?? "",
        sender: config.data.sender ?? "",
        domain: config.data.domain ?? "",
        password: "",
      }));
    }

  }, [config.data]);
  const saved = useMutation({
    mutationFn: () => apiPut<PlatformSmtpStatus>("/admin/platform-smtp", form),
    onSuccess: () => {
      setForm((previous) => ({ ...previous, password: "" }));
      qc.invalidateQueries({ queryKey: ["admin-platform-smtp"] });
      toast.success("SMTP central salvo");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const test = useMutation({
    mutationFn: () => apiPost<{ message: string }>("/admin/platform-smtp/test", {}),
    onSuccess: (result) => toast.success(result.message),
    onError: (error) => toast.error(errorMessage(error)),
  });
  const remove = useMutation({
    mutationFn: () => apiDelete("/admin/platform-smtp"),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-platform-smtp"] }); toast.success("SMTP central removido; os e-mails da Xesma voltarão ao provedor padrão."); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  return (
    <Panel className="mb-6" data-testid="admin-platform-smtp">
      <div className="mb-4">
        <h2 className="font-heading text-base font-semibold text-white">SMTP central da Xesma</h2>
        <p className="mt-1 text-sm text-dim">Usado apenas nos e-mails da plataforma, como verificação, recuperação de senha e convites. O Email API usa o servidor Postal configurado acima.</p>
        {config.isError && <p className="mt-2 text-sm text-red-400">Não foi possível carregar a configuração SMTP.</p>}
        <p className="mt-2 text-xs text-dim">{config.data?.configured ? "Servidor central configurado" : "Sem SMTP central; e-mails da plataforma continuam usando o provedor padrão."}</p>
      </div>
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); saved.mutate(); }}>
        <label className="grid gap-1.5 text-sm text-[#CCCCCC]">Host SMTP
          <input className={fieldCls} required value={form.host} onChange={(event) => setForm({ ...form, host: event.target.value })} />
        </label>
        <label className="grid gap-1.5 text-sm text-[#CCCCCC]">Porta
          <input className={fieldCls} type="number" min={1} max={65535} required value={form.port} onChange={(event) => setForm({ ...form, port: Number(event.target.value) })} />
        </label>
        <label className="grid gap-1.5 text-sm text-[#CCCCCC]">Usuário SMTP
          <input className={fieldCls} value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} autoComplete="username" />
        </label>
        <label className="grid gap-1.5 text-sm text-[#CCCCCC]">Senha SMTP
          <input className={fieldCls} type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder={config.data?.password_configured ? "Já configurada — deixe vazio para manter" : "Senha SMTP"} autoComplete="new-password" />
        </label>
        <label className="grid gap-1.5 text-sm text-[#CCCCCC]">Remetente
          <input className={fieldCls} type="email" required value={form.sender} onChange={(event) => setForm({ ...form, sender: event.target.value })} placeholder="noreply@seudominio.com" />
        </label>
        <label className="grid gap-1.5 text-sm text-[#CCCCCC]">Domínio
          <input className={fieldCls} value={form.domain} onChange={(event) => setForm({ ...form, domain: event.target.value })} />
        </label>
        <div className="flex flex-wrap gap-4 text-sm text-dim sm:col-span-2">
          <label className="flex items-center gap-2"><input type="checkbox" checked={form.tls} onChange={(event) => setForm({ ...form, tls: event.target.checked, ssl: event.target.checked ? false : form.ssl })} /> TLS/STARTTLS</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={form.ssl} onChange={(event) => setForm({ ...form, ssl: event.target.checked, tls: event.target.checked ? false : form.tls })} /> SSL direto</label>
        </div>
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <Button type="submit" disabled={saved.isPending || config.isLoading}>{saved.isPending ? "Salvando..." : "Salvar SMTP central"}</Button>
          <Button type="button" variant="outline" onClick={() => test.mutate()} disabled={!config.data?.configured || test.isPending}>{test.isPending ? "Enviando..." : "Enviar e-mail de teste"}</Button>
          {config.data?.configured && <Button type="button" variant="outline" onClick={() => confirm("Remover o SMTP central? Os e-mails da plataforma voltarão ao provedor padrão.") && remove.mutate()} disabled={remove.isPending}>Remover configuração</Button>}
        </div>
      </form>
    </Panel>
  );
}

function TestModePanel() {
  const qc = useQueryClient();
  const config = useQuery({
    queryKey: ["admin-test-mode"],
    queryFn: () => apiGet<TestModeStatus>("/admin/test-mode"),
  });
  const update = useMutation({
    mutationFn: (enabled: boolean) => apiPut<TestModeStatus>("/admin/test-mode", { enabled }),
    onSuccess: (result) => {
      qc.setQueryData(["admin-test-mode"], result);
      qc.invalidateQueries({ queryKey: ["subscription-test-mode"] });
      toast.success(result.enabled ? "Modo de teste ativado" : "Modo de teste desativado");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  return (
    <Panel className="mb-6" data-testid="admin-test-mode">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-base font-semibold text-white">Ativação de planos em modo de teste</h2>
          <p className="mt-1 text-sm text-dim">Controla se os usuários podem ativar planos sem cobrança pelo botão “Ativar em modo teste”.</p>
          {config.isError && <p className="mt-2 text-sm text-red-400">Não foi possível carregar essa configuração.</p>}
          {config.data && <p className="mt-2 text-xs text-dim">{config.data.enabled ? "Atualmente ativado para os usuários." : "Atualmente desativado para os usuários."}</p>}
        </div>
        <Button
          variant={config.data?.enabled ? "outline" : "default"}
          onClick={() => update.mutate(!config.data?.enabled)}
          disabled={!config.data || update.isPending}
          data-testid="admin-test-mode-toggle"
        >
          {update.isPending ? "Salvando…" : config.data?.enabled ? "Desativar modo de teste" : "Ativar modo de teste"}
        </Button>
      </div>
    </Panel>
  );
}

function PostalEmailApiPanel() {
  const qc = useQueryClient();
  const [form, setForm] = useState({ base_url: "", api_key: "", test_from: "" });
  const [webhookUrl, setWebhookUrl] = useState("");
  const config = useQuery({
    queryKey: ["admin-email-provider"],
    queryFn: () => apiGet<PostalStatus>("/admin/email-provider"),
  });
  useEffect(() => {
    if (config.data) {
      setForm((previous) => ({
        ...previous,
        base_url: config.data.base_url,
        test_from: config.data.test_from,
        api_key: "",
      }));
    }
  }, [config.data]);
  const save = useMutation({
    mutationFn: () => apiPut<PostalStatus>("/admin/email-provider", form),
    onSuccess: () => {
      setForm((previous) => ({ ...previous, api_key: "" }));
      qc.invalidateQueries({ queryKey: ["admin-email-provider"] });
      qc.invalidateQueries({ queryKey: ["email-provider-status"] });
      toast.success("Servidor Postal salvo");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const test = useMutation({
    mutationFn: () => apiPost<{ message: string }>("/admin/email-provider/test", {}),
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ["admin-email-provider"] });
      qc.invalidateQueries({ queryKey: ["email-provider-status"] });
      toast.success(result.message);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const setupWebhook = useMutation({
    mutationFn: () => apiPost<{ url: string }>("/admin/email-provider/webhook", {}),
    onSuccess: (result) => {
      setWebhookUrl(result.url);
      qc.invalidateQueries({ queryKey: ["admin-email-provider"] });
      toast.success("URL do webhook Postal gerada. Copie-a e cadastre no Postal.");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const remove = useMutation({
    mutationFn: () => apiDelete("/admin/email-provider"),
    onSuccess: () => {
      setWebhookUrl("");
      setForm({ base_url: "", api_key: "", test_from: "" });
      qc.invalidateQueries({ queryKey: ["admin-email-provider"] });
      qc.invalidateQueries({ queryKey: ["email-provider-status"] });
      toast.success("Configuração Postal removida");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const copyWebhook = async () => {
    if (!navigator.clipboard) {
      toast.error("Copie a URL do webhook manualmente");
      return;
    }
    try {
      await navigator.clipboard.writeText(webhookUrl);
      toast.success("URL copiada");
    } catch {
      toast.error("Não foi possível copiar a URL");
    }
  };

  return (
    <Panel className="mb-6" data-testid="admin-postal-config">
      <div className="mb-4">
        <h2 className="font-heading text-base font-semibold text-white">Email API · servidor Postal</h2>
        <p className="mt-1 text-sm text-dim">
          Configure o Postal auto-hospedado da Xesma. A chave fica criptografada e nunca é exibida novamente.
          Primeiro instale o Postal e crie um servidor e um remetente autorizado nele. Os domínios dos clientes também precisam ser cadastrados no Postal.
        </p>
        <p className="mt-2 text-xs text-dim">
          {config.data?.tested_at
            ? `Conexão testada em ${new Date(config.data.tested_at).toLocaleString()}`
            : config.data?.configured ? "Salvo; falta enviar um teste real." : "Servidor ainda não configurado."}
        </p>
        {config.data?.webhook_configured && !webhookUrl && (
          <p className="mt-2 text-xs text-emerald">Webhook configurado no Xesma. Se a URL foi perdida, gere outra e atualize-a também no Postal.</p>
        )}
        {config.isError && <p className="mt-2 text-sm text-red-400">Não foi possível carregar a configuração Postal.</p>}
      </div>
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); save.mutate(); }}>
        <label className="grid gap-1.5 text-sm text-[#CCCCCC]">URL base do Postal
          <input className={fieldCls} type="url" required value={form.base_url} onChange={(event) => setForm({ ...form, base_url: event.target.value })} placeholder="https://postal.seudominio.com" data-testid="admin-postal-url" />
        </label>
        <label className="grid gap-1.5 text-sm text-[#CCCCCC]">Remetente autorizado para teste
          <input className={fieldCls} type="email" required value={form.test_from} onChange={(event) => setForm({ ...form, test_from: event.target.value })} placeholder="teste@seudominio.com" data-testid="admin-postal-test-from" />
        </label>
        <label className="grid gap-1.5 text-sm text-[#CCCCCC] sm:col-span-2">Chave API do servidor Postal
          <input className={fieldCls} type="password" value={form.api_key} onChange={(event) => setForm({ ...form, api_key: event.target.value })} placeholder={config.data?.configured ? "Já configurada — deixe vazio para manter" : "X-Server-API-Key"} autoComplete="new-password" data-testid="admin-postal-api-key" />
        </label>
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <Button type="submit" disabled={save.isPending || config.isLoading} data-testid="admin-postal-save">{save.isPending ? "Salvando..." : "Salvar Postal"}</Button>
          <Button type="button" variant="outline" onClick={() => test.mutate()} disabled={!config.data?.configured || test.isPending} data-testid="admin-postal-test">{test.isPending ? "Enviando..." : "Enviar teste para meu e-mail"}</Button>
          <Button type="button" variant="outline" onClick={() => setupWebhook.mutate()} disabled={!config.data?.configured || setupWebhook.isPending} data-testid="admin-postal-webhook">{setupWebhook.isPending ? "Gerando..." : "Gerar URL de webhook"}</Button>
          {config.data?.configured && <Button type="button" variant="outline" onClick={() => confirm("Remover o Postal? O Email API deixará de enviar até configurar outro servidor.") && remove.mutate()} disabled={remove.isPending}>Remover Postal</Button>}
        </div>
      </form>
      {webhookUrl && (
        <div className="mt-4 rounded-lg border border-line p-3" data-testid="admin-postal-webhook-url">
          <p className="text-sm font-medium text-white">Cadastre esta URL na configuração de webhooks do servidor Postal. Ela é exibida apenas agora.</p>
          <code className="mt-2 block break-all rounded bg-page p-2 text-xs text-cyan">{webhookUrl}</code>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={copyWebhook}>Copiar URL</Button>
            <Button size="sm" variant="outline" onClick={() => setWebhookUrl("")}>Ocultar</Button>
          </div>
          <p className="mt-2 text-xs text-dim">Eventos: MessageSent, MessageDelayed, MessageDeliveryFailed, MessageHeld, MessageBounced, MessageLoaded e MessageLinkClicked.</p>
        </div>
      )}
    </Panel>
  );
}

function PostalDomainsPanel() {
  const qc = useQueryClient();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const domains = useQuery({
    queryKey: ["admin-postal-domains"],
    queryFn: () => apiGet<PostalDomain[]>("/admin/email-domains"),
  });
  useEffect(() => {
    if (!domains.data) return;
    setDrafts((previous) => Object.fromEntries(domains.data.map((domain) => [
      domain.id,
      previous[domain.id] ?? JSON.stringify(domain.records.map((record) => ({
        record: record.record, type: record.type, name: record.name, value: record.value,
        ...(record.priority == null ? {} : { priority: record.priority }),
      })), null, 2),
    ])));
  }, [domains.data]);
  const save = useMutation({
    mutationFn: (input: { id: string; records: PostalDnsRecord[] }) =>
      apiPut(`/admin/email-domains/${input.id}/dns`, { records: input.records }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-postal-domains"] });
      toast.success("Registros DNS salvos para o cliente");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const saveDomain = (domain: PostalDomain) => {
    let value: unknown;
    try {
      value = JSON.parse(drafts[domain.id] ?? "[]");
    } catch {
      toast.error("O JSON dos registros DNS está inválido");
      return;
    }
    if (!Array.isArray(value) || value.length === 0) {
      toast.error("Informe ao menos um registro DNS");
      return;
    }
    if (!value.every(isPostalDnsRecord)) {
      toast.error("Confira os campos record, type, name e value dos registros DNS");
      return;
    }
    save.mutate({ id: domain.id, records: value });
  };
  return (
    <Panel className="mb-6" data-testid="admin-postal-domains">
      <h2 className="font-heading text-base font-semibold text-white">Domínios de clientes no Postal</h2>
      <p className="mt-1 text-sm text-dim">
        Cadastre cada domínio no Postal, copie os registros DNS fornecidos por ele e cole-os abaixo.
        Os clientes poderão verificar a propagação antes de enviar.
      </p>
      {domains.isLoading && <p className="mt-3 text-sm text-dim">Carregando domínios...</p>}
      {domains.isError && <p className="mt-3 text-sm text-red-400">Não foi possível carregar os domínios pendentes.</p>}
      <div className="mt-3 space-y-4">
        {domains.data?.map((domain) => (
          <div key={domain.id} className="rounded-lg border border-line p-3" data-testid={`admin-postal-domain-${domain.id}`}>
            <div className="flex flex-wrap justify-between gap-2">
              <div><p className="font-medium text-white">{domain.name}</p><p className="text-xs text-dim">{domain.user_email} · {domain.status}</p></div>
              <Button size="sm" onClick={() => saveDomain(domain)} disabled={save.isPending} data-testid={`admin-postal-domain-save-${domain.id}`}>Salvar registros</Button>
            </div>
            <textarea
              rows={6}
              className={`${fieldCls} mt-3 h-auto py-2 font-mono text-xs`}
              value={drafts[domain.id] ?? "[]"}
              onChange={(event) => setDrafts((previous) => ({ ...previous, [domain.id]: event.target.value }))}
              aria-label={`Registros DNS Postal para ${domain.name}`}
              placeholder={'[{"record":"DKIM","type":"TXT","name":"selector._domainkey","value":"chave-publica"}]'}
              data-testid={`admin-postal-domain-records-${domain.id}`}
            />
            <p className="mt-1 text-xs text-dim">JSON com campos record, type, name, value e, para MX, priority.</p>
          </div>
        ))}
        {!domains.isLoading && domains.data?.length === 0 && (
          <p className="py-3 text-sm text-dim">Nenhum domínio cadastrado ainda.</p>
        )}
      </div>
    </Panel>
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

function InstagramOAuthPanel() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [appId, setAppId] = useState("");
  const [configId, setConfigId] = useState("");
  const [appSecret, setAppSecret] = useState("");
  const config = useQuery({
    queryKey: ["admin-instagram-oauth"],
    queryFn: () => apiGet<InstagramOAuthStatus>("/admin/instagram-oauth"),
  });
  const save = useMutation({
    mutationFn: () => apiPut("/admin/instagram-oauth", {
      app_id: appId.trim(),
      config_id: configId.trim(),
      ...(appSecret ? { app_secret: appSecret } : {}),
    }),
    onSuccess: () => {
      setAppId("");
      setConfigId("");
      setAppSecret("");
      qc.invalidateQueries({ queryKey: ["admin-instagram-oauth"] });
      toast.success("Configuração do Instagram salva");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <Panel className="mb-6" data-testid="admin-instagram-oauth">
      <div className="flex flex-wrap items-center gap-3">
        <ShieldCheck className="size-4 text-cyan" />
        <div className="min-w-0 flex-1">
          <p className="text-sm text-white">Login do Instagram</p>
          <p className="text-xs text-dim">
            {config.data?.configured ? "Configurado" : "Ainda não configurado"}
            {config.data?.source === "environment" ? " · gerenciado pelas variáveis do servidor" : ""}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          data-testid="admin-instagram-config-toggle"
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
          data-testid="admin-instagram-config-form"
        >
          <p className="text-sm text-dim">
            Informe o App ID e o App Secret da Meta, além do ID da configuração de Login para Empresas. O segredo fica criptografado no backend e não será exibido novamente.
          </p>
          <label className="grid gap-1.5 text-sm text-[#CCCCCC]">
            Meta App ID
            <input
              className={fieldCls}
              value={appId || config.data?.app_id || ""}
              onChange={(event) => setAppId(event.target.value)}
              autoComplete="off"
              inputMode="numeric"
              required
              data-testid="admin-instagram-app-id"
            />
          </label>
          <label className="grid gap-1.5 text-sm text-[#CCCCCC]">
            ID da configuração de Login para Empresas
            <input
              className={fieldCls}
              value={configId || config.data?.config_id || ""}
              onChange={(event) => setConfigId(event.target.value)}
              autoComplete="off"
              inputMode="numeric"
              required
              data-testid="admin-instagram-config-id"
            />
          </label>
          <label className="grid gap-1.5 text-sm text-[#CCCCCC]">
            Meta App Secret
            <input
              className={fieldCls}
              type="password"
              value={appSecret}
              onChange={(event) => setAppSecret(event.target.value)}
              placeholder={config.data?.configured ? "Já configurado — preencha somente para substituir" : "Meta App Secret"}
              autoComplete="new-password"
              minLength={10}
              required={!config.data?.configured}
              data-testid="admin-instagram-app-secret"
            />
          </label>
          {config.data?.redirect_uri && (
            <div className="grid gap-1.5 text-sm">
              <span className="text-[#CCCCCC]">URI de redirecionamento do Instagram</span>
              <code className="break-all rounded-md border border-line bg-page px-3 py-2 text-xs text-cyan" data-testid="admin-instagram-redirect-uri">
                {config.data.redirect_uri}
              </code>
              <span className="text-xs text-dim">Cadastre este endereço em Login do Facebook para Empresas → Configurações → URIs de redirecionamento OAuth.</span>
            </div>
          )}
          <div>
            <Button type="submit" disabled={save.isPending || config.isLoading} data-testid="admin-instagram-config-save">
              {save.isPending ? "Salvando..." : "Salvar configuração"}
            </Button>
          </div>
        </form>
      )}
    </Panel>
  );
}

function BillingPanel() {
  const [filter, setFilter] = useState<"all" | "paid" | "pending" | "canceled" | "failed">("all");
  const summary = useQuery({
    queryKey: ["admin-billing-summary"],
    queryFn: () => apiGet<BillingSummary>("/admin/billing/summary"),
  });
  const transactions = useQuery({
    queryKey: ["admin-billing-transactions", filter],
    queryFn: () => apiGet<BillingTransaction[]>(`/admin/billing/transactions?status=${filter}`),
  });
  const formatAmount = (cents: number, currency: string) => currency
    ? new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(cents / 100)
    : (cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 });
  const labels: Record<string, string> = {
    paid: "Pago",
    pending: "Pendente",
    canceled: "Cancelado",
    failed: "Falhou",
    refunded: "Reembolsado",
    partially_refunded: "Reembolso parcial",
  };
  const filters: { id: typeof filter; label: string }[] = [
    { id: "all", label: "Todas" },
    { id: "paid", label: "Pagas" },
    { id: "pending", label: "Pendentes" },
    { id: "canceled", label: "Canceladas" },
    { id: "failed", label: "Falhas" },
  ];

  return (
    <div className="space-y-6" data-testid="admin-billing">
      {summary.isError && <Panel><p className="text-sm text-red-400">Não foi possível carregar o resumo financeiro.</p></Panel>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Receita confirmada"
          value={summary.data ? (
            summary.data.revenue.length
              ? <span className="flex flex-col gap-1 text-sm">{summary.data.revenue.map((item) => <span key={item.currency}>{formatAmount(item.amount_cents, item.currency)} {item.currency}</span>)}</span>
              : "—"
          ) : "—"}
          hint="Totais separados por moeda"
          testId="admin-billing-revenue"
        />
        <StatCard label="Pagamentos confirmados" value={summary.data?.paid ?? "—"} color="#10B981" testId="admin-billing-paid" />
        <StatCard label="Pagamentos pendentes" value={summary.data?.pending ?? "—"} color="#FBBF24" testId="admin-billing-pending" />
        <StatCard label="Assinaturas canceladas" value={summary.data?.canceled_subscriptions ?? "—"} color="#F87171" testId="admin-billing-canceled" />
      </div>

      <Panel>
        <h2 className="mb-3 font-heading text-base font-semibold text-white">Receita total por moeda</h2>
        {summary.isLoading ? <p className="text-sm text-dim">Carregando...</p> : summary.data?.revenue.length ? (
          <div className="flex flex-wrap gap-3">
            {summary.data.revenue.map((item) => (
              <div key={item.currency || "unknown"} className="min-w-48 rounded-lg border border-line px-4 py-3">
                <p className="text-xs text-dim">{item.currency || "Moeda não informada"} · {item.transactions} pagamentos</p>
                <p className="mt-1 text-xl font-semibold text-white">{formatAmount(item.amount_cents, item.currency)}</p>
              </div>
            ))}
          </div>
        ) : <p className="text-sm text-dim">Ainda não há pagamentos confirmados.</p>}
        {!!summary.data?.failed && <p className="mt-3 text-xs text-dim">Tentativas com falha: {summary.data.failed}</p>}
      </Panel>

      <Panel>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-base font-semibold text-white">Transações</h2>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filtrar transações">
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={filter === item.id}
                onClick={() => setFilter(item.id)}
                className={`rounded-md px-3 py-1.5 text-xs ${filter === item.id ? "bg-cyan/10 text-cyan" : "bg-line text-dim hover:text-white"}`}
                data-testid={`admin-billing-filter-${item.id}`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        {transactions.isError && <p className="py-6 text-center text-sm text-red-400">Não foi possível carregar as transações.</p>}
        {transactions.isLoading ? <p className="py-6 text-center text-sm text-dim">Carregando transações...</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm" data-testid="admin-billing-table">
              <thead className="text-xs uppercase text-dim">
                <tr><th className="py-2">Cliente</th><th>Plano</th><th>Valor</th><th>Status</th><th>Data</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {transactions.data?.map((tx) => (
                  <tr key={tx.session_id} data-testid={`admin-billing-transaction-${tx.session_id}`}>
                    <td className="py-3"><p className="text-white">{tx.user_name || tx.user_email || "Cliente"}</p>{tx.user_name && <p className="text-xs text-dim">{tx.user_email}</p>}</td>
                    <td>{tx.product || "—"}{tx.plan_id ? <p className="text-xs text-dim">{tx.plan_id}{tx.interval ? ` · ${tx.interval}` : ""}</p> : null}</td>
                    <td className="whitespace-nowrap">{formatAmount(tx.amount_cents, tx.currency)}</td>
                    <td><span className={tx.status === "paid" ? "text-emerald" : tx.status === "pending" ? "text-amber-400" : "text-red-400"}>{labels[tx.status] ?? tx.status}</span></td>
                    <td className="whitespace-nowrap text-xs text-dim">{tx.created_at ? new Date(tx.created_at).toLocaleString("pt-BR") : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!transactions.isError && !transactions.data?.length && <p className="py-8 text-center text-sm text-dim">Nenhuma transação encontrada.</p>}
          </div>
        )}
        <p className="mt-3 text-xs text-dim">Exibindo até 200 transações mais recentes. A receita considera pagamentos confirmados e é separada por moeda.</p>
      </Panel>
    </div>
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

export function AdminInviteAcceptPage() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const { loading, user } = useAuthMe();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const accept = useMutation({
    mutationFn: () => apiPost("/admin/admins/invitations/accept", { token }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-check"] });
      toast.success("Convite aceito. Seu acesso de administrador está ativo.");
      navigate("/admin", { replace: true });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  if (loading) return <div className="grid min-h-dvh place-items-center bg-page"><img src={BRAND.logo} alt="Carregando" className="size-12 animate-pulse" /></div>;
  return (
    <div className="grid min-h-dvh place-items-center bg-page px-4 py-8 text-[#CCCCCC]">
      <Panel className="w-full max-w-lg" data-testid="admin-invite-accept">
        <img src={BRAND.logo} alt="xesma" className="mb-5 size-10" />
        <h1 className="font-heading text-xl font-semibold text-white">Convite de administrador</h1>
        {!token ? <p className="mt-3 text-sm text-red-400">O link do convite está incompleto.</p> : user ? (
          <>
            <p className="mt-3 text-sm text-dim">Você está conectado como <strong className="text-white">{user.email}</strong>. O convite só pode ser aceito pela conta com o mesmo e-mail.</p>
            <Button className="mt-5" onClick={() => accept.mutate()} disabled={accept.isPending} data-testid="admin-invite-accept-button">
              {accept.isPending ? "Validando..." : "Aceitar convite"}
            </Button>
          </>
        ) : (
          <>
            <p className="mt-3 text-sm text-dim">Entre ou crie uma conta usando o e-mail que recebeu o convite. Depois, abra este link novamente para aceitar.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button render={<Link to="/login" />}>Entrar</Button>
              <Button variant="outline" render={<Link to="/sign-up" />}>Criar conta</Button>
            </div>
          </>
        )}
      </Panel>
    </div>
  );
}
