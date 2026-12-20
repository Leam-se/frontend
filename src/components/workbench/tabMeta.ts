import type { LucideIcon } from "lucide-react";
import { LayoutDashboard, LifeBuoy, FileCode2 } from "lucide-react";
import { PRODUCTS, type ProductId } from "@/constants/products";

/** Title, icon and colour of an editor tab from its route. */
export function tabMeta(path: string): { title: string; hint: string; icon: LucideIcon; color: string } {
  const [, , a, b] = path.split("/");
  if (a === "painel") return { title: "Painel unificado", hint: "xesma", icon: LayoutDashboard, color: "#0097B2" };
  if (a === "suporte") return { title: "Suporte", hint: "xesma", icon: LifeBuoy, color: "#F472B6" };
  const p = PRODUCTS[a as ProductId];
  if (!p) return { title: path, hint: "", icon: FileCode2, color: "#9D9D9D" };
  const tab = p.tabs.find((t) => t.slug === (b ?? "painel"));
  return { title: tab?.label ?? "Painel", hint: p.name, icon: p.icon, color: p.color };
}
