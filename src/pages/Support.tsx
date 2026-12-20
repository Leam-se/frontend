import { useState } from "react";
import { LifeBuoy, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel, fieldCls } from "@/components/common/ui";
import { useLocalStore, uid } from "@/hooks/useLocalStore";

interface Ticket { id: string; subject: string; message: string; at: string; status: "aberto" | "respondido" }

const FAQ = [
  ["Como ativo um produto?", "Abra o produto na barra lateral e vá em Assinatura. Você pode pagar pelo Stripe ou ativar em modo teste."],
  ["Posso trocar a moeda?", "Sim. Use o seletor de moeda no topo — os preços são convertidos a partir do real (BRL)."],
  ["Meus dados ficam salvos?", "Os dados de cada produto ficam salvos neste navegador; assinaturas e cadastro ficam na sua conta."],
];

export default function Support() {
  const [tickets, setTickets] = useLocalStore<Ticket[]>("support", () => []);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  return (
    <div className="animate-rise">
      <PageHeader title="Suporte" subtitle="Tire dúvidas ou abra um chamado com a equipe xesma." icon={<LifeBuoy className="mt-1 size-6 text-cyan" />} />
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Panel>
          <h2 className="mb-4 font-heading font-semibold text-white">Abrir chamado</h2>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              setTickets((t) => [{ id: uid(), subject, message, at: new Date().toISOString(), status: "aberto" }, ...t]);
              setSubject("");
              setMessage("");
              toast.success("Chamado registrado. Responderemos pelo seu e-mail.");
            }}
          >
            <input required className={fieldCls} placeholder="Assunto" value={subject} onChange={(e) => setSubject(e.target.value)} data-testid="support-subject" />
            <textarea required rows={5} className={`${fieldCls} h-auto py-2`} placeholder="Descreva o que aconteceu" value={message} onChange={(e) => setMessage(e.target.value)} data-testid="support-message" />
            <Button type="submit" data-testid="support-submit"><Send className="size-4" /> Enviar</Button>
          </form>
          <ul className="mt-6 space-y-2" data-testid="support-tickets">
            {tickets.map((t) => (
              <li key={t.id} className="rounded-lg border border-line p-3 text-sm">
                <div className="flex justify-between"><span className="font-medium text-white">{t.subject}</span><span className="text-xs text-amber-300">{t.status}</span></div>
                <p className="mt-1 text-dim">{t.message}</p>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel>
          <h2 className="mb-4 font-heading font-semibold text-white">Perguntas frequentes</h2>
          <div className="space-y-4">
            {FAQ.map(([q, a]) => (
              <div key={q}>
                <p className="font-medium text-white">{q}</p>
                <p className="mt-1 text-sm text-dim">{a}</p>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
