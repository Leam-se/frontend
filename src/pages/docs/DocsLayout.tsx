import { BookOpen, ChevronRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";

const DOCS = [
  ["/documentos", "Visão geral"],
  ["/documentos/sdk", "SDK Node.js"],
  ["/documentos/instalacao", "Instalação e primeiros passos"],
  ["/documentos/email-api", "Email API"],
  ["/documentos/pagamentos", "API de pagamentos"],
  ["/documentos/marketplace", "API do marketplace"],
  ["/documentos/webhooks", "Webhooks"],
  ["/documentos/smtp", "Integração SMTP"],
] as const;

export function DocsLayout({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  const { pathname } = useLocation();
  return (
    <div className="min-h-screen w-full bg-black font-display text-white">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <div className="mb-8 border-b border-white/10 pb-6">
          <Link to="/documentos" className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#22D3EE]">
            <BookOpen className="size-4" /> Documentação Xesma
          </Link>
          <h1 className="mt-4 text-3xl font-extralight tracking-tight sm:text-5xl">{title}</h1>
          <p className="mt-3 max-w-3xl text-sm font-light leading-relaxed text-[#9A9A9A] sm:text-base">{description}</p>
        </div>
        <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <nav className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible" aria-label="Documentação">
              {DOCS.map(([to, label]) => (
                <Link
                  key={to}
                  to={to}
                  aria-current={pathname === to ? "page" : undefined}
                  className={`flex shrink-0 items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-xs transition-colors lg:border-transparent ${
                    pathname === to ? "border-[#22D3EE]/30 bg-[#22D3EE]/10 text-white lg:border-[#22D3EE]/20" : "border-white/10 text-[#9A9A9A] hover:bg-white/[0.05] hover:text-white"
                  }`}
                >
                  {label}<ChevronRight className="hidden size-3.5 lg:block" />
                </Link>
              ))}
            </nav>
          </aside>
          <article className="min-w-0 space-y-6">{children}</article>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
