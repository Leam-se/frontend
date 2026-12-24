import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { apiGet } from "@/lib/api";
import type { ProviderStatus } from "./types";

/** Tells the customer whether real sending is live; until the provider key is accepted nothing is sent. */
export function ProviderBanner() {
  const q = useQuery({ queryKey: ["email-provider-status"], queryFn: () => apiGet<ProviderStatus>("/email/provider-status"), refetchInterval: 60_000 });
  const s = q.data;
  if (!s) return null;
  if (s.valid) {
    return (
      <p className="mb-4 flex items-center gap-2 text-xs text-emerald" data-testid="email-provider-ok">
        <CheckCircle2 className="size-3.5" /> Envio real ativo pelo provedor {s.provider}
      </p>
    );
  }
  return (
    <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-sm text-amber-100" data-testid="email-provider-missing">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" />
      <span>
        <strong>Envio ainda não ativo:</strong> {s.message}. Domínios, envios, automações e faturamento começam a funcionar
        assim que a chave do provedor de e-mail for adicionada pelo dono da plataforma. Nenhum e-mail é enviado nem cobrado até lá.
      </span>
    </div>
  );
}
