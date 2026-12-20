import { useLocalStore, uid } from "@/hooks/useLocalStore";

export type LeadStage = "novo" | "bot" | "humano" | "concluido";
export type NodeType = "mensagem" | "menu" | "faq" | "captura";
export type CaptureField = "nome" | "email" | "telefone";

export interface ChatLead {
  id: string; name: string; channel: "whatsapp" | "webchat"; message: string;
  data: Partial<Record<CaptureField, string>>; stage: LeadStage; at: string;
}
export interface NodeOption { id: string; label: string; answer: string; next: string }
export interface FlowNode { id: string; type: NodeType; text: string; options: NodeOption[]; field: CaptureField; next: string }
export interface Flow { id: string; name: string; active: boolean; nodes: FlowNode[] }
export interface Attendant { id: string; name: string }
export interface ChatStore {
  leads: ChatLead[]; flows: Flow[]; attendants: Attendant[];
  whatsapp: { connected: boolean; number: string }; webchat: { connected: boolean; color: string; greeting: string };
  monthCount: number; month: string;
}

export const LIMITS: Record<string, { flows: number; attendants: number; monthly: number; broadcast: boolean }> = {
  inicial: { flows: 1, attendants: 1, monthly: 300, broadcast: false },
  intermediario: { flows: 5, attendants: 3, monthly: 2500, broadcast: false },
  ilimitado: { flows: Infinity, attendants: Infinity, monthly: Infinity, broadcast: true },
};

export const node = (type: NodeType, text = ""): FlowNode => ({ id: uid(), type, text, options: [], field: "nome", next: "" });
export const opt = (label: string, next = "", answer = ""): NodeOption => ({ id: uid(), label, next, answer });

function sampleFlow(): Flow {
  const capture = node("captura", "Para continuarmos, qual é o seu nome?");
  const email = node("captura", "E o seu e-mail?");
  email.field = "email";
  const faq = node("faq", "Pergunte algo como: horário, entrega ou preço.");
  faq.options = [opt("horário", "", "Atendemos de segunda a sábado, das 9h às 18h."), opt("entrega", "", "Entregamos em até 3 dias úteis."), opt("preço", "", "Os preços estão no nosso catálogo do Link na Bio.")];
  const done = node("mensagem", "Obrigado! Um atendente vai falar com você em breve.");
  const menu = node("menu", "Olá! 👋 Como posso ajudar? Digite o número:");
  menu.options = [opt("Dúvidas frequentes", faq.id), opt("Fazer um pedido", capture.id), opt("Falar com um humano", "humano")];
  capture.next = email.id;
  email.next = done.id;
  return { id: uid(), name: "Atendimento principal", active: true, nodes: [menu, faq, capture, email, done] };
}

export function useChatStore() {
  return useLocalStore<ChatStore>("chatbot", () => ({
    leads: [
      { id: uid(), name: "Mariana Costa", channel: "whatsapp", message: "Quero saber o preço", data: {}, stage: "novo", at: new Date().toISOString() },
      { id: uid(), name: "João Silva", channel: "webchat", message: "Qual o prazo de entrega?", data: {}, stage: "bot", at: new Date().toISOString() },
    ],
    flows: [sampleFlow()],
    attendants: [{ id: uid(), name: "Você" }],
    whatsapp: { connected: false, number: "" },
    webchat: { connected: false, color: "#10B981", greeting: "Olá! Posso ajudar?" },
    monthCount: 0,
    month: new Date().toISOString().slice(0, 7),
  }));
}
