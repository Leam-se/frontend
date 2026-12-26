import { Navigate, useParams } from "react-router-dom";
import { Lock } from "lucide-react";
import { PRODUCTS, type ProductId } from "@/constants/products";
import { useSubscriptions } from "@/shared/SubscriptionContext";
import { useWorkspace } from "@/shared/WorkspaceContext";
import { SubscriptionTab } from "@/components/common/SubscriptionTab";
import { PageHeader } from "@/components/common/ui";
import { PlanGrid } from "@/components/common/PlanGrid";
import LinkBioModule from "./link_bio/LinkBioModule";
import ChatbotModule from "./chatbot/ChatbotModule";
import MarketingModule from "./marketing/MarketingModule";
import DocsModule from "./assinatura_docs/DocsModule";
import EmailApiModule from "./email_api/EmailApiModule";
import RhModule from "./rh/RhModule";
import CrmModule from "./crm/CrmModule";
import PaymentModule from "./payments/PaymentModule";
import MarketplaceModule from "./marketplace/MarketplaceModule";

const MODULES: Partial<Record<ProductId, (p: { tab: string }) => React.ReactNode>> = {
  link_bio: LinkBioModule,
  chatbot: ChatbotModule,
  marketing: MarketingModule,
  assinatura_docs: DocsModule,
  email_api: EmailApiModule,
  rh: RhModule,
  crm: CrmModule,
  payments_api: PaymentModule,
  marketplace: MarketplaceModule,
};

export default function ProductRouter() {
  const { productId = "", tab = "painel" } = useParams();
  const { statusOf, loaded } = useSubscriptions();
  const { currency } = useWorkspace();
  const product = PRODUCTS[productId as ProductId];
  if (!product || !product.ready) return <Navigate to="/app" replace />;
  const id = product.id;
  if (!product.tabs.some((t) => t.slug === tab)) return <Navigate to={`/app/${id}/${product.tabs[0].slug}`} replace />;
  if (!loaded) return <p className="text-dim">Carregando…</p>;
  if (tab === "assinatura") return <SubscriptionTab product={id} />;

  if (statusOf(id) !== "active") {
    return (
      <div className="animate-rise" data-testid="product-locked">
        <PageHeader
          title={product.name}
          subtitle={`${product.pitch} Assine um plano para liberar este produto.`}
          icon={<span className="mt-1 grid size-10 place-items-center rounded-xl border border-amber-400/30 bg-amber-400/10"><Lock className="size-5 text-amber-300" /></span>}
        />
        <PlanGrid product={id} currency={currency} />
      </div>
    );
  }
  const Module = MODULES[id]!;
  return <div key={`${id}-${tab}`} className="animate-rise"><Module tab={tab} /></div>;
}
