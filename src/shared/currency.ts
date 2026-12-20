import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useLocalStore } from "@/hooks/useLocalStore";
import type { GeoOut } from "./types";

export type CurrencyCode = "BRL" | "USD" | "EUR" | "AOA";

export const CURRENCIES: { code: CurrencyCode; label: string; flag: string; locale: string }[] = [
  { code: "BRL", label: "Real", flag: "🇧🇷", locale: "pt-BR" },
  { code: "USD", label: "Dólar", flag: "🇺🇸", locale: "en-US" },
  { code: "EUR", label: "Euro", flag: "🇪🇺", locale: "pt-PT" },
  { code: "AOA", label: "Kwanza", flag: "🇦🇴", locale: "pt-AO" },
];

// Same BRL->X rates as backend/lib/catalog.py RATES (used only for local catalog prices in Link na Bio).
export const RATES: Record<CurrencyCode, number> = { BRL: 1, USD: 0.18, EUR: 0.16, AOA: 160 };

const EURO_TZ = /^Europe\//;

export function detectCurrencyFromBrowser(): CurrencyCode {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  const lang = navigator.language || "";
  if (tz === "Africa/Luanda" || lang.endsWith("-AO")) return "AOA";
  if (tz.startsWith("America/Sao_Paulo") || /America\/(Fortaleza|Recife|Bahia|Manaus|Belem|Cuiaba|Porto_Velho|Boa_Vista|Campo_Grande|Araguaina|Maceio|Rio_Branco|Noronha)/.test(tz) || lang === "pt-BR") return "BRL";
  if (EURO_TZ.test(tz) && !/London|Zurich|Oslo|Stockholm|Copenhagen|Warsaw|Prague|Budapest|Moscow|Kiev|Kyiv|Istanbul/.test(tz)) return "EUR";
  return "USD";
}

export function formatMoney(cents: number, code: string) {
  const c = CURRENCIES.find((x) => x.code === code.toUpperCase());
  if (code.toUpperCase() === "AOA") return `Kz ${(cents / 100).toLocaleString("pt-AO", { maximumFractionDigits: 0 })}`;
  return new Intl.NumberFormat(c?.locale ?? "en-US", { style: "currency", currency: code.toUpperCase() }).format(cents / 100);
}

/** Global currency: manual choice > server geo (IP header) > browser timezone/locale. */
export function useCurrency(): [CurrencyCode, (c: CurrencyCode) => void, string | null] {
  const [choice, setChoice] = useLocalStore<CurrencyCode | null>("currency", () => null, true);
  const geo = useQuery({ queryKey: ["geo"], queryFn: () => apiGet<GeoOut>("/geo"), staleTime: Infinity, retry: false });
  const detected: CurrencyCode = geo.data?.country ? (geo.data.currency as CurrencyCode) : detectCurrencyFromBrowser();
  return [choice ?? detected, (c) => setChoice(c), geo.data?.country ?? null];
}
