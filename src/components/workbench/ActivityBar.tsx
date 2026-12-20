import { useNavigate } from "react-router-dom";
import { Bell, Files, LayoutDashboard, LifeBuoy, LogOut, Palette, Check } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { endSession } from "@/lib/session";
import { PRODUCTS, type ProductId } from "@/constants/products";
import { useSubscriptions } from "@/shared/SubscriptionContext";
import { useWorkspace } from "@/shared/WorkspaceContext";
import { THEMES, useTheme } from "@/shared/theme";
import { cn } from "@/lib/utils";

const btn = "relative flex h-12 w-12 items-center justify-center text-dim transition-colors hover:text-white";

export function ActivityBar() {
  const { collapsed, setCollapsed } = useWorkspace();
  const { history } = useSubscriptions();
  const [theme, setTheme] = useTheme();
  const navigate = useNavigate();
  return (
    <nav className="hidden w-12 shrink-0 flex-col bg-activity lg:flex" aria-label="Barra de atividades" data-testid="activity-bar">
      <button className={cn(btn, !collapsed && "text-white")} onClick={() => setCollapsed(!collapsed)} title="Explorer" aria-label="Mostrar/ocultar explorer" data-testid="activity-explorer">
        {!collapsed && <span className="absolute inset-y-0 left-0 w-0.5 bg-white" />}
        <Files className="size-6" strokeWidth={1.5} />
      </button>
      <button className={btn} onClick={() => navigate("/app/painel")} title="Painel unificado" aria-label="Painel unificado" data-testid="activity-dashboard">
        <LayoutDashboard className="size-6" strokeWidth={1.5} />
      </button>
      <Popover>
        <PopoverTrigger className={btn} aria-label="Notificações" data-testid="activity-notifications">
          <Bell className="size-6" strokeWidth={1.5} />
          {history.length > 0 && <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-accent-bar" />}
        </PopoverTrigger>
        <PopoverContent side="right" align="start" className="w-72 border-line bg-elevated p-0">
          <p className="border-b border-line px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-white">Notificações</p>
          <ul className="max-h-72 overflow-y-auto p-2 text-sm">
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
      <button className={btn} onClick={() => navigate("/app/suporte")} title="Suporte" aria-label="Suporte" data-testid="activity-support">
        <LifeBuoy className="size-6" strokeWidth={1.5} />
      </button>
      <div className="flex-1" />
      <Popover>
        <PopoverTrigger className={btn} aria-label="Tema de cores" title="Tema de cores" data-testid="activity-theme">
          <Palette className="size-6" strokeWidth={1.5} />
        </PopoverTrigger>
        <PopoverContent side="right" align="end" className="w-56 border-line bg-elevated p-1">
          <p className="px-2 py-1.5 text-[11px] uppercase tracking-wider text-dim">Tema de cores</p>
          {THEMES.map((t) => (
            <button key={t.id} onClick={() => setTheme(t.id)} className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-sm text-[#CCCCCC] hover:bg-line hover:text-white" data-testid={`theme-option-${t.id}`}>
              {t.label}
              {theme === t.id && <Check className="size-4 text-accent-bar" />}
            </button>
          ))}
        </PopoverContent>
      </Popover>
      <button className={btn} onClick={() => endSession("/")} title="Sair" aria-label="Sair" data-testid="activity-logout">
        <LogOut className="size-5" strokeWidth={1.5} />
      </button>
    </nav>
  );
}
