import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { apiGet } from "@/lib/api";
import { buttonVariants } from "@/components/ui/button";
import { Logo } from "@/components/brand/Logo";
import type { PaymentStatusOut } from "@/shared/types";

export default function PaymentResult({ canceled = false }: { canceled?: boolean }) {
  const [params] = useSearchParams();
  const sid = params.get("session_id");
  const qc = useQueryClient();
  const [tries, setTries] = useState(0);
  const q = useQuery({
    queryKey: ["payment-status", sid, tries],
    queryFn: () => apiGet<PaymentStatusOut>(`/payments/status/${sid}`),
    enabled: !!sid && !canceled,
    retry: false,
  });
  const paid = q.data?.payment_status === "paid" || q.data?.status === "complete";
  useEffect(() => {
    if (paid) {
      qc.invalidateQueries({ queryKey: ["subscriptions"] });
      return;
    }
    if (!q.data || tries >= 6) return;
    const t = setTimeout(() => setTries((n) => n + 1), 2000);
    return () => clearTimeout(t);
  }, [paid, q.data, tries, qc]);

  const state = canceled ? "canceled" : paid ? "paid" : q.isError || tries >= 6 ? "unknown" : "loading";
  const dest = q.data?.product ? `/app/${q.data.product}/painel` : "/app";
  return (
    <div className="grid min-h-screen place-items-center bg-page px-5">
      <div className="w-full max-w-md rounded-2xl border border-line bg-panel p-8 text-center animate-rise" data-testid="payment-result">
        <div className="mb-6 flex justify-center"><Logo /></div>
        {state === "loading" && <Loader2 className="mx-auto size-10 animate-spin text-cyan" />}
        {state === "paid" && <CheckCircle2 className="mx-auto size-12 text-emerald" />}
        {(state === "canceled" || state === "unknown") && <XCircle className="mx-auto size-12 text-amber-400" />}
        <h1 className="mt-4 font-heading text-2xl font-semibold text-white" data-testid="payment-result-title">
          {state === "loading" && "Confirmando pagamento…"}
          {state === "paid" && "Assinatura ativada!"}
          {state === "canceled" && "Pagamento cancelado"}
          {state === "unknown" && "Pagamento ainda não confirmado"}
        </h1>
        <p className="mt-2 text-sm text-dim">
          {state === "paid" ? "O produto já está liberado no seu painel." : state === "canceled" ? "Nenhuma cobrança foi feita." : "Se você concluiu o pagamento, ele aparecerá em instantes."}
        </p>
        <Link to={dest} className={`${buttonVariants()} mt-6 w-full`} data-testid="payment-result-continue">Ir para o painel</Link>
      </div>
    </div>
  );
}
