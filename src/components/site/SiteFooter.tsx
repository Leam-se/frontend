import { Linkedin } from "lucide-react";
import { SiFacebook, SiInstagram, SiTiktok, SiYoutube } from "@icons-pack/react-simple-icons";
import { BRAND } from "@/constants/products";
import { COMPANY } from "@/constants/company";
import { Link } from "react-router-dom";

const LEGAL_LINKS = [
  ["/privacidade", "Privacidade"],
  ["/termos", "Termos"],
  ["/cookies", "Cookies"],
  ["/reembolso", "Reembolso"],
] as const;

const SOCIALS = [
  { label: "YouTube", href: "https://www.youtube.com/@xesma", Icon: SiYoutube },
  { label: "TikTok", href: "https://www.tiktok.com/@xesma", Icon: SiTiktok },
  { label: "Facebook", href: "https://www.facebook.com/xesma", Icon: SiFacebook },
  { label: "Instagram", href: "https://www.instagram.com/xesma", Icon: SiInstagram },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/xesma", Icon: Linkedin },
] as const;

export function SiteFooter() {
  return (
    <footer className="w-full border-t border-white/10 bg-black px-4 py-7 text-xs text-[#8A8A8A] sm:px-6 lg:px-8" data-testid="site-footer">
      <div className="flex w-full flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1 text-center lg:text-left">
          <div className="mb-2 flex items-center justify-center gap-2.5 lg:justify-start">
            <img src={BRAND.logo} alt="" className="size-6" />
            <span className="font-display text-xs tracking-[0.3em] text-white">XESMA</span>
          </div>
          <p>{COMPANY.legalName} · {COMPANY.taxId}</p>
          <p>{COMPANY.address}</p>
          <a href={`mailto:${COMPANY.contactEmail}`} className="inline-block transition-colors hover:text-white">{COMPANY.contactEmail}</a>
        </div>
        <nav className="flex flex-wrap justify-center gap-x-4 gap-y-2" aria-label="Políticas e informações legais">
          {LEGAL_LINKS.map(([to, label]) => (
            <Link key={to} to={to} className="transition-colors hover:text-white" data-testid={`footer-link-${to.slice(1)}`}>
              {label}
            </Link>
          ))}
        </nav>
        <nav className="flex items-center gap-2" aria-label="Redes sociais da Xesma">
          {SOCIALS.map(({ label, href, Icon }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              title={label}
              className="grid size-10 place-items-center rounded-full border border-white/10 text-[#9A9A9A] transition-colors hover:border-[#22D3EE]/50 hover:bg-[#22D3EE]/10 hover:text-white"
              data-testid={`footer-social-${label.toLowerCase()}`}
            >
              <Icon className="size-4" />
            </a>
          ))}
        </nav>
        <p className="text-center lg:text-right">© {new Date().getFullYear()} Xesma. Todos os direitos reservados.</p>
      </div>
    </footer>
  );
}
