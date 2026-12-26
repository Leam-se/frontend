import { Link } from "react-router-dom";
import { useAuth } from "@clerk/react";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight } from "lucide-react";
import { apiGet } from "@/lib/api";
import { BRAND, PRODUCTS, type ProductId } from "@/constants/products";
import { formatMoney, useCurrency } from "@/shared/currency";
import type { PlanOut } from "@/shared/types";
import { SiteFooter } from "@/components/site/SiteFooter";

const LIVE: ProductId[] = ["link_bio", "chatbot", "marketing", "assinatura_docs"];
const SOON: ProductId[] = ["crm", "erp", "rh", "recebimento", "email_api", "payments_api", "marketplace"];

export default function Landing() {
  const { isSignedIn } = useAuth();
  const [currency] = useCurrency();
  const plans = useQuery({ queryKey: ["plans"], queryFn: () => apiGet<PlanOut[]>("/payments/plans"), staleTime: 600_000 });
  const from = (p: ProductId) => {
    const prices = (plans.data ?? []).filter((x) => x.product === p).flatMap((x) => x.prices).filter((x) => x.currency === currency);
    if (!prices.length) return null;
    const min = prices.reduce((a, b) => (a.amount_cents <= b.amount_cents ? a : b));
    return formatMoney(min.amount_cents, min.currency);
  };
  const cta = isSignedIn ? "/app" : "/sign-up";

  return (
    <div className="min-h-screen bg-black font-display text-white selection:bg-[#0097B2]/40">
      <header className="fixed inset-x-0 top-0 z-40 border-b border-white/[0.06] bg-black/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Link to="/" className="flex items-center gap-3" aria-label="xesma — início" data-testid="landing-logo">
            <img src={BRAND.logo} alt="Logotipo xesma" className="size-7" />
            <span className="text-sm font-light tracking-[0.45em]">XESMA</span>
          </Link>
          <nav className="flex items-center gap-6 text-[13px] font-light text-[#9A9A9A]" aria-label="Principal">
            <a href="#" className="hidden transition-colors hover:text-white sm:inline">Produtos</a>
            <a href="#" className="hidden transition-colors hover:text-white sm:inline">Em breve</a>
            {isSignedIn ? (
              <Link to="/app" className="rounded-full border border-white/20 px-5 py-2 text-white transition-colors hover:border-[#22D3EE]" data-testid="landing-open-app">Abrir painel</Link>
            ) : (
              <>
                <Link to="/sign-in" className="transition-colors hover:text-white" data-testid="landing-sign-in">Entrar</Link>
                <Link to="/sign-up" className="rounded-full bg-white px-5 py-2 font-normal text-black transition-opacity hover:opacity-85" data-testid="landing-sign-up">Criar conta</Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <section className="relative flex min-h-[100svh] items-center overflow-hidden px-6 pt-16">
        <div aria-hidden className="pointer-events-none absolute right-[-10%] top-1/2 size-[70vh] -translate-y-1/2 rounded-full bg-[#0097B2]/20 blur-[140px]" />
        <img src={BRAND.logo} alt="" aria-hidden className="pointer-events-none absolute right-[6%] top-1/2 hidden h-[62vh] -translate-y-1/2 opacity-90 drop-shadow-[0_0_80px_rgba(0,151,178,0.35)] lg:block animate-rise" />
        <div className="relative mx-auto w-full max-w-7xl">
          <h1 className="max-w-4xl text-5xl font-extralight leading-[1.02] tracking-[-0.03em] sm:text-7xl lg:text-[6.5rem] animate-rise">
            O futuro do Negocio,<br />
            <span className="font-light text-[#22D3EE]">Começa aqui.</span>
          </h1>
          <p className="mt-10 max-w-lg text-lg font-light leading-relaxed text-[#9A9A9A] animate-rise">
            Presença digital, atendimento, marketing e assinatura de documentos. ,um só painel, cada um com seu próprio plano.
          </p>
          <div className="mt-12 flex flex-wrap items-center gap-6 animate-rise">
            <Link to={cta} className="group inline-flex items-center gap-3 rounded-full bg-white px-8 py-4 text-sm font-normal text-black transition-[gap,opacity] hover:gap-4 hover:opacity-90" data-testid="landing-cta">
              Começar com o Link na Bio grátis <ArrowUpRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>
      <section className="px-6 py-32 text-center">
        <h2 className="mx-auto max-w-3xl text-4xl font-extralight leading-tight tracking-tight sm:text-6xl">Comece pelo essencial.</h2>
        <Link to={cta} className="mt-12 inline-flex items-center gap-3 rounded-full border border-white/25 px-8 py-4 text-sm font-light transition-colors hover:border-[#22D3EE] hover:text-[#22D3EE]" data-testid="landing-final-cta">
          Criar minha conta <ArrowUpRight className="size-4" />
        </Link>
      </section>
      <SiteFooter />
    </div>
  );
}
