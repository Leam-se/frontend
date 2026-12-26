import { useEffect, useState } from "react";
import { ArrowUpRight, Maximize2, X } from "lucide-react";
import { Link } from "react-router-dom";

const SCREENS = [
  {
    id: "dashboard",
    label: "Painel unificado",
    title: "Seu negócio em uma visão",
    description: "Acesse seus módulos e acompanhe a operação a partir de um único painel.",
    image: "/showcase-dashboard.png",
    alt: "Captura de tela do painel unificado da Xesma, com a lista de módulos e a área de trabalho.",
    href: "/sobre-xesma",
  },
  {
    id: "link-bio",
    label: "Link na Bio",
    title: "Sua marca com uma página própria",
    description: "Edite o perfil, organize links e visualize a página pública do seu negócio.",
    image: "/showcase-link-bio.png",
    alt: "Captura de tela da edição de perfil e links no módulo Link na Bio da Xesma.",
    href: "/recursos#link_bio",
  },
  {
    id: "rh",
    label: "RH · Currículos",
    title: "Recrutamento organizado em um só lugar",
    description: "Consulte currículos, acompanhe o uso do plano e gerencie as ações de cada candidatura.",
    image: "/showcase-rh-curriculos.png",
    alt: "Captura de tela da biblioteca de currículos do módulo de RH da Xesma.",
    href: "/recursos#rh",
  },
  {
    id: "pagamentos",
    label: "Xesma Pagamento",
    title: "Acompanhe operações e custos de pagamento",
    description: "Consulte transações aprovadas, consumo e acompanhe diferentes ambientes do módulo.",
    image: "/showcase-xesma-payments.png",
    alt: "Captura de tela do painel Xesma Pagamento, com resumo de transações, consumo e ambiente.",
    href: "/recursos#payments_api",
  },
  {
    id: "marketplace",
    label: "Marketplace",
    title: "Gerencie lojistas, produtos e pedidos",
    description: "Veja a operação multi-lojista, acompanhe pedidos e consulte o consumo do marketplace.",
    image: "/showcase-marketplace.png",
    alt: "Captura de tela do módulo Marketplace da Xesma, com resumo de lojistas, pedidos e consumo.",
    href: "/recursos#marketplace",
  },
] as const;

export function HomeShowcase() {
  const [activeId, setActiveId] = useState<(typeof SCREENS)[number]["id"]>(SCREENS[0].id);
  const [expanded, setExpanded] = useState(false);
  const active = SCREENS.find((screen) => screen.id === activeId) ?? SCREENS[0];

  useEffect(() => {
    if (!expanded) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [expanded]);

  return (
    <section className="w-full border-y border-white/10 bg-[#05090C] px-4 py-20 sm:px-6 sm:py-28 lg:px-8" aria-labelledby="home-showcase-title">
      <div className="mx-auto w-full max-w-7xl">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-3xl">
            <p className="text-[11px] font-light uppercase tracking-[0.45em] text-[#22D3EE]">Xesma em ação</p>
            <h2 id="home-showcase-title" className="mt-5 text-3xl font-extralight leading-tight tracking-tight sm:text-5xl">
              Veja como suas ferramentas trabalham juntas.
            </h2>
            <p className="mt-5 max-w-2xl text-base font-light leading-relaxed text-[#9A9A9A]">
              Explore algumas telas reais da plataforma. Selecione um módulo e abra a imagem para ver os detalhes.
            </p>
          </div>
          <Link to="/recursos" className="inline-flex shrink-0 items-center gap-2 text-sm text-[#B0B7BC] transition-colors hover:text-white">
            Explorar módulos <ArrowUpRight className="size-4" />
          </Link>
        </div>

        <div className="mt-9 flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Capturas dos módulos Xesma">
          {SCREENS.map((screen) => {
            const selected = active.id === screen.id;
            return (
              <button
                key={screen.id}
                type="button"
                role="tab"
                id={`home-screen-tab-${screen.id}`}
                aria-selected={selected}
                aria-controls="home-screen-panel"
                onClick={() => setActiveId(screen.id)}
                className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2.5 text-sm transition-colors ${
                  selected ? "border-[#22D3EE]/50 bg-[#22D3EE]/10 text-white" : "border-white/10 text-[#9A9A9A] hover:border-white/25 hover:text-white"
                }`}
              >
                {screen.label}
              </button>
            );
          })}
        </div>

        <div
          key={active.id}
          id="home-screen-panel"
          role="tabpanel"
          aria-labelledby={`home-screen-tab-${active.id}`}
          aria-live="polite"
          className="mt-4 overflow-hidden rounded-2xl border border-white/10 bg-[#0D1318] shadow-[0_30px_100px_rgba(0,151,178,0.12)] animate-rise"
        >
          <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3 sm:px-5">
            <span className="size-2.5 rounded-full bg-[#F87171]" />
            <span className="size-2.5 rounded-full bg-[#FBBF24]" />
            <span className="size-2.5 rounded-full bg-[#34D399]" />
            <span className="ml-2 text-xs text-[#8A969D]">Xesma · {active.label}</span>
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="ml-auto inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-[#B0B7BC] transition-colors hover:border-[#22D3EE]/40 hover:text-white"
              aria-label={`Ampliar imagem: ${active.label}`}
            >
              <Maximize2 className="size-3.5" /><span className="hidden sm:inline">Ampliar imagem</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="group block w-full cursor-zoom-in bg-[#0A0F13] focus-visible:outline-offset-[-4px]"
            aria-label={`Abrir captura de tela ampliada: ${active.label}`}
          >
            <img
              src={active.image}
              alt={active.alt}
              width="1366"
              height="638"
              className="block h-auto w-full transition-opacity duration-300 group-hover:opacity-90"
              loading="lazy"
            />
          </button>

          <div className="flex flex-col gap-4 border-t border-white/10 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <h3 className="text-base font-medium text-white sm:text-lg">{active.title}</h3>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[#8A969D]">{active.description}</p>
            </div>
            <Link to={active.href} className="inline-flex shrink-0 items-center gap-2 text-sm text-[#67D9E8] transition-colors hover:text-white">
              Saiba mais <ArrowUpRight className="size-4" />
            </Link>
          </div>
        </div>
      </div>

      {expanded && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Captura ampliada: ${active.label}`}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setExpanded(false);
          }}
        >
          <button
            type="button"
            onClick={() => setExpanded(false)}
            className="absolute right-4 top-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/60 px-4 py-2 text-sm text-white transition-colors hover:bg-white/10"
            autoFocus
          >
            <X className="size-4" /> Fechar
          </button>
          <img src={active.image} alt={active.alt} className="max-h-[90vh] max-w-[96vw] rounded-lg object-contain shadow-2xl" />
        </div>
      )}
    </section>
  );
}
