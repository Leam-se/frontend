import { Link } from "react-router-dom";
import { useAuthMe } from "@/shared/auth";
import { ArrowUpRight } from "lucide-react";
import { BRAND } from "@/constants/products";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { HomeShowcase } from "@/components/site/HomeShowcase";
import { HomeDocumentSignatureCreative } from "@/components/site/HomeDocumentSignatureCreative";

export default function Landing() {
  const { signedIn } = useAuthMe();
  const cta = signedIn ? "/app" : "/sign-up";

  return (
    <div className="min-h-screen bg-black font-display text-white selection:bg-[#0097B2]/40">
      <SiteHeader />

      <section className="relative flex min-h-[100svh] items-center overflow-hidden px-6 pt-16">
        <div aria-hidden className="pointer-events-none absolute right-[-10%] top-1/2 size-[70vh] -translate-y-1/2 rounded-full bg-[#0097B2]/20 blur-[140px]" />
        <img src={BRAND.logo} alt="" aria-hidden className="pointer-events-none absolute right-[6%] top-1/2 hidden h-[62vh] -translate-y-1/2 opacity-90 drop-shadow-[0_0_80px_rgba(0,151,178,0.35)] lg:block animate-rise" />
        <div className="relative w-full">
          <p className="mb-8 text-[11px] font-light uppercase tracking-[0.5em] text-[#22D3EE] animate-rise">Plataforma de negócios</p>
          <h1 className="max-w-4xl text-5xl font-extralight leading-[1.02] tracking-[-0.03em] sm:text-7xl lg:text-[6.5rem] animate-rise">
            O futuro do Negocio,<br />
            <span className="font-light text-[#22D3EE]">Começa aqui.</span>
          </h1>
          <p className="mt-10 max-w-2xl text-lg font-light leading-relaxed text-[#B0B7BC] animate-rise">
            A Xesma conecta presença digital, vendas, atendimento, RH e operações em um só painel. Crie sua vitrine, acompanhe oportunidades, organize equipes e integre serviços sem espalhar seu trabalho por várias ferramentas.
          </p>
          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs uppercase tracking-[0.12em] text-[#77838A]">
            <span>Presença digital</span><span>Vendas</span><span>Atendimento</span><span>Gestão de pessoas</span><span>APIs</span>
          </div>
          <div className="mt-12 flex flex-wrap items-center gap-6 animate-rise">
            <Link to={cta} className="group inline-flex items-center gap-3 rounded-full bg-white px-8 py-4 text-sm font-normal text-black transition-[gap,opacity] hover:gap-4 hover:opacity-90" data-testid="landing-cta">
              Começar com o Link na Bio grátis <ArrowUpRight className="size-4" />
            </Link>
            <Link to="/recursos" className="text-sm font-light text-[#9A9A9A] underline-offset-8 transition-colors hover:text-white hover:underline" data-testid="landing-see-products">
              Conhecer recursos
            </Link>
          </div>
        </div>
      </section>

      <HomeShowcase />

      <section className="w-full border-t border-white/10 bg-[#05090C] px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-10 lg:grid-cols-[1fr_0.9fr] lg:gap-16">
          <div>
            <p className="text-[11px] font-light uppercase tracking-[0.4em] text-[#22D3EE]">Tecnologia a serviço de pessoas</p>
            <h2 className="mt-5 max-w-2xl text-3xl font-extralight leading-tight tracking-tight sm:text-5xl">
              Mais clareza para cuidar do que faz seu negócio crescer.
            </h2>
            <p className="mt-6 max-w-xl text-base font-light leading-relaxed text-[#9A9A9A]">
              Por trás de cada empresa há pessoas, ideias e trabalho de verdade. A Xesma aproxima suas ferramentas para você dedicar menos tempo à operação e mais tempo ao próximo passo.
            </p>
            <div className="mt-7 flex flex-wrap gap-2">
              {["Sua marca", "Seus clientes", "Sua equipe"].map((label) => (
                <span key={label} className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-[#B0B7BC]">{label}</span>
              ))}
            </div>
            <div className="mt-9 flex flex-wrap items-center gap-5">
              <Link to={cta} className="group inline-flex items-center gap-3 rounded-full bg-white px-7 py-3.5 text-sm font-medium text-black transition-[gap,opacity] hover:gap-4 hover:opacity-85" data-testid="landing-final-cta">
                Comece com a Xesma <ArrowUpRight className="size-4" />
              </Link>
              <Link to="/sobre-xesma" className="text-sm text-[#9A9A9A] underline-offset-4 transition-colors hover:text-white hover:underline">
                Conheça a plataforma
              </Link>
            </div>
          </div>

          <div className="group relative mx-auto w-full max-w-xl">
            <div aria-hidden className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-[#0097B2]/20 via-transparent to-[#F43F5E]/10 opacity-70 blur-2xl transition-opacity duration-500 group-hover:opacity-100" />
            <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#0D1318] p-2 shadow-2xl">
              <img
                src="/xesma-story.jpeg"
                alt="Retrato de uma pessoa com iluminação azul e vermelha."
                className="aspect-[4/5] w-full rounded-[1.35rem] object-cover object-[center_38%] transition-transform duration-700 group-hover:scale-[1.025]"
                loading="lazy"
              />
              <div className="absolute inset-x-2 bottom-2 rounded-b-[1.35rem] bg-gradient-to-t from-black/90 via-black/55 to-transparent p-5 pt-20 sm:p-7 sm:pt-24">
                <p className="text-[10px] uppercase tracking-[0.3em] text-[#67D9E8]">Xesma · negócios em movimento</p>
                <p className="mt-2 max-w-sm text-xl font-light leading-snug text-white sm:text-2xl">Feita para acompanhar pessoas que fazem acontecer.</p>
              </div>
              <div className="absolute right-5 top-5 flex items-center gap-2 rounded-full border border-white/15 bg-black/65 px-3 py-2 text-[11px] text-white backdrop-blur">
                <span className="size-1.5 rounded-full bg-emerald-400" /> Uma plataforma, várias possibilidades
              </div>
            </div>
          </div>
        </div>
      </section>

      <HomeDocumentSignatureCreative />
      <SiteFooter />
    </div>
  );
}
