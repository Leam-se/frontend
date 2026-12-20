import { Link } from "react-router-dom";
import { COMPANY } from "@/constants/company";

const LINKS = [
  ["/privacidade", "Privacidade"],
  ["/termos", "Termos"],
  ["/cookies", "Cookies"],
  ["/reembolso", "Reembolso"],
] as const;

export function SiteFooter() {
  return (
    <footer className="border-t border-white/10 bg-black px-6 py-10 text-xs text-[#8A8A8A]" data-testid="site-footer">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <p className="font-display text-sm tracking-[0.3em] text-white">XESMA</p>
          <p>{COMPANY.legalName} · {COMPANY.taxId}</p>
          <p>{COMPANY.address}</p>
          <p>{COMPANY.contactEmail}</p>
        </div>
        <nav className="flex flex-wrap gap-5" aria-label="Documentos legais">
          {LINKS.map(([to, label]) => (
            <Link key={to} to={to} className="transition-colors hover:text-white" data-testid={`footer-link-${to.slice(1)}`}>{label}</Link>
          ))}
        </nav>
        <p>© {new Date().getFullYear()} {COMPANY.brand}. Todos os direitos reservados.</p>
      </div>
    </footer>
  );
}
