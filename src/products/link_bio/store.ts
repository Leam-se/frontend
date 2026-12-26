import { useLocalStore, uid } from "@/hooks/useLocalStore";

export type BioStage = "rascunho" | "publicada" | "destaque" | "pausada";
export type BlockType = "link" | "image_button" | "youtube" | "form";

export interface SocialLink { id: string; network: string; url: string }
export interface BioBlock { id: string; type: BlockType; title: string; url: string; image: string; clicks: number }
export interface CatalogItem { id: string; title: string; description: string; price_cents: number; image: string }
export interface BioTheme { bg1: string; bg2: string; gradient: boolean; button: string; buttonText: string; text: string; preset: string }
export interface BioPage {
  id: string; slug: string; title: string; bio: string; avatar: string;
  theme: BioTheme; socials: SocialLink[]; blocks: BioBlock[]; catalog: CatalogItem[];
  pixKey: string; pixName: string; pixCity: string; domain: string;
  stage: BioStage; views: number; createdAt: string;
}
export interface BioLead { id: string; pageId: string; name: string; email: string; phone: string; at: string }
export interface BioOrder { id: string; pageId: string; itemId: string; title: string; price_cents: number; buyer: string; status: "aguardando" | "pago"; txid: string; at: string }
export interface BioStore { pages: BioPage[]; activeId: string; leads: BioLead[]; orders: BioOrder[] }

export const NETWORKS = ["instagram", "whatsapp", "tiktok", "youtube", "facebook", "linkedin", "x", "telegram", "pinterest", "site"] as const;

export const PRESETS: Record<string, Omit<BioTheme, "preset">> = {
  Noite: { bg1: "#0D1117", bg2: "#11161D", gradient: false, button: "#10B981", buttonText: "#04130D", text: "#FFFFFF" },
  Oceano: { bg1: "#0E7490", bg2: "#164E63", gradient: true, button: "#FFFFFF", buttonText: "#0E7490", text: "#FFFFFF" },
  Areia: { bg1: "#F5EBDD", bg2: "#F5EBDD", gradient: false, button: "#1F2937", buttonText: "#FFFFFF", text: "#1F2937" },
};

export function newPage(n: number): BioPage {
  return {
    id: uid(), slug: `${n === 1 ? "minha-marca" : `pagina-${n}`}-${uid().slice(0, 5).toLowerCase()}`, title: n === 1 ? "Minha Marca" : `Página ${n}`,
    bio: "Bem-vindo! Confira meus links e produtos.", avatar: "",
    theme: { ...PRESETS.Noite, preset: "Noite" },
    socials: [{ id: uid(), network: "instagram", url: "https://instagram.com/minhamarca" }],
    blocks: [{ id: uid(), type: "link", title: "Fale comigo no WhatsApp", url: "https://wa.me/5511999999999", image: "", clicks: 0 }],
    catalog: [], pixKey: "", pixName: "", pixCity: "", domain: "",
    stage: "rascunho", views: 0, createdAt: new Date().toISOString(),
  };
}

export function useBioStore() {
  return useLocalStore<BioStore>("link_bio", () => {
    const p = newPage(1);
    return { pages: [p], activeId: p.id, leads: [], orders: [] };
  });
}

export function usePageOps() {
  const [store, setStore] = useBioStore();
  const page = store.pages.find((p) => p.id === store.activeId) ?? store.pages[0];
  const updatePage = (id: string, fn: (p: BioPage) => BioPage) =>
    setStore((s) => ({ ...s, pages: s.pages.map((p) => (p.id === id ? fn(p) : p)) }));
  const update = (patch: Partial<BioPage>) => updatePage(page.id, (p) => ({ ...p, ...patch }));
  return { store, setStore, page, update, updatePage };
}
