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
            <a href="#produtos" className="hidden transition-colors hover:text-white sm:inline">Produtos</a>
            <a href="#roadmap" className="hidden transition-colors hover:text-white sm:inline">Em breve</a>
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
          <p className="mb-8 text-[11px] font-light uppercase tracking-[0.5em] text-[#22D3EE] animate-rise">Plataforma de negócios</p>
          <h1 className="max-w-4xl text-5xl font-extralight leading-[1.02] tracking-[-0.03em] sm:text-7xl lg:text-[6.5rem] animate-rise">
            O essencial,<br />
            <span className="font-light text-[#22D3EE]">elevado.</span>
          </h1>
          <p className="mt-10 max-w-lg text-lg font-light leading-relaxed text-[#9A9A9A] animate-rise">
            Presença digital, atendimento, marketing e assinatura de documentos. Quatro produtos, um só painel, cada um com seu próprio plano.
          </p>
          <div className="mt-12 flex flex-wrap items-center gap-6 animate-rise">
            <Link to={cta} className="group inline-flex items-center gap-3 rounded-full bg-white px-8 py-4 text-sm font-normal text-black transition-[gap,opacity] hover:gap-4 hover:opacity-90" data-testid="landing-cta">
              Começar com o Link na Bio grátis <ArrowUpRight className="size-4" />
            </Link>
            <a href="#produtos" className="text-sm font-light text-[#9A9A9A] underline-offset-8 transition-colors hover:text-white hover:underline" data-testid="landing-see-products">Conhecer os produtos</a>
          </div>
        </div>
      </section>

      <section id="produtos" className="mx-auto max-w-7xl px-6 py-32">
        <div className="mb-20 flex items-end justify-between border-b border-white/10 pb-8">
          <h2 className="text-4xl font-extralight tracking-tight sm:text-5xl">Produtos</h2>
          <p className="hidden text-sm font-light text-[#8A8A8A] sm:block">Preços em {currency}</p>
        </div>
        <div className="divide-y divide-white/10">
          {LIVE.map((id, i) => {
            const p = PRODUCTS[id];
            const price = from(id);
            return (
              <Link key={id} to={cta} className="group grid items-center gap-4 py-10 transition-colors md:grid-cols-[80px_1fr_1.2fr_200px]" data-testid={`landing-product-${id}`}>
                <span className="text-sm font-light text-[#5A5A5A]">0{i + 1}</span>
                <h3 className="flex items-center gap-4 text-2xl font-light transition-colors group-hover:text-[#22D3EE] sm:text-3xl">
                  <p.icon className="size-6 text-[#0097B2]" strokeWidth={1.25} />
                  {p.name}
                </h3>
                <p className="font-light text-[#8A8A8A]">{p.pitch}</p>
                <p className="text-sm font-light text-[#BDBDBD] md:text-right">
                  {id === "link_bio" ? "Grátis · PRO " : "A partir de "}
                  {price ?? "—"}
                  <ArrowUpRight className="ml-2 inline size-4 text-[#5A5A5A] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#22D3EE]" />
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      <section id="roadmap" className="border-y border-white/10 bg-[#050505] px-6 py-24">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1fr_2fr]">
          <div>
            <p className="text-[11px] font-light uppercase tracking-[0.5em] text-[#22D3EE]">Em breve</p>
            <h2 className="mt-4 text-3xl font-extralight tracking-tight">Em desenvolvimento.</h2>
            <p className="mt-4 max-w-sm font-light text-[#8A8A8A]">Estes módulos ainda não estão disponíveis. Entre no painel para se inscrever na lista de espera.</p>
          </div>
          <ul className="grid gap-px overflow-hidden rounded-2xl bg-white/10 sm:grid-cols-2">
            {SOON.map((id) => {
              const p = PRODUCTS[id];
              return (
                <li key={id} className="flex items-center gap-4 bg-[#050505] p-6">
                  <p.icon className="size-5 text-[#5A5A5A]" strokeWidth={1.25} />
                  <div>
                    <p className="font-light">{p.name}</p>
                    <p className="text-xs font-light text-[#6A6A6A]">{p.pitch}</p>
                  </div>
                </li>
              );
            })}
          </ul>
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
