import { useState } from "react";
import { Check, CreditCard, FlaskConical, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSubscriptions } from "@/shared/SubscriptionContext";
import { formatMoney, type CurrencyCode } from "@/shared/currency";
import type { Interval } from "@/shared/types";
import type { ProductId } from "@/constants/products";
import { cn } from "@/lib/utils";

const PER: Record<Interval, string> = { day: "/dia", week: "/semana", month: "/mês", year: "/ano" };

export function PlanGrid({ product, currency, publicMode = false, onPublicSelect }: {
  product: ProductId;
  currency: CurrencyCode;
  publicMode?: boolean;
  onPublicSelect?: () => void;
}) {
  const ctx = useSubscriptions();
  const plans = ctx.plans.filter((p) => p.product === product);
  const hasBoth = plans.some((p) => p.prices.some((x) => x.interval === "month") && p.prices.some((x) => x.interval === "year"));
  const [interval, setInterval] = useState<Interval>("month");
  const current = ctx.subOf(product);

  if (plans.length === 0) return <p className="text-sm text-dim">Carregando planos…</p>;

  return (
    <div data-testid={`plan-grid-${product}`}>
      {hasBoth && (
        <div className="mb-5 inline-flex rounded-lg border border-line bg-page p-1" data-testid="billing-toggle">
          {(["month", "year"] as Interval[]).map((iv) => (
            <button
              key={iv}
              onClick={() => setInterval(iv)}
              className={cn("rounded-md px-4 py-1.5 text-sm transition-colors", interval === iv ? "bg-emerald text-[#04130D] font-semibold" : "text-dim hover:text-white")}
              data-testid={`billing-toggle-${iv}`}
            >
              {iv === "month" ? "Mensal" : "Anual"}
              {iv === "year" && <span className="ml-1.5 text-[11px] opacity-80">desconto</span>}
            </button>
          ))}
        </div>
      )}
      <div className={cn("grid gap-4", plans.length >= 3 ? "md:grid-cols-3" : "md:grid-cols-2", plans.length === 1 && "md:max-w-md md:grid-cols-1")}>
        {plans.map((plan) => {
          const prices = plan.prices.filter((x) => x.currency === currency);
          const price = (hasBoth ? prices.find((x) => x.interval === interval) : undefined) ?? prices[0];
          if (!price) return null;
          const monthly = plan.prices.find((x) => x.currency === currency && x.interval === "month");
          const saving = price.interval === "year" && monthly ? Math.round((1 - price.amount_cents / (monthly.amount_cents * 12)) * 100) : 0;
          const isCurrent = current?.plan_id === plan.plan_id;
          return (
            <div
              key={plan.plan_id}
              className={cn(
                "relative flex flex-col rounded-2xl border bg-panel p-5 transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-0.5",
                plan.highlight ? "border-emerald/50 shadow-[0_0_30px_rgba(16,185,129,0.12)]" : "border-line hover:border-line-2",
              )}
              data-testid={`plan-card-${plan.plan_id}`}
            >
              {plan.highlight && (
                <span className="absolute -top-3 left-5 inline-flex items-center gap-1 rounded-full bg-emerald px-2.5 py-0.5 text-[11px] font-bold text-[#04130D]">
                  <Sparkles className="size-3" /> Recomendado
                </span>
              )}
              <p className="font-heading text-lg font-semibold text-white">{plan.name}</p>
              <p className="text-sm text-dim">{plan.tagline}</p>
              <p className="mt-4 font-heading text-3xl font-semibold text-white" data-testid={`plan-price-${plan.plan_id}`}>
                {formatMoney(price.amount_cents, price.currency)}
                <span className="text-sm font-normal text-dim">{PER[price.interval]}</span>
              </p>
              {saving > 0 && <p className="mt-1 text-xs font-semibold text-emerald">Economize {saving}% vs. mensal</p>}
              <ul className="mt-4 flex-1 space-y-2 text-sm text-[#C9D1D9]">
                {plan.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-emerald" /> {f}
                  </li>
                ))}
              </ul>
              {publicMode ? (
                <Button className="mt-5 w-full" onClick={onPublicSelect} data-testid={`plan-select-${plan.plan_id}`}>
                  Começar agora
                </Button>
              ) : isCurrent ? (
                <div className="mt-5 rounded-lg border border-emerald/40 bg-emerald/10 py-2 text-center text-sm font-semibold text-emerald" data-testid={`plan-current-${plan.plan_id}`}>
                  Plano atual
                </div>
              ) : (
                <div className="mt-5 flex flex-col gap-2">
                  <Button disabled={ctx.busy} onClick={() => ctx.checkout(price.lookup_key)} data-testid={`plan-subscribe-${plan.plan_id}`}>
                    <CreditCard className="size-4" /> Assinar agora
                  </Button>
                  {ctx.testModeEnabled && (
                    <Button
                      variant="outline"
                      disabled={ctx.busy}
                      onClick={() => ctx.activateTest(product, plan.plan_id, price.interval)}
                      data-testid={`plan-activate-test-${plan.plan_id}`}
                    >
                      <FlaskConical className="size-4" /> Ativar em modo teste
                    </Button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {!publicMode && ctx.testModeEnabled && <p className="mt-4 text-xs text-dim">"Assinar agora" abre o checkout seguro Stripe. "Modo teste" libera o plano na hora por 1 período, sem cobrança.</p>}
      {!publicMode && ctx.testModeLoading && <p className="mt-4 text-xs text-dim">Verificando disponibilidade do modo de teste…</p>}
      {!publicMode && ctx.testModeError && <p className="mt-4 text-xs text-amber-300">Não foi possível verificar se o modo de teste está disponível. A ativação foi ocultada; tente recarregar a página.</p>}
    </div>
  );
}
