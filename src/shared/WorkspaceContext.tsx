import { createContext, useContext, useState, type ReactNode } from "react";
import type { Profile } from "./types";
import type { CurrencyCode } from "./currency";
import { useLocalStore } from "@/hooks/useLocalStore";

interface WorkspaceCtx {
  profile: Profile;
  /** Account currency, fixed by the country chosen at onboarding. */
  currency: CurrencyCode;
  drawerOpen: boolean;
  setDrawerOpen: (v: boolean) => void;
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
  sidebarWidth: number;
  setSidebarWidth: (w: number) => void;
}

const Ctx = createContext<WorkspaceCtx | null>(null);

export const SIDEBAR_MIN = 200;
export const SIDEBAR_MAX = 520;

export function WorkspaceProvider({ profile, children }: { profile: Profile; children: ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useLocalStore<boolean>("explorer-collapsed", () => false, true);
  const [sidebarWidth, setWidth] = useLocalStore<number>("explorer-width", () => 290, true);
  const setSidebarWidth = (w: number) => setWidth(Math.round(Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, w))));
  return (
    <Ctx.Provider
      value={{ profile, currency: (profile.currency || "USD") as CurrencyCode, drawerOpen, setDrawerOpen, collapsed, setCollapsed, sidebarWidth, setSidebarWidth }}
    >
      {children}
    </Ctx.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useWorkspace() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useWorkspace outside WorkspaceProvider");
  return c;
}
