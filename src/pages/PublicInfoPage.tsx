import { ArrowRight, Building2, Check, Layers3, Sparkles } from "lucide-react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { CATEGORIES, PRODUCTS } from "@/constants/products";

const PAGES = {
  recursos: {
    eyebrow: "Recursos",
    title: "Tudo para operar seu negócio em um só lugar.",
    intro: "Ferramentas conectadas para presença digital, relacionamento com clientes, pessoas e operações.",
    icon: Sparkles,
    cards: [
      ["link-na-bio", "Presença digital", "Crie sua página, publique links, catálogo e receba pedidos."],
      ["crm", "Vendas e relacionamento", "Organize contatos, oportunidades, tarefas e o funil comercial."],
      ["rh", "Gestão de pessoas", "Recrute, acompanhe colaboradores e cuide das rotinas de RH."],
      ["apis", "Operações conectadas", "Assine documentos e integre pagamentos, e-mail e marketplace."],
    ],
  },
  empresas: {
    eyebrow: "Empresas",
    title: "Uma plataforma para empresas em cada etapa.",
    intro: "Da marca que está começando às equipes que precisam coordenar vendas e processos.",
    icon: Building2,
    cards: [
      ["autonomos", "Autônomos e criadores", "Apresente serviços e produtos com uma página profissional e links de contato."],
      ["pequenas-empresas", "Pequenas empresas", "Centralize leads, negociações, documentos e comunicação com clientes."],
      ["equipes", "Equipes em crescimento", "Organize recrutamento, colaboradores, ponto e rotinas administrativas."],
      ["negocios-digitais", "Negócios digitais", "Conecte APIs de pagamentos, e-mail e operações de marketplace."],
    ],
  },
  solucoes: {
    eyebrow: "Soluções",
    title: "Menos ferramentas isoladas. Mais trabalho conectado.",
    intro: "Monte fluxos simples para atrair clientes, atender, vender e administrar sua operação.",
    icon: Layers3,
    cards: [
      ["atrair", "Atrair e converter", "Use sua presença digital e campanhas para transformar visitas em oportunidades."],
      ["vender", "Vender com organização", "Acompanhe contatos, atividades e negócios em um pipeline comercial."],
      ["gerir", "Gerir equipes", "Conduza contratações, onboarding, jornada e acompanhamento de desempenho."],
      ["automatizar", "Automatizar operações", "Integre pagamentos, mensagens, documentos e pedidos via API."],
    ],
  },
  "sobre-xesma": {
    eyebrow: "Sobre Xesma",
    title: "Uma plataforma para conectar as partes do seu negócio.",
    intro: "A Xesma reúne ferramentas de presença digital, vendas, gestão de pessoas e operações em um só lugar.",
    icon: Sparkles,
    cards: [
      ["plataforma", "Tudo conectado", "Acesse diferentes módulos da Xesma por meio de uma plataforma única."],
      ["modulos", "Módulos para diferentes necessidades", "Escolha recursos para presença digital, relacionamento com clientes, RH e integrações."],
      ["controle", "Mais clareza na operação", "Acompanhe ferramentas e serviços do seu negócio a partir do painel Xesma."],
    ],
  },
} as const;

export default function PublicInfoPage() {
  const { pathname } = useLocation();
  const section = pathname.slice(1);
  const page = PAGES[section as keyof typeof PAGES];
  if (!page) return <Navigate to="/" replace />;
  const Icon = page.icon;
  return (
    <div className="min-h-screen w-full bg-black font-display text-white">
      <SiteHeader />
      <main className="w-full px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <section className="w-full border-b border-white/10 pb-14 sm:pb-20">
          <div className="mb-6 flex items-center gap-2 text-sm text-[#22D3EE]">
            <Icon className="size-4" /> {page.eyebrow}
          </div>
          <h1 className="max-w-5xl text-4xl font-extralight leading-tight tracking-tight sm:text-6xl lg:text-7xl">{page.title}</h1>
          <p className="mt-6 max-w-3xl text-base font-light leading-relaxed text-[#9A9A9A] sm:text-xl">{page.intro}</p>
          <Link to="/sign-up" className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-medium text-black transition-opacity hover:opacity-85">
            Criar conta <ArrowRight className="size-4" />
          </Link>
        </section>
        {section === "recursos" ? (
          <div className="space-y-12">
            {CATEGORIES.map((category, index) => (
              <section id={`category-${index}`} key={category.name} className="scroll-mt-24">
                <h2 className="mb-5 text-xl font-medium">{category.name}</h2>
                <div className="grid gap-px bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
                  {category.items.map((id) => {
                    const product = PRODUCTS[id];
                    const ProductIcon = product.icon;
                    return (
                      <article id={id} key={id} className="min-h-44 scroll-mt-24 bg-black p-6 sm:p-8">
                        <ProductIcon className="size-5" style={{ color: product.color }} />
                        <h3 className="mt-5 text-xl font-medium">{product.name}</h3>
                        <p className="mt-3 text-sm font-light leading-relaxed text-[#9A9A9A]">{product.pitch}</p>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <section className="grid w-full gap-px bg-white/10 sm:grid-cols-2 lg:grid-cols-4" aria-label={`${page.eyebrow} Xesma`}>
            {page.cards.map(([id, title, description]) => (
              <article id={id} key={id} className="min-h-52 scroll-mt-24 bg-black p-6 sm:p-8">
                <Check className="size-5 text-emerald" />
                <h2 className="mt-5 text-xl font-medium">{title}</h2>
                <p className="mt-3 text-sm font-light leading-relaxed text-[#9A9A9A]">{description}</p>
              </article>
            ))}
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
