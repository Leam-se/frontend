import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useLocalStore } from "@/hooks/useLocalStore";

interface TabsCtx {
  tabs: string[];
  active: string;
  close: (path: string) => void;
  closeAll: () => void;
}

const Ctx = createContext<TabsCtx | null>(null);

/** VS Code-style editor tabs: every opened /app/... route becomes a closable tab. */
export function TabsProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const closedPath = useRef<string | null>(null);
  const [stored, setTabs] = useLocalStore<string[]>("open-tabs", () => []);
  const tabs = [...new Set(stored)];
  const isFile = pathname.startsWith("/app/") && pathname.split("/").filter(Boolean).length >= 2;

  useEffect(() => {
    if (!isFile) {
      closedPath.current = null;
      return;
    }
    if (closedPath.current === pathname) {
      closedPath.current = null;
      return;
    }
    closedPath.current = null;
    setTabs((t) => (t.includes(pathname) ? t : [...t, pathname]));
  }, [isFile, pathname, setTabs]);

  const close = (path: string) => {
    const idx = tabs.indexOf(path);
    const next = tabs.filter((t) => t !== path);
    setTabs(next);
    if (path === pathname) {
      closedPath.current = path;
      navigate(next[Math.min(idx, next.length - 1)] ?? "/app");
    }
  };
  const closeAll = () => {
    setTabs([]);
    navigate("/app");
  };
  return <Ctx.Provider value={{ tabs, active: pathname, close, closeAll }}>{children}</Ctx.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTabs() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useTabs outside TabsProvider");
  return c;
}
