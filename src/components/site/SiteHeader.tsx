import { ArrowRight, ChevronDown } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuthMe } from "@/shared/auth";
import { BRAND, CATEGORIES, PRODUCTS } from "@/constants/products";
import { useEffect } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const MENUS = [
  {
    label: "Recursos",
    href: "/recursos",
    testId: "resources",
    groups: [
      { title: "Vendas e presença digital", items: [
        ["CRM de Vendas", "Leads, contatos e funil comercial", "/recursos#crm"],
        ["Link na Bio", "Página, links e catálogo", "/recursos#link_bio"],
        ["Atendimento Chatbot", "Fluxos para atendimento digital", "/recursos#chatbot"],
        ["Marketing Digital", "Redes sociais, calendário e métricas", "/recursos#marketing"],
      ] },
      { title: "Gestão da empresa", items: [
        ["RH", "Recrutamento e gestão de pessoas", "/recursos#rh"],
        ["Assinatura de Documentos", "Envio e acompanhamento de documentos", "/recursos#assinatura_docs"],
        ["ERP", "Estoque, financeiro e notas", "/recursos#erp"],
        ["Recebimentos", "Cobranças e conciliação", "/recursos#recebimento"],
      ] },
      { title: "APIs para desenvolvedores", items: [
        ["Email API", "E-mail transacional e integrações", "/recursos#email_api"],
        ["Xesma Pagamento", "Checkout e operações de pagamento", "/recursos#payments_api"],
        ["Marketplace", "Operação multi-lojista", "/recursos#marketplace"],
      ] },
    ],
  },
  {
    label: "Empresas",
    href: "/empresas",
    testId: "companies",
    groups: [
      { title: "Por perfil", items: [
        ["Autônomos e criadores", "Apresente serviços e produtos", "/empresas#autonomos"],
        ["Pequenas empresas", "Organize vendas e atendimento", "/empresas#pequenas-empresas"],
        ["Equipes em crescimento", "Coordene pessoas e processos", "/empresas#equipes"],
      ] },
      { title: "Organize sua operação", items: [
        ["Vendas e clientes", "Acompanhe contatos e oportunidades", "/empresas#pequenas-empresas"],
        ["Pessoas e RH", "Estruture contratações e rotinas", "/empresas#equipes"],
      ] },
      { title: "Conecte seu negócio", items: [
        ["Negócios digitais", "Integre pagamentos, e-mail e marketplace", "/empresas#negocios-digitais"],
        ["Conheça os recursos", "Explore os módulos da Xesma", "/recursos"],
      ] },
    ],
  },
  {
    label: "Soluções",
    href: "/solucoes",
    testId: "solutions",
    groups: [
      { title: "Atrair e atender", items: [
        ["Presença digital", "Apresente sua marca e seus serviços", "/solucoes#atrair"],
        ["Atendimento", "Organize conversas e oportunidades", "/solucoes#atrair"],
      ] },
      { title: "Vender e acompanhar", items: [
        ["Gestão de vendas", "Acompanhe negócios e atividades", "/solucoes#vender"],
        ["Marketing", "Planeje sua comunicação digital", "/solucoes#vender"],
      ] },
      { title: "Gerir e integrar", items: [
        ["Gestão de equipes", "Cuide das rotinas de RH", "/solucoes#gerir"],
        ["Automação e APIs", "Conecte pagamentos e operações", "/solucoes#automatizar"],
      ] },
    ],
  },
] as const;

export function SiteHeader() {
  const { signedIn } = useAuthMe();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!location.hash) return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [location.pathname, location.hash]);

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-white/[0.06] bg-black/90 backdrop-blur-xl">
      <div className="relative flex h-16 w-full items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-2 sm:gap-3" aria-label="xesma — início" data-testid="landing-logo">
          <img src={BRAND.logo} alt="Logotipo xesma" className="size-7" />
          <span className="text-sm font-light tracking-[0.45em]">XESMA</span>
        </Link>
        <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 text-[13px] font-light text-[#9A9A9A] xl:flex xl:gap-3" aria-label="Principal">
          <DropdownMenu>
            <DropdownMenuTrigger
              className="group inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:text-white"
              data-testid="site-nav-products"
            >
              Produtos<ChevronDown className="size-3.5 transition-transform group-data-[popup-open]:rotate-180" />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="center"
              className="w-[min(1000px,calc(100vw-2rem))] max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-xl border border-white/10 bg-[#20313A] p-5 text-white shadow-2xl sm:p-6"
              data-testid="site-nav-menu-products"
            >
              <div className="grid gap-6 md:grid-cols-3 md:gap-5">
                {CATEGORIES.map((category) => (
                  <section key={category.name} aria-label={category.name}>
                    <h2 className="mb-3 px-2 text-[11px] font-semibold uppercase tracking-wide text-[#B7C3C8]">
                      {category.name}
                    </h2>
                    <DropdownMenuGroup className="space-y-1">
                      {category.items.map((id) => {
                        const product = PRODUCTS[id];
                        const Icon = product.icon;
                        return (
                          <DropdownMenuItem
                            key={id}
                            onClick={() => navigate(`/recursos#${id}`)}
                            className="flex cursor-pointer items-start gap-3 rounded-lg px-2.5 py-3 focus:bg-white/10"
                            data-testid={`site-nav-product-${id}`}
                          >
                            <Icon className="mt-0.5 size-5 shrink-0" style={{ color: product.color }} />
                            <span className="min-w-0">
                              <span className="flex items-center gap-2 text-sm font-medium text-white">
                                {product.name}
                                {!product.ready && <span className="text-[10px] font-normal text-[#9AABB2]">Em breve</span>}
                              </span>
                              <span className="mt-0.5 block text-xs leading-relaxed text-[#C0C9CD]">{product.pitch}</span>
                            </span>
                          </DropdownMenuItem>
                        );
                      })}
                    </DropdownMenuGroup>
                  </section>
                ))}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
          {MENUS.map((menu) => (
            <DropdownMenu key={menu.label}>
              <DropdownMenuTrigger
                className="group inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:text-white"
                data-testid={`site-nav-${menu.testId}`}
              >
                {menu.label}<ChevronDown className="size-3.5 transition-transform group-data-[popup-open]:rotate-180" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="center"
                className="w-[min(1000px,calc(100vw-2rem))] max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-xl border border-white/10 bg-[#20313A] p-5 text-white shadow-2xl sm:p-6"
                data-testid={`site-nav-menu-${menu.testId}`}
              >
                <div className="grid gap-6 md:grid-cols-3 md:gap-5">
                  {menu.groups.map((group) => (
                    <section key={group.title} aria-label={group.title}>
                      <h2 className="mb-3 px-2 text-[11px] font-semibold uppercase tracking-wide text-[#B7C3C8]">
                        {group.title}
                      </h2>
                      <DropdownMenuGroup className="space-y-1">
                        {group.items.map(([title, detail, href]) => (
                          <DropdownMenuItem
                            key={title}
                            onClick={() => navigate(href)}
                            className="flex cursor-pointer flex-col items-start gap-1 rounded-lg px-2.5 py-3 focus:bg-white/10"
                          >
                            <span className="text-sm font-medium text-white">{title}</span>
                            <span className="text-xs leading-relaxed text-[#C0C9CD]">{detail}</span>
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuGroup>
                    </section>
                  ))}
                </div>
                <DropdownMenuItem
                  onClick={() => navigate(menu.href)}
                  className="mt-4 flex cursor-pointer items-center justify-between border-t border-white/10 px-2.5 pt-4 text-sm font-medium text-white focus:bg-white/10"
                >
                  Ver {menu.label.toLowerCase()}<ArrowRight className="size-4 text-[#22D3EE]" />
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ))}
          <Link to="/sobre-xesma" className="shrink-0 whitespace-nowrap rounded-md px-3 py-2 transition-colors hover:bg-white/[0.06] hover:text-white" data-testid="site-nav-about">
            Sobre Xesma
          </Link>
          <Link to="/documentos" className="shrink-0 whitespace-nowrap rounded-md px-3 py-2 transition-colors hover:bg-white/[0.06] hover:text-white" data-testid="site-nav-documents">
            Documentos
          </Link>
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-3 text-[13px] font-light">
          {signedIn ? (
            <Link to="/app" className="rounded-full border border-white/20 px-4 py-2 text-white transition-colors hover:border-[#22D3EE] sm:px-5" data-testid="landing-open-app">Abrir painel</Link>
          ) : (
            <>
              <Link to="/login" className="hidden transition-colors hover:text-white sm:inline" data-testid="landing-sign-in">Entrar</Link>
              <Link to="/sign-up" className="rounded-full bg-white px-4 py-2 font-normal text-black transition-opacity hover:opacity-85 sm:px-5" data-testid="landing-sign-up">Criar conta</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
