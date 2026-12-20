import { Link } from "react-router-dom";
import { useLocalStore } from "@/hooks/useLocalStore";

/** Informative notice: the app only uses strictly necessary cookies, so there is nothing to opt into. */
export function CookieBanner() {
  const [seen, setSeen] = useLocalStore<boolean>("cookie-notice", () => false, true);
  if (seen) return null;
  return (
    <div role="region" aria-label="Aviso de cookies" className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-2xl flex-col gap-3 rounded-xl border border-white/10 bg-[#0A0A0A]/95 p-4 text-sm text-[#BDBDBD] shadow-2xl backdrop-blur sm:flex-row sm:items-center" data-testid="cookie-banner">
      <p className="flex-1">
        Usamos apenas cookies essenciais para login e segurança — sem rastreamento. <Link to="/cookies" className="text-[#22D3EE] underline-offset-2 hover:underline">Saiba mais</Link>
      </p>
      <button onClick={() => setSeen(true)} className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition-opacity hover:opacity-90" data-testid="cookie-banner-ok">
        Entendi
      </button>
    </div>
  );
}
