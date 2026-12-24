import { useEffect, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { apiGet, apiPost, ApiError } from "@/lib/api";
import { BRAND } from "@/constants/products";
import { BioPreview, type BioActions } from "@/products/link_bio/BioPreview";
import type { BioPage } from "@/products/link_bio/store";

interface PublicBio { page: BioPage; pro: boolean; is_owner: boolean }

/** Anonymous visitor id kept in this browser, used to count a visitor once per 30 minutes. */
function visitorId(): string {
  const k = "xesma:visitor";
  let v = localStorage.getItem(k);
  if (!v) {
    v = crypto.randomUUID().replace(/-/g, "");
    localStorage.setItem(k, v);
  }
  return v;
}

export default function PublicBio() {
  const { slug = "" } = useParams();
  const q = useQuery({ queryKey: ["public-bio", slug], queryFn: () => apiGet<PublicBio>(`/public/bio/${slug}`), retry: false });
  const visitor = useMemo(visitorId, []);

  useEffect(() => {
    if (q.data) apiPost(`/public/bio/${slug}/view`, { visitor }).catch(() => undefined);
  }, [q.data, slug, visitor]);

  useEffect(() => {
    if (q.data) document.title = `${q.data.page.title} · xesma`;
  }, [q.data]);

  const actions: BioActions = {
    click: (blockId) => void apiPost(`/public/bio/${slug}/click/${blockId}`, { visitor }).catch(() => undefined),
    lead: (l) => apiPost(`/public/bio/${slug}/lead`, l),
    order: (o) => apiPost(`/public/bio/${slug}/order`, o),
  };

  if (q.isLoading) return <div className="grid min-h-dvh place-items-center bg-black"><img src={BRAND.logo} alt="Carregando" className="size-10 animate-pulse" /></div>;
  if (q.error || !q.data)
    return (
      <div className="grid min-h-dvh place-items-center bg-black px-6 text-center text-white" data-testid="public-bio-missing">
        <div>
          <p className="font-display text-2xl font-light">{q.error instanceof ApiError && q.error.status === 404 ? "Página não encontrada" : "Não foi possível carregar"}</p>
          <Link to="/" className="mt-4 inline-block text-sm text-[#22D3EE]">Ir para a xesma</Link>
        </div>
      </div>
    );

  return (
    <div className="min-h-dvh bg-black py-6 sm:py-10" data-testid="public-bio">
      {q.data.is_owner && (
        <p className="mx-auto mb-3 max-w-sm rounded-lg border border-cyan/30 bg-cyan/10 px-3 py-2 text-center text-xs text-cyan" data-testid="public-bio-owner-note">
          Você é o dono desta página: suas visitas e cliques não entram nas métricas.
        </p>
      )}
      <div className="mx-auto max-w-sm">
        <BioPreview page={q.data.page} pro={q.data.pro} actions={actions} />
      </div>
      <p className="mt-6 text-center text-[11px] text-[#6A6A6A]">Feito com <Link to="/" className="text-[#9A9A9A] hover:text-white">xesma</Link></p>
    </div>
  );
}
