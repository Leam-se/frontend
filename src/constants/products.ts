import type { LucideIcon } from "lucide-react";
import {
  Users, Link2, Bot, Megaphone, Network, IdCard, FileSignature, Receipt, Mail, CreditCard, Store,
} from "lucide-react";

export type ProductId =
  | "crm" | "link_bio" | "chatbot" | "marketing"
  | "erp" | "rh" | "assinatura_docs" | "recebimento"
  | "email_api" | "payments_api" | "marketplace";

export interface ProductTab { slug: string; label: string }

export interface ProductDef {
  id: ProductId;
  name: string;
  icon: LucideIcon;
  color: string;
  ready: boolean;
  /** Pay-per-use product: always active, no subscription plans. */
  usageBased?: boolean;
  /** Included with every account (no plan needed to open it). */
  included?: boolean;
  tabs: ProductTab[];
  pitch: string;
}

const soonTabs: ProductTab[] = [];

export const PRODUCTS: Record<ProductId, ProductDef> = {
  crm: {
    id: "crm", name: "CRM de Vendas", icon: Users, color: "#38BDF8", ready: true, included: true,
    tabs: [
      { slug: "painel", label: "Dashboard" }, { slug: "funil", label: "Funil (Kanban)" }, { slug: "contatos", label: "Leads e contatos" },
      { slug: "empresas", label: "Empresas" }, { slug: "atividades", label: "Atividades" }, { slug: "automacoes", label: "Automações" },
    ],
    pitch: "Funis, leads, follow-ups, automações e dashboard comercial.",
  },
  link_bio: {
    id: "link_bio", name: "Link na Bio", icon: Link2, color: "#818CF8", ready: true,
    pitch: "Sua vitrine na bio com catálogo e PIX.",
    tabs: [
      { slug: "painel", label: "Painel" }, { slug: "minha-pagina", label: "Minha página" },
      { slug: "links", label: "Links & Catálogo" }, { slug: "aparencia", label: "Aparência" },
      { slug: "metricas", label: "Métricas" }, { slug: "assinatura", label: "Assinatura" },
    ],
  },
  chatbot: {
    id: "chatbot", name: "Atendimento Chatbot", icon: Bot, color: "#10B981", ready: true,
    pitch: "Bot de atendimento com fluxos visuais para WhatsApp e Webchat.",
    tabs: [
      { slug: "painel", label: "Painel" }, { slug: "fluxos", label: "Fluxos" },
      { slug: "simulador", label: "Simulador" }, { slug: "conexoes", label: "Conexões" },
      { slug: "metricas", label: "Métricas" }, { slug: "assinatura", label: "Assinatura" },
    ],
  },
  marketing: {
    id: "marketing", name: "Marketing Digital", icon: Megaphone, color: "#F472B6", ready: false,
    pitch: "Conecte redes, planeje e agende postagens.",
    tabs: [
      { slug: "painel", label: "Painel" }, { slug: "redes", label: "Redes sociais" },
      { slug: "calendario", label: "Calendário" }, { slug: "metricas", label: "Métricas" },
      { slug: "assinatura", label: "Assinatura" },
    ],
  },
  erp: { id: "erp", name: "ERP", icon: Network, color: "#38BDF8", ready: false, tabs: soonTabs, pitch: "Estoque, financeiro e notas em um só lugar." },
  rh: {
    id: "rh", name: "RH", icon: IdCard, color: "#F87171", ready: true,
    tabs: [
      { slug: "curriculos", label: "Meu currículo" }, { slug: "assinatura", label: "Assinatura" },//{ slug: "vagas", label: "Recrutamento / ATS" },
      //{ slug: "colaboradores", label: "Colaboradores" }, { slug: "ponto", label: "Ponto e Jornada" },
      //{ slug: "ferias", label: "Férias e Afastamentos" }, { slug: "folha", label: "Folha de Pagamento" },
      //{ slug: "avaliacao", label: "Avaliação e PDI" }, { slug: "assinatura", label: "Assinatura" },
    ],
    pitch: "Currículos, recrutamento, colaboradores, ponto e folha.",
  },
  assinatura_docs: {
    id: "assinatura_docs", name: "Assinatura de Documentos", icon: FileSignature, color: "#2DD4BF", ready: true,
    pitch: "Upload, envio e assinatura eletrônica de contratos com protocolo.",
    tabs: [
      { slug: "painel", label: "Painel" }, { slug: "documentos", label: "Meus Documentos" },
      { slug: "assinados", label: "Documentos Assinados" },
      { slug: "metricas", label: "Métricas" },
      { slug: "assinatura", label: "Assinatura" },
    ],
  },
  recebimento: { id: "recebimento", name: "Recebimentos", icon: Receipt, color: "#34D399", ready: false, tabs: soonTabs, pitch: "Cobranças recorrentes, boletos e conciliação." },
  email_api: {
    id: "email_api", name: "Email API", icon: Mail, color: "#FBBF24", ready: false, usageBased: false,
    pitch: "Envio transacional com domínios próprios. 1º domínio grátis, depois pague pelo uso.",
    tabs: [
      { slug: "email", label: "Email" }, { slug: "metricas", label: "Métricas" }, { slug: "inboxes", label: "Inboxes" },
      { slug: "smtp", label: "SMTP Próprio" }, { slug: "warming", label: "Aquecimento IP" },
      { slug: "automations", label: "Automations" }, { slug: "domains", label: "Domains" }, { slug: "logs", label: "Logs" },
      { slug: "api-keys", label: "API Keys" }, { slug: "webhooks", label: "Webhooks" },
      { slug: "faturamento", label: "Consumo e fatura" }, { slug: "docs", label: "Documentação" },
    ],
  },
  payments_api: {
    id: "payments_api", name: "Xesma Pagamento", icon: CreditCard, color: "#2DD4BF", ready: false, usageBased: true,
    tabs: [
      { slug: "painel", label: "Visão geral" }, { slug: "checkout", label: "Checkout" },
      { slug: "chaves", label: "Chaves API" }, { slug: "transacoes", label: "Transações" },
      { slug: "ledger", label: "Ledger" }, { slug: "repasses", label: "Repasses" },
      { slug: "webhooks", label: "Webhooks" }, { slug: "docs", label: "Documentação" },
    ],
    pitch: "Orquestrador de pagamentos, checkout, billing e ledger.",
  },
  marketplace: {
    id: "marketplace", name: "Marketplace", icon: Store, color: "#C084FC", ready: false, usageBased: true,
    tabs: [
      { slug: "painel", label: "Visão geral" }, { slug: "lojistas", label: "Lojistas" },
      { slug: "produtos", label: "Produtos" }, { slug: "pedidos", label: "Pedidos" },
      { slug: "chaves", label: "Chaves API" }, { slug: "consumo", label: "Consumo" },
    ],
    pitch: "Marketplace multi-seller por consumo sob demanda.",
  },
};

export const CATEGORIES: { name: string; color: string; items: ProductId[] }[] = [
  { name: "Vendas e presença digital", color: "#FBBF24", items: ["crm", "link_bio", "chatbot", "marketing"] },
  { name: "Gestão da empresa", color: "#38BDF8", items: ["erp", "rh", "assinatura_docs", "recebimento"] },
  { name: "APIs para desenvolvedores", color: "#C084FC", items: ["email_api", "payments_api", "marketplace"] },
];

export const BRAND = {
  name: "xesma",
  domain: "xesma.com",
  api: "api.xesma.com",
  logo: "/logo-xesma.png",
};
