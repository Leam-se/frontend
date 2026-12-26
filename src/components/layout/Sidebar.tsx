import { useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { Bell, Check, ChevronDown, ChevronRight, Folder, Lock, Download, FileText, LayoutDashboard, LifeBuoy, LogOut, Palette, PanelLeftClose } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { THEMES, useTheme } from "@/shared/theme";
import { useAuthMe } from "@/shared/auth";
import { endSession } from "@/lib/session";
import { CATEGORIES, PRODUCTS, type ProductId } from "@/constants/products";
import { useSubscriptions, type ProductStatus } from "@/shared/SubscriptionContext";
import { useWorkspace } from "@/shared/WorkspaceContext";
import { cn } from "@/lib/utils";
import { ComingSoonDialog } from "./ComingSoonDialog";

function StatusMark({ status, id }: { status: ProductStatus; id: string }) {
  if (status === "active")
    return <span className="size-2 rounded-full bg-emerald animate-pulse-dot" title="Ativo" data-testid={`status-active-${id}`} />;
  if (status === "available")
    return <Lock className="size-3.5 text-amber-400" aria-label="Disponível para assinar" data-testid={`status-available-${id}`} />;
  return <Lock className="size-3.5 text-[#6E7681]" aria-label="Em breve" data-testid={`status-soon-${id}`} />;
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { statusOf, planOf, subs, history } = useSubscriptions();
  const { profile, setCollapsed } = useWorkspace();
  const [theme, setTheme] = useTheme();
  const { user } = useAuthMe();
  const initials = (profile.full_name || user?.email || "x").split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const location = useLocation();
  const navigate = useNavigate();
  const current = location.pathname.split("/")[2] as ProductId | undefined;
  const [openCats, setOpenCats] = useState<Record<string, boolean>>({ 0: true, 1: true, 2: true });
  const [expanded, setExpanded] = useState<ProductId | null>(current ?? "link_bio");
  const [soon, setSoon] = useState<ProductId | null>(null);

  const clickProduct = (id: ProductId) => {
    const st = statusOf(id);
    if (st === "soon") return setSoon(id);
    setExpanded((open) => open === id ? null : id);
  };

  const exportCsv = () => {
    const rows = [["produto", "status", "plano"], ...Object.values(PRODUCTS).map((p) => [p.name, statusOf(p.id), subs.find((s) => s.product === p.id)?.plan_id ?? (p.id === "link_bio" ? "free" : "")])];
    const blob = new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "xesma-produtos.csv";
    a.click();
  };

  return (
    <div className="group/sidebar flex h-full w-full flex-col bg-panel" data-testid="sidebar">
      <div className="flex h-10 shrink-0 items-center justify-between gap-1 px-2 text-[11px] font-semibold uppercase tracking-wider text-dim">
        <div className="flex items-center gap-1">
          {!onNavigate && (
            <button
              onClick={() => setCollapsed(true)}
              className="grid size-7 place-items-center rounded text-dim opacity-0 transition-opacity duration-150 hover:bg-line hover:text-white focus-visible:opacity-100 group-hover/sidebar:opacity-100"
              aria-label="Ocultar módulos" title="Ocultar módulos" data-testid="sidebar-collapse-button"
            >
              <PanelLeftClose className="size-4" />
            </button>
          )}
          <span className="pl-1">Módulos</span>
        </div>
        <div className="flex items-center gap-0.5 normal-case tracking-normal">
          <Popover>
            <PopoverTrigger className="relative grid size-7 place-items-center rounded transition-colors hover:bg-line hover:text-white" aria-label="Notificações" title="Notificações" data-testid="sidebar-notifications">
              <Bell className="size-4" />
              {history.length > 0 && <span className="absolute right-1 top-1 size-1.5 rounded-full bg-accent-bar" />}
            </PopoverTrigger>
            <PopoverContent side="right" align="start" className="w-72 border-line bg-elevated p-0">
              <p className="border-b border-line px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-white">Notificações</p>
              <ul className="max-h-72 overflow-y-auto p-2 text-sm" data-testid="sidebar-notifications-list">
                {history.length === 0 && <li className="px-2 py-3 text-dim">Nada por aqui ainda.</li>}
                {history.slice(0, 8).map((h) => (
                  <li key={h.id} className="rounded px-2 py-2 text-[#CCCCCC] hover:bg-line">
                    <b className="text-white">{PRODUCTS[h.product as ProductId]?.name}</b> · {h.action.replace("_", " ")} ({h.plan_id})
                    <div className="text-xs text-dim">{new Date(h.at).toLocaleString()}</div>
                  </li>
                ))}
              </ul>
            </PopoverContent>
          </Popover>
          <button onClick={exportCsv} className="grid size-7 place-items-center rounded transition-colors hover:bg-line hover:text-white" title="Exportar produtos em CSV" aria-label="Exportar produtos em CSV" data-testid="sidebar-export-csv">
            <Download className="size-4" />
          </button>
        </div>
      </div>
      <div className="flex items-center gap-2 px-3 pb-2 text-[11px] font-bold uppercase tracking-wide text-white">
        <ChevronDown className="size-3.5" />
        <span className="truncate" data-testid="workspace-name">{profile.company_name}</span>
        <span className="rounded bg-emerald/15 px-1 text-[9px] text-emerald">ATIVO</span>
      </div>
      <div className="space-y-px px-2 pb-2">
        {([["/app/painel", "Painel", LayoutDashboard, "#0097B2", "sidebar-home-link"], ["/app/suporte", "Suporte", LifeBuoy, "#F472B6", "sidebar-support-link"]] as const).map(([to, label, Icon, color, tid]) => (
          <NavLink key={to} to={to} onClick={onNavigate} className={({ isActive }) => cn("flex items-center gap-2 rounded px-3 py-1 text-[13px] transition-colors", isActive ? "bg-line-2/60 text-white" : "text-[#CCCCCC] hover:bg-line")} data-testid={tid}>
            <Icon className="size-4" style={{ color }} /> {label}
          </NavLink>
        ))}
      </div>
      <nav className="scroll-thin flex-1 overflow-y-auto px-2 pb-3" aria-label="Produtos">
        {CATEGORIES.map((cat, ci) => (
          <div key={cat.name} className="mb-2">
            <button
              onClick={() => setOpenCats((o) => ({ ...o, [ci]: !o[ci] }))}
              className="flex w-full items-center gap-2 rounded px-2 py-1 text-[13px] font-semibold text-white transition-colors hover:bg-line"
              data-testid={`sidebar-category-${ci}`}
            >
              {openCats[ci] ? <ChevronDown className="size-4 text-dim" /> : <ChevronRight className="size-4 text-dim" />}
              <Folder className="size-4" style={{ color: cat.color }} fill={cat.color} />
              <span className="truncate">{cat.name}</span>
            </button>
            {openCats[ci] && (
              <ul className="mt-0.5 space-y-0.5">
                {cat.items.map((id) => {
                  const p = PRODUCTS[id];
                  const st = statusOf(id);
                  const isOpen = expanded === id && st !== "soon";
                  const isCurrent = current === id;
                  return (
                    <li key={id}>
                      <button
                        onClick={() => clickProduct(id)}
                        className={cn(
                          "group flex w-full items-center gap-2 rounded border border-transparent py-1 pl-5 pr-3 text-[13px] transition-colors",
                          isCurrent ? "border-accent-bar/60 bg-line-2/40 text-white" : "text-[#CCCCCC] hover:bg-line",
                          st === "soon" && "text-dim",
                        )}
                        data-testid={`sidebar-product-${id}`}
                      >
                        <ChevronDown className={cn("size-3.5 text-dim transition-transform", !isOpen && "-rotate-90")} />
                        <p.icon className="size-4 shrink-0" style={{ color: p.color }} />
                        <span className="flex-1 truncate text-left">{p.name}</span>
                        <StatusMark status={st} id={id} />
                      </button>
                      {isOpen && (
                        <ul className="relative ml-7 space-y-px border-l border-line-2 pl-2">
                          {p.tabs.map((t) => (
                            <li key={t.slug}>
                              <NavLink
                                to={`/app/${id}/${t.slug}`}
                                onClick={onNavigate}
                                className={({ isActive }) =>
                                  cn(
                                    "flex items-center gap-2 rounded px-2 py-1 text-[13px] transition-colors",
                                    isActive ? "bg-line-2/60 text-white" : "text-dim hover:bg-line hover:text-white",
                                  )
                                }
                                data-testid={`sidebar-tab-${id}-${t.slug}`}
                              >
                                <FileText className="size-3.5 shrink-0" style={{ color: p.color }} />
                                <span className="flex-1 truncate">{t.label}</span>
                                {(st === "available" && t.slug !== "assinatura" ||
                                  id === "rh" && planOf("rh") === "diario" && !["curriculos", "assinatura"].includes(t.slug)) &&
                                  <Lock className="size-3 text-amber-400/70" />}
                              </NavLink>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ))}
      </nav>

      <div className="flex items-center gap-3 border-t border-line px-3 py-2.5" data-testid="sidebar-profile">
        <button onClick={() => navigate("/app/perfil")} onClickCapture={onNavigate} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left transition-colors hover:bg-line/50" data-testid="sidebar-profile-button">
          {user?.picture ? (
            <img src={user.picture} alt="" className="size-8 shrink-0 rounded-full" referrerPolicy="no-referrer" data-testid="sidebar-avatar" />
          ) : (
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-bar/20 text-xs font-semibold text-white" data-testid="sidebar-avatar">{initials}</span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-white" data-testid="sidebar-user-name">{profile.full_name}</p>
            <p className="truncate text-[11px] text-dim" data-testid="sidebar-user-email">{user?.email ?? `${profile.doc_type} ${profile.doc_masked}`}</p>
          </div>
        </button>
        <Popover>
          <PopoverTrigger className="rounded p-1.5 text-dim transition-colors hover:bg-line hover:text-white" aria-label="Tema de cores" title="Tema de cores" data-testid="sidebar-theme">
            <Palette className="size-4" />
          </PopoverTrigger>
          <PopoverContent side="top" align="end" className="w-56 border-line bg-elevated p-1">
            <p className="px-2 py-1.5 text-[11px] uppercase tracking-wider text-dim">Tema de cores</p>
            {THEMES.map((t) => (
              <button key={t.id} onClick={() => setTheme(t.id)} className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-sm text-[#CCCCCC] hover:bg-line hover:text-white" data-testid={`theme-option-${t.id}`}>
                {t.label}
                {theme === t.id && <Check className="size-4 text-accent-bar" />}
              </button>
            ))}
          </PopoverContent>
        </Popover>
        <button onClick={() => endSession("/")} className="rounded p-1.5 text-dim transition-colors hover:bg-line hover:text-white" aria-label="Sair" title="Sair" data-testid="sidebar-logout">
          <LogOut className="size-4" />
        </button>
      </div>
      <ComingSoonDialog product={soon} onClose={() => setSoon(null)} />
    </div>
  );
}
