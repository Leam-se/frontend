import { useEffect } from "react";
import { useLocalStore } from "@/hooks/useLocalStore";

export type ThemeId = "dark" | "xesma" | "hc";

export const THEMES: { id: ThemeId; label: string }[] = [
  { id: "dark", label: "Dark+ (padrão)" },
  { id: "xesma", label: "xesma Petróleo" },
  { id: "hc", label: "Alto contraste" },
];

/** Workbench colour theme, persisted per browser and applied to <html data-theme>. */
export function useTheme() {
  const [theme, setTheme] = useLocalStore<ThemeId>("theme", () => "dark", true);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  return [theme, setTheme] as const;
}
