import { useLocalStore, uid } from "@/hooks/useLocalStore";

export type DocStage = "rascunho" | "aguardando" | "assinado" | "expirado";
export interface Signature { kind: "draw" | "type"; data: string }
export interface Signer { id: string; name: string; email: string; docId: string; signedAt: string; signature: Signature | null }
export interface SignDoc {
  id: string; title: string; content: string; fileName: string; fileData: string;
  signers: Signer[]; stage: DocStage; expiresAt: string; hash: string; protocol: string; createdAt: string; signedAt: string;
}
export type Level = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export interface CvExperience { id: string; role: string; company: string; city: string; from: string; to: string; description: string }
export interface CvEducation { id: string; title: string; school: string; city: string; from: string; to: string }
export interface CvLanguage { id: string; name: string; listening: Level; reading: Level; speaking: Level; writing: Level }
export interface CvData {
  name: string; title: string; email: string; phone: string; address: string; birth: string; nationality: string; website: string;
  photo: string; summary: string; experience: CvExperience[]; education: CvEducation[];
  motherTongue: string; languages: CvLanguage[]; skills: string[]; digital: string[];
}
export interface DocsStore { docs: SignDoc[]; cv: CvData; createdThisPeriod: number }

export const LEVELS: Level[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

export const DOC_LIMITS: Record<string, { docs: number; signers: number; templates: boolean; cv: boolean }> = {
  semanal: { docs: 3, signers: 2, templates: false, cv: true },
  mensal: { docs: 20, signers: 5, templates: true, cv: true },
  pro: { docs: Infinity, signers: Infinity, templates: true, cv: true },
};

export const TEMPLATES: { name: string; content: string }[] = [
  { name: "Prestação de serviços", content: "CONTRATO DE PRESTAÇÃO DE SERVIÇOS\n\nCONTRATANTE: ____\nCONTRATADO: ____\n\nCláusula 1ª – Objeto: O CONTRATADO prestará os serviços de ____.\nCláusula 2ª – Valor: R$ ____, pagos em ____.\nCláusula 3ª – Prazo: ____ meses a contar da assinatura.\nCláusula 4ª – Foro: comarca de ____." },
  { name: "Acordo de confidencialidade (NDA)", content: "ACORDO DE CONFIDENCIALIDADE\n\nAs partes comprometem-se a manter sigilo sobre todas as informações trocadas, por prazo de 2 (dois) anos, sob pena de indenização pelos danos causados." },
  { name: "Recibo", content: "RECIBO\n\nRecebi de ____ a importância de R$ ____ referente a ____.\n\nLocal e data: ____" },
];

export const newSigner = (): Signer => ({ id: uid(), name: "", email: "", docId: "", signedAt: "", signature: null });

const inDays = (d: number) => new Date(Date.now() + d * 864e5).toISOString();

export function newDoc(): SignDoc {
  return { id: uid(), title: "", content: "", fileName: "", fileData: "", signers: [newSigner()], stage: "rascunho", expiresAt: inDays(7), hash: "", protocol: "", createdAt: new Date().toISOString(), signedAt: "" };
}

export function useDocsStore() {
  return useLocalStore<DocsStore>("assinatura_docs", () => ({
    docs: [{ ...newDoc(), title: "Contrato de exemplo", content: TEMPLATES[0].content, signers: [{ ...newSigner(), name: "Ana Souza", email: "ana@exemplo.com", docId: "529.982.247-25" }] }],
    cv: {
      name: "", title: "", email: "", phone: "", address: "", birth: "", nationality: "", website: "", photo: "", summary: "",
      experience: [], education: [], motherTongue: "Português", languages: [], skills: [], digital: [],
    },
    createdThisPeriod: 0,
  }));
}

export async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
