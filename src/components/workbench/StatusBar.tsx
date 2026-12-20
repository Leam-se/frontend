import { GitBranch, Globe, Palette } from "lucide-react";
import { useWorkspace } from "@/shared/WorkspaceContext";
import { useSubscriptions } from "@/shared/SubscriptionContext";
import { THEMES, useTheme } from "@/shared/theme";
import { PRODUCTS } from "@/constants/products";

export function StatusBar() {
  const { profile, currency } = useWorkspace();
  const { statusOf } = useSubscriptions();
  const [theme] = useTheme();
  const active = Object.values(PRODUCTS).filter((p) => p.ready && statusOf(p.id) === "active").length;
  return (
    <footer className="flex h-6 shrink-0 items-center gap-4 bg-statusbar px-3 text-[12px] text-white" data-testid="status-bar">
      <span className="flex items-center gap-1.5"><GitBranch className="size-3.5" />{profile.company_name}</span>
      <span className="hidden sm:inline">{active} produtos ativos</span>
      <span className="flex-1" />
      <span className="flex items-center gap-1.5" data-testid="status-currency"><Globe className="size-3.5" />{profile.country === "OTHER" ? "Internacional" : profile.country} · {currency}</span>
      <span className="hidden items-center gap-1.5 sm:flex"><Palette className="size-3.5" />{THEMES.find((t) => t.id === theme)?.label}</span>
    </footer>
  );
}
