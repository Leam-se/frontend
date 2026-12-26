import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Panel, StatCard } from "@/components/common/ui";
import { apiGet, apiPost } from "@/lib/api";
import { formatMoney } from "@/shared/currency";
import { errorMessage } from "@/shared/SubscriptionContext";
import { brl, type Billing } from "./types";

export function BillingTab() {
  const q = useQuery({ queryKey: ["email-billing"], queryFn: () => apiGet<Billing>("/email/billing") });
  const pay = useMutation({
    mutationFn: (id: string) => apiPost<{ url: string }>(`/email/billing/invoices/${id}/pay`, { origin_url: window.location.origin }),
    onSuccess: (r) => { window.location.href = r.url; },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const b = q.data;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="Preço por e-mail" value={b ? brl(b.price_per_email_brl_cents) : "—"} testId="billing-price" />
        <StatCard label={`Consumo de ${b?.current_month ?? ""}`} value={b ? brl(b.current_total_brl_cents) : "—"} color="#FBBF24" testId="billing-current" />
        <StatCard label="E-mails no mês" value={b?.current.reduce((a, u) => a + u.emails, 0) ?? 0} color="#38BDF8" />
      </div>
      <Panel>
        <h2 className="mb-2 font-heading font-semibold text-white">Mês atual por domínio</h2>
        <table className="w-full text-sm" data-testid="billing-current-table">
          <thead className="text-left text-xs uppercase text-dim"><tr><th className="py-1">Domínio</th><th>E-mails</th><th>Cobrados</th><th>Valor</th></tr></thead>
          <tbody className="divide-y divide-line">
            {b?.current.map((u) => <tr key={u.domain_id}><td className="py-1.5 text-white">{u.domain} {u.domain_id === b.free_domain_id && <span className="text-xs text-emerald">(grátis)</span>}</td><td>{u.emails}</td><td>{u.billable}</td><td>{brl(u.cost_brl_cents)}</td></tr>)}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-dim">O valor do mês fecha no dia 1º e vira fatura com vencimento em 10 dias. Faturas vencidas pausam os envios até o pagamento.</p>
      </Panel>
      <Panel>
        <h2 className="mb-2 font-heading font-semibold text-white">Faturas</h2>
        <ul className="divide-y divide-line">
          {b?.invoices.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center gap-3 py-2 text-sm" data-testid={`invoice-${i.month}`}>
              <span className="text-white">{i.month}</span><span className="text-dim">{formatMoney(i.amount_cents, i.currency)}</span>
              <span className={i.status === "paid" ? "text-emerald" : "text-amber-300"}>{i.status === "paid" ? "Paga" : `Em aberto · vence ${new Date(i.due_at).toLocaleDateString()}`}</span>
              {i.status === "open" && <Button size="sm" className="ml-auto" onClick={() => pay.mutate(i.id)} disabled={pay.isPending} data-testid={`invoice-pay-${i.month}`}>Pagar com cartão</Button>}
            </li>
          ))}
          {!b?.invoices.length && <li className="py-4 text-center text-sm text-dim">Nenhuma fatura ainda</li>}
        </ul>
      </Panel>
    </div>
  );
}
