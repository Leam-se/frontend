import { ArrowRight, Code2, CreditCard, Mail, Plug, ShoppingBag, Webhook } from "lucide-react";
import { Link } from "react-router-dom";
import { DocsLayout } from "./DocsLayout";

const GUIDES = [
  ["/documentos/sdk", "SDK Node.js", "Instale o pacote local e integre Email, Pagamentos e Marketplace pelo backend.", Code2],
  ["/documentos/instalacao", "Instalação e primeiros passos", "Configure acesso, guarde suas chaves e faça a primeira chamada.", Code2],
  ["/documentos/email-api", "Email API", "Envie e-mails transacionais e consulte o status das mensagens.", Mail],
  ["/documentos/pagamentos", "API de pagamentos", "Conheça ambientes, chaves e operações disponíveis.", CreditCard],
  ["/documentos/marketplace", "API do marketplace", "Veja os recursos de lojistas, catálogo e pedidos.", ShoppingBag],
  ["/documentos/webhooks", "Webhooks", "Receba eventos de e-mail com validação de assinatura.", Webhook],
  ["/documentos/smtp", "Integração SMTP", "Conecte um servidor SMTP próprio à sua conta Xesma.", Plug],
] as const;

export default function DocsHomePage() {
  return (
    <DocsLayout title="Documentos técnicos" description="Guias separados para configurar e integrar as APIs e serviços Xesma.">
      <div className="rounded-xl border border-[#22D3EE]/20 bg-[#22D3EE]/[0.05] p-5 sm:p-6">
        <h2 className="text-lg font-medium text-white">Antes de integrar</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#A7B2B8]">
          Use chaves API diferentes por módulo e mantenha-as no servidor. As transações de pagamento continuam em modo de simulação até que um provedor real seja conectado.
        </p>
      </div>
      <section className="grid gap-3 sm:grid-cols-2" aria-label="Guias disponíveis">
        {GUIDES.map(([to, title, description, Icon]) => (
          <Link key={to} to={to} className="group rounded-xl border border-white/10 bg-[#0D1318] p-5 transition-colors hover:border-[#22D3EE]/40 hover:bg-[#111A20]">
            <Icon className="size-5 text-[#22D3EE]" />
            <h2 className="mt-4 flex items-center justify-between gap-2 text-base font-medium text-white">
              {title}<ArrowRight className="size-4 shrink-0 text-[#68747B] transition-transform group-hover:translate-x-1 group-hover:text-[#22D3EE]" />
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#8A969D]">{description}</p>
          </Link>
        ))}
      </section>
    </DocsLayout>
  );
}
