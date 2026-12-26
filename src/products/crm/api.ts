import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiGet } from "@/lib/api";
import { formatMoney } from "@/shared/currency";
import { useWorkspace } from "@/shared/WorkspaceContext";
import type { Company, Contact, Pipeline, Seller } from "./types";

export const usePipelines = () => useQuery({ queryKey: ["crm", "pipelines"], queryFn: () => apiGet<Pipeline[]>("/crm/pipelines") });
export const useContacts = () => useQuery({ queryKey: ["crm", "contacts"], queryFn: () => apiGet<Contact[]>("/crm/contacts") });
export const useCompanies = () => useQuery({ queryKey: ["crm", "companies"], queryFn: () => apiGet<Company[]>("/crm/companies") });
export const useSellers = () => useQuery({ queryKey: ["crm", "sellers"], queryFn: () => apiGet<Seller[]>("/crm/sellers") });

export function useMoney() {
  const { currency } = useWorkspace();
  return { fmt: (c: number) => formatMoney(c, currency), currency };
}

/** Shows what the automations did after a create/move. */
export function announce(results: string[] | undefined) {
  results?.forEach((r) => toast.info(`Automação: ${r}`));
}

export const toCents = (v: string) => Math.round((parseFloat(v.replace(",", ".")) || 0) * 100);
export const fromCents = (c: number) => (c / 100).toFixed(2);
export const select = "h-9 w-full rounded-lg border border-line-2 bg-page px-2 text-sm text-white focus:border-cyan focus:outline-none";
