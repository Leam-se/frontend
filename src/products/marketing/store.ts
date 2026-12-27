import { useLocalStore, uid } from "@/hooks/useLocalStore";

export type PostStage = "ideias" | "criacao" | "agendado" | "publicado";
export type Network = "instagram" | "facebook" | "tiktok" | "linkedin" | "youtube" | "whatsapp";

export interface SocialAccount { network: Network; connected: boolean; handle: string; followers: number }
export interface Post { id: string; title: string; caption: string; image: string; networks: Network[]; scheduledAt: string; stage: PostStage; createdAt: string; likes: number; reach: number }
export interface MktStore { accounts: SocialAccount[]; posts: Post[] }

export const NETWORK_META: Record<Network, { label: string; color: string }> = {
  instagram: { label: "Instagram", color: "#E1306C" },
  facebook: { label: "Facebook", color: "#1877F2" },
  tiktok: { label: "TikTok", color: "#25F4EE" },
  linkedin: { label: "LinkedIn", color: "#0A66C2" },
  youtube: { label: "YouTube", color: "#FF0000" },
  whatsapp: { label: "WhatsApp Status", color: "#25D366" },
};

const inDays = (d: number, h = 10) => {
  const x = new Date();
  x.setDate(x.getDate() + d);
  x.setHours(h, 0, 0, 0);
  return x.toISOString();
};

export const emptyPost = (): Post => ({ id: uid(), title: "", caption: "", image: "", networks: [], scheduledAt: "", stage: "ideias", createdAt: new Date().toISOString(), likes: 0, reach: 0 });

export function useMktStore() {
  return useLocalStore<MktStore>("marketing", () => ({
    accounts: (Object.keys(NETWORK_META) as Network[]).map((n) => ({ network: n, connected: false, handle: "", followers: 0 })),
    posts: [
      { ...emptyPost(), title: "Lançamento da coleção", caption: "Novidades chegando! ✨", stage: "ideias" },
      { ...emptyPost(), title: "Bastidores da equipe", caption: "Um dia na nossa rotina.", stage: "criacao" },
      { ...emptyPost(), title: "Promoção de sexta", caption: "20% off só hoje!", stage: "agendado", scheduledAt: inDays(3, 18), networks: ["instagram"] },
    ],
  }));
}
