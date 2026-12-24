import { useRef } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Show } from "@clerk/react";
import { apiGet, ApiError } from "@/lib/api";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { WorkspaceProvider, useWorkspace } from "@/shared/WorkspaceContext";
import { SubscriptionProvider } from "@/shared/SubscriptionContext";
import { TabsProvider } from "@/shared/TabsContext";
import { useTheme } from "@/shared/theme";
import { BRAND } from "@/constants/products";
import type { Profile } from "@/shared/types";
import { Sidebar } from "./Sidebar";
import { ActivityBar } from "@/components/workbench/ActivityBar";
import { TabBar } from "@/components/workbench/TabBar";
import { StatusBar } from "@/components/workbench/StatusBar";

export default function AppShell() {
  return (
    <>
      <Show when="signed-in">
        <ProfileGate />
      </Show>
      <Show when="signed-out">
        <Navigate to="/sign-in" replace />
      </Show>
    </>
  );
}

function ProfileGate() {
  const me = useQuery({
    queryKey: ["me"],
    queryFn: () => apiGet<Profile>("/me"),
    retry: (n, e) => !(e instanceof ApiError && e.status === 404) && n < 2,
  });
  const admin = useQuery({ queryKey: ["admin-check"], queryFn: () => apiGet<{ is_admin: boolean }>("/admin/check"), staleTime: 300_000 });
  if (admin.data?.is_admin) return <Navigate to="/admin" replace />;
  if (me.isError && me.error instanceof ApiError && me.error.status === 404) return admin.data ? <Navigate to="/onboarding" replace /> : null;
  if (!me.data)
    return (
      <div className="flex min-h-screen items-center justify-center bg-page" data-testid="app-loading">
        <img src={BRAND.logo} alt="Carregando xesma" className="size-14 animate-pulse" />
      </div>
    );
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

function Workbench() {
  useTheme();
  const { collapsed, drawerOpen, setDrawerOpen, sidebarWidth, setSidebarWidth } = useWorkspace();
  const drag = useRef<{ x: number; w: number } | null>(null);
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-page text-[#CCCCCC]">
      <div className="flex min-h-0 flex-1">
        <ActivityBar />
        {!collapsed && (
          <>
            <aside className="hidden shrink-0 lg:block" style={{ width: sidebarWidth }} data-testid="explorer-panel">
              <Sidebar />
            </aside>
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Redimensionar explorer"
              tabIndex={0}
              className="hidden w-1 shrink-0 cursor-col-resize bg-line transition-colors hover:bg-accent-bar focus-visible:bg-accent-bar lg:block"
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
            />
          </>
        )}
        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetContent side="left" showCloseButton={false} className="w-[88vw] max-w-[320px] border-line bg-panel p-0" data-testid="mobile-drawer">
            <SheetTitle className="sr-only">Explorer</SheetTitle>
            <Sidebar onNavigate={() => setDrawerOpen(false)} />
          </SheetContent>
        </Sheet>
        <div className="flex min-w-0 flex-1 flex-col bg-page">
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
