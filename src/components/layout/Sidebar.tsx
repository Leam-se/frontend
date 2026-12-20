import { useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, ChevronRight, Folder, Lock, Download, FileText, LayoutDashboard, LifeBuoy, LogOut } from "lucide-react";
import { UserButton } from "@clerk/react";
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
  const { statusOf, subs } = useSubscriptions();
  const { profile } = useWorkspace();
  const location = useLocation();
  const navigate = useNavigate();
  const current = location.pathname.split("/")[2] as ProductId | undefined;
  const [openCats, setOpenCats] = useState<Record<string, boolean>>({ 0: true, 1: true, 2: true });
  const [expanded, setExpanded] = useState<ProductId | null>(current ?? "link_bio");
  const [soon, setSoon] = useState<ProductId | null>(null);

  const clickProduct = (id: ProductId) => {
    const st = statusOf(id);
    if (st === "soon") return setSoon(id);
    setExpanded(expanded === id && current === id ? null : id);
    navigate(`/app/${id}/${st === "available" ? "assinatura" : "painel"}`);
    if (st === "active") onNavigate?.();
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
    <div className="flex h-full w-full flex-col bg-panel" data-testid="sidebar">
      <div className="flex h-9 shrink-0 items-center justify-between px-4 text-[11px] font-semibold uppercase tracking-wider text-dim">
        Explorer
        <button onClick={exportCsv} className="inline-flex items-center gap-1 normal-case tracking-normal transition-colors hover:text-white" title="Exportar produtos em CSV" data-testid="sidebar-export-csv">
          <Download className="size-3.5" /> CSV
        </button>
      </div>
      <div className="flex items-center gap-2 px-3 pb-2 text-[11px] font-bold uppercase tracking-wide text-white">
        <ChevronDown className="size-3.5" />
        <span className="truncate" data-testid="workspace-name">{profile.company_name}</span>
        <span className="rounded bg-emerald/15 px-1 text-[9px] text-emerald">ATIVO</span>
      </div>
      <div className="space-y-px px-2 pb-2">
        {([["/app/painel", "Painel unificado", LayoutDashboard, "#0097B2", "sidebar-home-link"], ["/app/suporte", "Suporte", LifeBuoy, "#F472B6", "sidebar-support-link"]] as const).map(([to, label, Icon, color, tid]) => (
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
                                {st === "available" && t.slug !== "assinatura" && <Lock className="size-3 text-amber-400/70" />}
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
        <UserButton />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-white" data-testid="sidebar-user-name">{profile.full_name}</p>
          <p className="truncate text-[11px] text-dim">{profile.doc_type} {profile.doc_masked} · {profile.currency}</p>
        </div>
        <button onClick={() => endSession("/")} className="rounded p-1.5 text-dim transition-colors hover:bg-line hover:text-white" aria-label="Sair" title="Sair" data-testid="sidebar-logout">
          <LogOut className="size-4" />
        </button>
      </div>
      <ComingSoonDialog product={soon} onClose={() => setSoon(null)} />
    </div>
  );
}
