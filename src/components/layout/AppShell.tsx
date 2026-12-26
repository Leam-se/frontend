import { useRef } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { PanelLeftOpen } from "lucide-react";
import { useAuthMe } from "@/shared/auth";
import { apiGet, ApiError } from "@/lib/api";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { WorkspaceProvider, useWorkspace } from "@/shared/WorkspaceContext";
import { SubscriptionProvider } from "@/shared/SubscriptionContext";
import { TabsProvider } from "@/shared/TabsContext";
import { useTheme } from "@/shared/theme";
import { BRAND } from "@/constants/products";
import type { Profile } from "@/shared/types";
import { Sidebar } from "./Sidebar";
import { TabBar } from "@/components/workbench/TabBar";
import { StatusBar } from "@/components/workbench/StatusBar";

export default function AppShell() {
  const { loading, signedIn } = useAuthMe();
  if (loading) return <Splash />;
  return signedIn ? <ProfileGate /> : <Navigate to="/login" replace />;
}

function ProfileGate() {
  const me = useQuery({
    queryKey: ["me"],
    queryFn: () => apiGet<Profile | null>("/me"),
    retry: (n, e) => !(e instanceof ApiError && e.status === 404) && n < 2,
  });
  const admin = useQuery({ queryKey: ["admin-check"], queryFn: () => apiGet<{ is_admin: boolean }>("/admin/check"), staleTime: 300_000 });
  if (admin.data?.is_admin) return <Navigate to="/admin" replace />;
  if (me.isSuccess && me.data === null) return admin.data ? <Navigate to="/onboarding" replace /> : null;
  if (!me.data) return <Splash />;
  return (
    <WorkspaceProvider profile={me.data}>
      <SubscriptionProvider>
        <TabsProvider>
          <Workbench />
        </TabsProvider>
      </SubscriptionProvider>
    </WorkspaceProvider>
  );
}

function Splash() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-page" data-testid="app-loading">
      <img src={BRAND.logo} alt="Carregando xesma" className="size-14 animate-pulse rounded-xl" />
    </div>
  );
}

function Workbench() {
  useTheme();
  const { collapsed, setCollapsed, drawerOpen, setDrawerOpen, sidebarWidth, setSidebarWidth } = useWorkspace();
  const drag = useRef<{ x: number; w: number } | null>(null);
  // Split view like VS Code: the module explorer and the editor are two separate surfaces with a visible resizer.
  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-activity text-[#CCCCCC]">
      <div className="flex min-h-0 w-full flex-1 gap-0">
        {collapsed ? (
          <div className="group/rail relative hidden w-2 shrink-0 lg:block" data-testid="explorer-rail">
            <button
              onClick={() => setCollapsed(false)}
              className="absolute left-0 top-2 z-20 grid size-8 place-items-center rounded-md border border-line bg-elevated text-dim opacity-0 shadow-lg transition-[opacity,transform] duration-150 hover:text-white focus-visible:opacity-100 group-hover/rail:translate-x-1 group-hover/rail:opacity-100"
              aria-label="Mostrar módulos" title="Mostrar módulos" data-testid="explorer-open-button"
            >
              <PanelLeftOpen className="size-4" />
            </button>
          </div>
        ) : (
          <>
            <aside className="hidden shrink-0 overflow-hidden border-r border-line bg-panel lg:block" style={{ width: sidebarWidth }} data-testid="explorer-panel">
              <Sidebar />
            </aside>
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Redimensionar painel de módulos"
              tabIndex={0}
              className="group/split hidden w-2 shrink-0 cursor-col-resize items-center justify-center lg:flex"
              onPointerDown={(e) => {
                drag.current = { x: e.clientX, w: sidebarWidth };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => drag.current && setSidebarWidth(drag.current.w + e.clientX - drag.current.x)}
              onPointerUp={() => (drag.current = null)}
              onKeyDown={(e) => {
                if (e.key === "ArrowLeft") setSidebarWidth(sidebarWidth - 16);
                if (e.key === "ArrowRight") setSidebarWidth(sidebarWidth + 16);
              }}
              data-testid="explorer-resize-handle"
            >
              <span className="h-10 w-0.5 rounded-full bg-line-2 transition-colors group-hover/split:bg-accent-bar group-focus-visible/split:bg-accent-bar" />
            </div>
          </>
        )}
        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetContent side="left" showCloseButton={false} className="w-[88vw] max-w-[320px] border-line bg-panel p-0" data-testid="mobile-drawer">
            <SheetTitle className="sr-only">Módulos</SheetTitle>
            <Sidebar onNavigate={() => setDrawerOpen(false)} />
          </SheetContent>
        </Sheet>
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-page" data-testid="editor-surface">
          <TabBar onMenu={() => setDrawerOpen(true)} />
          <main className="scroll-thin min-w-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-6 sm:px-6 lg:px-10 lg:py-8" data-testid="app-main">
            <Outlet />
          </main>
        </div>
      </div>
      <StatusBar />
    </div>
  );
}
