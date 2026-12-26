import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Logo } from "@/components/brand/Logo";
import { COMPANY } from "@/constants/company";
import { SiteFooter } from "@/components/site/SiteFooter";

export function LegalLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-black text-[#D4D4D4]">
      <header className="mx-auto flex max-w-4xl items-center justify-between px-6 py-6">
        <Link to="/" aria-label="Voltar à página inicial"><Logo /></Link>
        <Link to="/" className="text-sm text-[#8A8A8A] transition-colors hover:text-white">Voltar</Link>
      </header>
      <main className="mx-auto max-w-3xl px-6 pb-20 pt-6">
        <h1 className="font-display text-4xl font-light tracking-tight text-white" data-testid="legal-title">{title}</h1>
        <p className="mt-2 text-sm text-[#8A8A8A]">Última atualização: {COMPANY.lastUpdate}</p>
        <article className="legal mt-10 space-y-5 text-[15px] leading-relaxed [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-normal [&_h2]:text-white [&_li]:ml-5 [&_li]:list-disc">
          {children}
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
