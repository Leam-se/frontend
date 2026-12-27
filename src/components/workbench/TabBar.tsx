import { useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useTabs } from "@/shared/TabsContext";
import { cn } from "@/lib/utils";
import { tabMeta } from "./tabMeta";

export function TabBar({ onMenu }: { onMenu: () => void }) {
  const { tabs, active, close } = useTabs();
  const navigate = useNavigate();
  return (
    <div className={cn("flex h-11 shrink-0 items-stretch border-b border-line bg-panel lg:h-9", tabs.length === 0 && "lg:hidden")} data-testid="tab-bar" role="tablist">
      <button className="grid w-12 shrink-0 place-items-center text-dim hover:text-white lg:hidden" onClick={onMenu} aria-label="Abrir explorer" data-testid="mobile-menu-button">
        <Menu className="size-5" />
      </button>
      <div className="scroll-thin flex min-w-0 flex-1 overflow-x-auto">
        {tabs.map((t) => {
          const m = tabMeta(t);
          const on = t === active;
          return (
            <div
              key={t}
              role="tab"
              aria-selected={on}
              className={cn(
                "group relative flex shrink-0 cursor-pointer items-center gap-2 border-r border-line pl-3 pr-1.5 text-[13px] transition-colors",
                on ? "bg-page text-white" : "bg-panel text-dim hover:text-white",
              )}
              onClick={() => navigate(t)}
              onAuxClick={(e) => e.button === 1 && close(t)}
              data-testid={`tab-${t.replace(/\//g, "-").slice(1)}`}
            >
              {on && <span className="absolute inset-x-0 top-0 h-px bg-accent-bar" />}
              <m.icon className="size-3.5" style={{ color: m.color }} />
              <span className="whitespace-nowrap">{m.title}</span>
              <span className="hidden whitespace-nowrap text-[11px] text-dim xl:inline">{m.hint}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  close(t);
                }}
                className={cn("grid size-5 place-items-center rounded hover:bg-line-2", on ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100")}
                aria-label={`Fechar ${m.title}`}
                data-testid={`tab-close-${t.replace(/\//g, "-").slice(1)}`}
              >
                <X className="size-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
