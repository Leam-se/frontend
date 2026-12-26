import { Ban, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PRODUCTS, type ProductId } from "@/constants/products";
import { useSubscriptions } from "@/shared/SubscriptionContext";
import { useWorkspace } from "@/shared/WorkspaceContext";
import { formatMoney } from "@/shared/currency";
import { PageHeader, Panel } from "./ui";
import { PlanGrid } from "./PlanGrid";

const ACTION: Record<string, string> = { ativado_teste: "Ativado (modo teste)", pago_stripe: "Pago via Stripe", cancelado: "Cancelado" };

export function SubscriptionTab({ product }: { product: ProductId }) {
  const { subOf, history, cancel, busy, plans } = useSubscriptions();
  const { currency } = useWorkspace();
  const p = PRODUCTS[product];
  const sub = subOf(product);
  const hist = history.filter((h) => h.product === product);
  const planName = (id: string) => plans.find((x) => x.product === product && x.plan_id === id)?.name ?? id;

  return (
    <div className="animate-rise">
      <PageHeader title={`Assinatura · ${p.name}`} subtitle="Gerencie o plano deste produto. Cada produto da xesma tem sua própria assinatura." />
      <Panel className="mb-6" data-testid="current-plan-panel">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-dim">Plano atual</p>
            <p className="mt-1 font-heading text-xl font-semibold text-white" data-testid="current-plan-name">
              {sub ? planName(sub.plan_id) : product === "link_bio" ? "Grátis" : "Nenhum — produto bloqueado"}
            </p>
            {sub && (
              <p className="mt-1 text-sm text-dim">
                {sub.source === "stripe" ? "Cobrança recorrente via Stripe" : "Modo teste"} ·{" "}
                {sub.expires_at ? `válido até ${new Date(sub.expires_at).toLocaleDateString()}` : "renovação automática"}
              </p>
            )}
          </div>
          {sub && (
            <Button variant="outline" disabled={busy} onClick={() => confirm("Cancelar esta assinatura?") && cancel(product)} data-testid="cancel-subscription-button">
              <Ban className="size-4" /> Cancelar assinatura
            </Button>
          )}
        </div>
      </Panel>
      <h2 className="mb-4 font-heading text-lg font-semibold text-white">{sub ? "Trocar de plano" : "Escolha um plano"}</h2>
      <PlanGrid product={product} currency={currency} />
      <h2 className="mb-3 mt-10 flex items-center gap-2 font-heading text-lg font-semibold text-white">
        <History className="size-4 text-dim" /> Histórico
      </h2>
      <Panel className="p-0 sm:p-0">
        {hist.length === 0 ? (
          <p className="p-5 text-sm text-dim">Nenhum evento ainda.</p>
        ) : (
          <ul className="divide-y divide-line" data-testid="subscription-history">
            {hist.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
                <span className="text-white">{ACTION[h.action] ?? h.action} · {planName(h.plan_id)}</span>
                <span className="text-dim">
                  {h.amount_cents ? `${formatMoney(h.amount_cents, h.currency)} · ` : ""}
                  {new Date(h.at).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
