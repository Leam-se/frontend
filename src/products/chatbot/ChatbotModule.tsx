import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowDown, Bot, Globe, MessageCircle, Plus, Power, RotateCcw, Send, Trash2, UserPlus, Megaphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Kanban } from "@/components/common/Kanban";
import { PageHeader, Panel, ProGate, StatCard, fieldCls } from "@/components/common/ui";
import { useSubscriptions } from "@/shared/SubscriptionContext";
import { uid } from "@/hooks/useLocalStore";
import { cn } from "@/lib/utils";
import { LIMITS, node, opt, useChatStore, type ChatLead, type ChatStore, type Flow, type FlowNode, type LeadStage, type NodeType, type CaptureField } from "./store";

const STAGES = [
  { id: "novo", title: "Novo Lead", color: "#22D3EE" },
  { id: "bot", title: "Em Atendimento Bot", color: "#10B981" },
  { id: "humano", title: "Aguardando Humano", color: "#FBBF24" },
  { id: "concluido", title: "Concluído", color: "#8B949E" },
];
const NODE_LABEL: Record<NodeType, string> = { mensagem: "Mensagem", menu: "Menu numérico", faq: "FAQ (palavras-chave)", captura: "Captura de dado" };

export default function ChatbotModule({ tab }: { tab: string }) {
  const { planOf } = useSubscriptions();
  const plan = planOf("chatbot") ?? "inicial";
  const limits = LIMITS[plan] ?? LIMITS.inicial;
  const [store, setStore] = useChatStore();
  const month = new Date().toISOString().slice(0, 7);
  useEffect(() => {
    if (store.month !== month) setStore((s) => ({ ...s, month, monthCount: 0 }));
  }, [store.month, month, setStore]);

  if (tab === "fluxos") return <FlowBuilder store={store} setStore={setStore} maxFlows={limits.flows} />;
  if (tab === "simulador") return <Simulator store={store} setStore={setStore} monthly={limits.monthly} />;
  if (tab === "conexoes") return <Connections store={store} setStore={setStore} maxAttendants={limits.attendants} broadcast={limits.broadcast} />;
  if (tab === "metricas") return <ChatMetrics store={store} monthly={limits.monthly} />;
  return <LeadsBoard store={store} setStore={setStore} />;
}

type P = { store: ChatStore; setStore: (fn: (s: ChatStore) => ChatStore) => void };

function LeadsBoard({ store, setStore }: P) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: "", message: "", channel: "whatsapp" as ChatLead["channel"] });
  return (
    <>
      <PageHeader title="Atendimento Chatbot" subtitle="Leads por etapa do atendimento. Arraste ou use as setas." actions={<Button onClick={() => setOpen(true)} data-testid="chat-add-lead"><UserPlus className="size-4" /> Novo lead</Button>} />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STAGES.map((s) => <StatCard key={s.id} label={s.title} value={store.leads.filter((l) => l.stage === s.id).length} color={s.color} testId={`chat-stat-${s.id}`} />)}
      </div>
      <Kanban
        testId="chat-kanban"
        columns={STAGES}
        items={store.leads.map((l) => ({ ...l, column: l.stage }))}
        onMove={(id, to) => setStore((s) => ({ ...s, leads: s.leads.map((l) => (l.id === id ? { ...l, stage: to as LeadStage } : l)) }))}
        renderCard={(l) => (
          <div>
            <div className="flex items-center justify-between">
              <p className="font-medium text-white">{l.name}</p>
              {l.channel === "whatsapp" ? <MessageCircle className="size-3.5 text-emerald" /> : <Globe className="size-3.5 text-cyan" />}
            </div>
            <p className="mt-1 line-clamp-2 text-xs text-dim">{l.message}</p>
            {Object.entries(l.data).map(([k, v]) => <p key={k} className="text-[11px] text-[#6E7681]">{k}: {v}</p>)}
            <button className="mt-1 text-[11px] text-dim hover:text-red-400" onClick={() => setStore((s) => ({ ...s, leads: s.leads.filter((x) => x.id !== l.id) }))} data-testid={`chat-delete-lead-${l.id}`}>excluir</button>
          </div>
        )}
      />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Novo lead</DialogTitle></DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              setStore((s) => ({ ...s, leads: [{ id: uid(), ...f, data: {}, stage: "novo", at: new Date().toISOString() }, ...s.leads] }));
              setF({ name: "", message: "", channel: "whatsapp" });
              setOpen(false);
              toast.success("Lead criado");
            }}
          >
            <input required className={fieldCls} placeholder="Nome" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} data-testid="chat-lead-name" />
            <input className={fieldCls} placeholder="Mensagem" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} data-testid="chat-lead-message" />
            <select className={fieldCls} value={f.channel} onChange={(e) => setF({ ...f, channel: e.target.value as ChatLead["channel"] })}>
              <option value="whatsapp">WhatsApp</option><option value="webchat">Webchat</option>
            </select>
            <Button type="submit" className="w-full" data-testid="chat-lead-submit">Criar</Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

function FlowBuilder({ store, setStore, maxFlows }: P & { maxFlows: number }) {
  const [sel, setSel] = useState(store.flows[0]?.id ?? "");
  const flow = store.flows.find((f) => f.id === sel) ?? store.flows[0];
  const activeCount = store.flows.filter((f) => f.active).length;
  const setFlow = (id: string, fn: (f: Flow) => Flow) => setStore((s) => ({ ...s, flows: s.flows.map((f) => (f.id === id ? fn(f) : f)) }));
  const setNode = (nid: string, patch: Partial<FlowNode>) => flow && setFlow(flow.id, (f) => ({ ...f, nodes: f.nodes.map((n) => (n.id === nid ? { ...n, ...patch } : n)) }));
  const label = (id: string) => (id === "humano" ? "→ Transferir para humano" : id ? `→ ${flow?.nodes.findIndex((n) => n.id === id) + 1}. ${NODE_LABEL[flow!.nodes.find((n) => n.id === id)?.type ?? "mensagem"]}` : "→ Fim");
  const targets = (n: FlowNode) => (
    <>
      <option value="">Fim da conversa</option>
      <option value="humano">Transferir para humano</option>
      {flow!.nodes.filter((x) => x.id !== n.id).map((x) => <option key={x.id} value={x.id}>{flow!.nodes.indexOf(x) + 1}. {x.text.slice(0, 30) || NODE_LABEL[x.type]}</option>)}
    </>
  );

  return (
    <>
      <PageHeader
        title="Construtor de fluxos"
        subtitle={`Fluxos ativos: ${activeCount}/${maxFlows === Infinity ? "∞" : maxFlows}. O primeiro bloco é o início da conversa.`}
        actions={
          <Button
            onClick={() => {
              const f: Flow = { id: uid(), name: `Fluxo ${store.flows.length + 1}`, active: false, nodes: [node("mensagem", "Olá! Bem-vindo.")] };
              setStore((s) => ({ ...s, flows: [...s.flows, f] }));
              setSel(f.id);
            }}
            data-testid="flow-add"
          >
            <Plus className="size-4" /> Novo fluxo
          </Button>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <div className="space-y-2">
          {store.flows.map((f) => (
            <div key={f.id} className={cn("flex items-center gap-2 rounded-lg border p-2.5 transition-colors", f.id === flow?.id ? "border-emerald/50 bg-emerald/5" : "border-line bg-panel hover:border-line-2")}>
              <button className="min-w-0 flex-1 truncate text-left text-sm text-white" onClick={() => setSel(f.id)} data-testid={`flow-select-${f.id}`}>{f.name}</button>
              <button
                title={f.active ? "Desativar" : "Ativar"}
                onClick={() => {
                  if (!f.active && activeCount >= maxFlows) return toast.error(`Seu plano permite ${maxFlows} fluxo(s) ativo(s). Faça upgrade.`);
                  setFlow(f.id, (x) => ({ ...x, active: !x.active }));
                }}
                className={cn("rounded-md p-1", f.active ? "text-emerald" : "text-[#6E7681] hover:text-white")}
                data-testid={`flow-toggle-${f.id}`}
              >
                <Power className="size-4" />
              </button>
            </div>
          ))}
        </div>
        {flow && (
          <div className="min-w-0">
            <div className="mb-4 flex flex-wrap gap-2">
              <input className={cn(fieldCls, "max-w-xs")} value={flow.name} onChange={(e) => setFlow(flow.id, (f) => ({ ...f, name: e.target.value }))} data-testid="flow-name-input" />
              {(Object.keys(NODE_LABEL) as NodeType[]).map((t) => (
                <Button key={t} variant="outline" size="sm" className="h-10" onClick={() => setFlow(flow.id, (f) => ({ ...f, nodes: [...f.nodes, node(t, t === "captura" ? "Qual é o seu nome?" : "")] }))} data-testid={`flow-add-node-${t}`}>
                  <Plus className="size-3.5" /> {NODE_LABEL[t]}
                </Button>
              ))}
              {store.flows.length > 1 && (
                <Button variant="outline" size="sm" className="h-10" onClick={() => { setStore((s) => ({ ...s, flows: s.flows.filter((f) => f.id !== flow.id) })); setSel(""); }} data-testid="flow-delete">
                  <Trash2 className="size-3.5" /> Excluir fluxo
                </Button>
              )}
            </div>
            <div className="space-y-0">
              {flow.nodes.map((n, i) => (
                <div key={n.id}>
                  {i > 0 && <div className="flex justify-center py-1 text-line-2"><ArrowDown className="size-4" /></div>}
                  <Panel className="relative border-l-2" style={{ borderLeftColor: n.type === "menu" ? "#22D3EE" : n.type === "faq" ? "#818CF8" : n.type === "captura" ? "#FBBF24" : "#10B981" }} data-testid={`flow-node-${n.id}`}>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-dim">{i + 1}. {NODE_LABEL[n.type]} {i === 0 && <span className="ml-1 text-emerald">· início</span>}</span>
                      {flow.nodes.length > 1 && <button className="text-dim hover:text-red-400" onClick={() => setFlow(flow.id, (f) => ({ ...f, nodes: f.nodes.filter((x) => x.id !== n.id) }))} aria-label="Remover bloco" data-testid={`flow-remove-node-${n.id}`}><Trash2 className="size-4" /></button>}
                    </div>
                    <textarea rows={2} className={cn(fieldCls, "h-auto py-2")} value={n.text} placeholder="Mensagem do bot" onChange={(e) => setNode(n.id, { text: e.target.value })} data-testid={`flow-node-text-${n.id}`} />
                    {n.type === "captura" && (
                      <select className={cn(fieldCls, "mt-2 max-w-xs")} value={n.field} onChange={(e) => setNode(n.id, { field: e.target.value as CaptureField })}>
                        <option value="nome">Salvar como: nome</option><option value="email">Salvar como: e-mail</option><option value="telefone">Salvar como: telefone</option>
                      </select>
                    )}
                    {(n.type === "menu" || n.type === "faq") && (
                      <div className="mt-3 space-y-2">
                        {n.options.map((o, oi) => (
                          <div key={o.id} className="flex flex-col gap-2 sm:flex-row">
                            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-line font-mono text-sm text-white">{n.type === "menu" ? oi + 1 : "?"}</span>
                            <input className={fieldCls} value={o.label} placeholder={n.type === "menu" ? "Opção" : "Palavra-chave"} onChange={(e) => setNode(n.id, { options: n.options.map((x) => (x.id === o.id ? { ...x, label: e.target.value } : x)) })} />
                            {n.type === "faq" ? (
                              <input className={fieldCls} value={o.answer} placeholder="Resposta" onChange={(e) => setNode(n.id, { options: n.options.map((x) => (x.id === o.id ? { ...x, answer: e.target.value } : x)) })} />
                            ) : (
                              <select className={fieldCls} value={o.next} onChange={(e) => setNode(n.id, { options: n.options.map((x) => (x.id === o.id ? { ...x, next: e.target.value } : x)) })}>{targets(n)}</select>
                            )}
                            <Button variant="outline" size="icon" className="shrink-0" onClick={() => setNode(n.id, { options: n.options.filter((x) => x.id !== o.id) })} aria-label="Remover opção"><Trash2 className="size-4" /></Button>
                          </div>
                        ))}
                        <Button size="sm" variant="ghost" onClick={() => setNode(n.id, { options: [...n.options, opt("")] })} data-testid={`flow-add-option-${n.id}`}><Plus className="size-3.5" /> Opção</Button>
                      </div>
                    )}
                    {n.type !== "menu" && (
                      <div className="mt-2 flex items-center gap-2 text-xs text-dim">
                        Depois:
                        <select className={cn(fieldCls, "h-8 max-w-xs text-xs")} value={n.next} onChange={(e) => setNode(n.id, { next: e.target.value })} data-testid={`flow-node-next-${n.id}`}>{targets(n)}</select>
                        <span className="hidden text-cyan sm:inline">{label(n.next)}</span>
                      </div>
                    )}
                  </Panel>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

interface Msg { from: "bot" | "user"; text: string }

function Simulator({ store, setStore, monthly }: P & { monthly: number }) {
  const flows = store.flows.filter((f) => f.active);
  const [flowId, setFlowId] = useState(flows[0]?.id ?? "");
  const flow = flows.find((f) => f.id === flowId) ?? flows[0];
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [cur, setCur] = useState<string>("");
  const [data, setData] = useState<Partial<Record<CaptureField, string>>>({});
  const [input, setInput] = useState("");
  const [ended, setEnded] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs]);

  const byId = (id: string) => flow?.nodes.find((n) => n.id === id);
  const render = (n: FlowNode) => (n.type === "menu" ? `${n.text}\n${n.options.map((o, i) => `${i + 1}. ${o.label}`).join("\n")}` : n.text);

  const finish = (stage: LeadStage, d: typeof data, firstMsg: string) => {
    setEnded(true);
    setStore((s) => ({
      ...s,
      monthCount: s.monthCount + 1,
      leads: [{ id: uid(), name: d.nome || "Visitante do simulador", channel: "webchat", message: d.email || (firstMsg && isNaN(Number(firstMsg)) ? firstMsg : "Conversa pelo simulador"), data: d, stage, at: new Date().toISOString() }, ...s.leads],
    }));
    toast.success(stage === "humano" ? "Lead enviado para 'Aguardando Humano'" : "Atendimento registrado no Kanban");
  };

  const goto = (id: string, acc: Msg[], d: typeof data) => {
    const firstUser = acc.find((m) => m.from === "user")?.text ?? "";
    if (id === "humano") {
      setMsgs([...acc, { from: "bot", text: "Certo! Vou transferir você para um atendente humano. 🙋" }]);
      return finish("humano", d, firstUser);
    }
    let n = byId(id);
    const out = [...acc];
    // auto-advance through plain messages
    while (n && n.type === "mensagem") {
      out.push({ from: "bot", text: n.text });
      if (n.next === "humano") {
        out.push({ from: "bot", text: "Transferindo para um atendente humano. 🙋" });
        setMsgs(out);
        return finish("humano", d, firstUser);
      }
      n = n.next ? byId(n.next) : undefined;
    }
    if (!n) {
      setMsgs(out);
      return finish("concluido", d, firstUser);
    }
    out.push({ from: "bot", text: render(n) });
    setMsgs(out);
    setCur(n.id);
  };

  const start = () => {
    if (!flow) return;
    if (store.monthCount >= monthly) return toast.error("Limite mensal de atendimentos do seu plano atingido.");
    setEnded(false);
    setData({});
    goto(flow.nodes[0].id, [], {});
  };

  const send = () => {
    const text = input.trim();
    if (!text || ended) return;
    setInput("");
    const acc: Msg[] = [...msgs, { from: "user", text }];
    const n = byId(cur);
    if (!n) return;
    if (n.type === "menu") {
      const idx = parseInt(text, 10) - 1;
      const o = n.options[idx] ?? n.options.find((x) => x.label.toLowerCase() === text.toLowerCase());
      if (!o) return setMsgs([...acc, { from: "bot", text: `Opção inválida. Digite um número de 1 a ${n.options.length}.` }]);
      return goto(o.next, acc, data);
    }
    if (n.type === "faq") {
      const o = n.options.find((x) => x.label && text.toLowerCase().includes(x.label.toLowerCase()));
      const acc2: Msg[] = [...acc, { from: "bot", text: o ? o.answer : "Não encontrei uma resposta para isso." }];
      return n.next ? goto(n.next, acc2, data) : (setMsgs(acc2), finish(o ? "concluido" : "humano", data, text));
    }
    if (n.type === "captura") {
      if (n.field === "email" && !/^\S+@\S+\.\S+$/.test(text)) return setMsgs([...acc, { from: "bot", text: "E-mail inválido, tente novamente." }]);
      const d = { ...data, [n.field]: text };
      setData(d);
      return goto(n.next, acc, d);
    }
  };

  return (
    <>
      <PageHeader title="Simulador" subtitle={`Teste seus fluxos ativos como um cliente. Atendimentos este mês: ${store.monthCount}/${monthly === Infinity ? "∞" : monthly}.`} />
      {flows.length === 0 ? (
        <Panel><p className="text-sm text-dim">Nenhum fluxo ativo. Ative um fluxo em "Fluxos".</p></Panel>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
          <div className="overflow-hidden rounded-2xl border border-line bg-panel" data-testid="chat-simulator">
            <div className="flex items-center gap-2 border-b border-line bg-alt px-4 py-3">
              <span className="grid size-8 place-items-center rounded-full bg-emerald/15"><Bot className="size-4 text-emerald" /></span>
              <select className="flex-1 bg-transparent text-sm text-white focus:outline-none" value={flow?.id} onChange={(e) => { setFlowId(e.target.value); setMsgs([]); setCur(""); }}>
                {flows.map((f) => <option key={f.id} value={f.id} className="bg-panel">{f.name}</option>)}
              </select>
              <button onClick={start} className="text-dim hover:text-white" title="Reiniciar" data-testid="chat-sim-restart"><RotateCcw className="size-4" /></button>
            </div>
            <div className="scroll-thin h-96 space-y-2 overflow-y-auto p-4">
              {msgs.length === 0 && <Button className="mx-auto mt-32 flex" onClick={start} data-testid="chat-sim-start">Iniciar conversa</Button>}
              {msgs.map((m, i) => (
                <div key={i} className={cn("max-w-[85%] whitespace-pre-line rounded-2xl px-3 py-2 text-sm animate-rise", m.from === "bot" ? "rounded-tl-sm bg-line text-white" : "ml-auto rounded-tr-sm bg-emerald text-[#04130D]")} data-testid={`chat-sim-msg-${i}`}>
                  {m.text}
                </div>
              ))}
              {ended && <p className="pt-2 text-center text-xs text-dim">Conversa encerrada · lead salvo no Kanban</p>}
              <div ref={endRef} />
            </div>
            <form className="flex gap-2 border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); send(); }}>
              <input className={fieldCls} value={input} onChange={(e) => setInput(e.target.value)} placeholder={ended ? "Reinicie para conversar" : "Digite sua mensagem"} disabled={ended || msgs.length === 0} data-testid="chat-sim-input" />
              <Button type="submit" size="icon" disabled={ended || msgs.length === 0} aria-label="Enviar" data-testid="chat-sim-send"><Send className="size-4" /></Button>
            </form>
          </div>
          <Panel>
            <h2 className="mb-3 font-heading font-semibold text-white">Dados capturados</h2>
            {Object.keys(data).length === 0 ? <p className="text-sm text-dim">Os dados coletados pelos blocos de captura aparecem aqui.</p> : (
              <dl className="space-y-1 text-sm">{Object.entries(data).map(([k, v]) => <div key={k} className="flex gap-2"><dt className="w-20 text-dim">{k}</dt><dd className="text-white">{v}</dd></div>)}</dl>
            )}
          </Panel>
        </div>
      )}
    </>
  );
}

function Connections({ store, setStore, maxAttendants, broadcast }: P & { maxAttendants: number; broadcast: boolean }) {
  const [num, setNum] = useState(store.whatsapp.number);
  const [att, setAtt] = useState("");
  const [bc, setBc] = useState("");
  const snippet = `<script src="https://api.xesma.com/webchat.js" data-color="${store.webchat.color}" async></script>`;
  return (
    <>
      <PageHeader title="Conexões" subtitle="Canais de atendimento e equipe." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel data-testid="conn-whatsapp">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-heading font-semibold text-white"><MessageCircle className="size-4 text-emerald" /> WhatsApp</h2>
            <span className={cn("rounded-md px-2 py-0.5 text-xs", store.whatsapp.connected ? "bg-emerald/15 text-emerald" : "bg-line text-dim")} data-testid="conn-whatsapp-status">{store.whatsapp.connected ? "Conectado" : "Desconectado"}</span>
          </div>
          <div className="flex gap-2">
            <input className={fieldCls} placeholder="+55 11 99999-9999" value={num} onChange={(e) => setNum(e.target.value)} data-testid="conn-whatsapp-number" />
            <Button
              variant={store.whatsapp.connected ? "outline" : "default"}
              onClick={() => {
                if (!store.whatsapp.connected && num.replace(/\D/g, "").length < 10) return toast.error("Informe um número válido");
                setStore((s) => ({ ...s, whatsapp: { connected: !s.whatsapp.connected, number: num } }));
              }}
              data-testid="conn-whatsapp-toggle"
            >
              {store.whatsapp.connected ? "Desconectar" : "Conectar"}
            </Button>
          </div>
          <p className="mt-2 text-xs text-dim">Conexão de demonstração — a integração oficial com a API do WhatsApp Business ainda não está ativa.</p>
        </Panel>
        <Panel data-testid="conn-webchat">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-heading font-semibold text-white"><Globe className="size-4 text-cyan" /> Webchat</h2>
            <Button size="sm" variant={store.webchat.connected ? "outline" : "default"} onClick={() => setStore((s) => ({ ...s, webchat: { ...s.webchat, connected: !s.webchat.connected } }))} data-testid="conn-webchat-toggle">
              {store.webchat.connected ? "Desativar" : "Ativar"}
            </Button>
          </div>
          <div className="flex gap-2">
            <input type="color" value={store.webchat.color} onChange={(e) => setStore((s) => ({ ...s, webchat: { ...s.webchat, color: e.target.value } }))} className="size-10 cursor-pointer rounded border-0 bg-transparent" />
            <input className={fieldCls} value={store.webchat.greeting} onChange={(e) => setStore((s) => ({ ...s, webchat: { ...s.webchat, greeting: e.target.value } }))} />
          </div>
          <pre className="mt-3 overflow-x-auto rounded-lg bg-page p-3 font-mono text-[11px] text-cyan">{snippet}</pre>
        </Panel>
        <Panel>
          <h2 className="mb-3 font-heading font-semibold text-white">Atendentes ({store.attendants.length}/{maxAttendants === Infinity ? "∞" : maxAttendants})</h2>
          <form className="mb-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!att.trim()) return; if (store.attendants.length >= maxAttendants) return toast.error("Limite de atendentes do plano atingido"); setStore((s) => ({ ...s, attendants: [...s.attendants, { id: uid(), name: att.trim() }] })); setAtt(""); }}>
            <input className={fieldCls} placeholder="Nome do atendente" value={att} onChange={(e) => setAtt(e.target.value)} data-testid="conn-attendant-name" />
            <Button type="submit" data-testid="conn-attendant-add"><Plus className="size-4" /></Button>
          </form>
          <ul className="space-y-1">{store.attendants.map((a) => <li key={a.id} className="flex justify-between rounded-md px-2 py-1.5 text-sm text-white hover:bg-line">{a.name}{store.attendants.length > 1 && <button className="text-dim hover:text-red-400" onClick={() => setStore((s) => ({ ...s, attendants: s.attendants.filter((x) => x.id !== a.id) }))}><Trash2 className="size-3.5" /></button>}</li>)}</ul>
        </Panel>
        <ProGate unlocked={broadcast} product="chatbot" label="Disparo em massa">
          <Panel>
            <h2 className="mb-3 flex items-center gap-2 font-heading font-semibold text-white"><Megaphone className="size-4 text-amber-300" /> Disparo em massa</h2>
            <textarea rows={3} className={cn(fieldCls, "h-auto py-2")} placeholder="Mensagem para todos os leads" value={bc} onChange={(e) => setBc(e.target.value)} data-testid="conn-broadcast-text" />
            <Button className="mt-2" onClick={() => { if (!bc.trim()) return; toast.success(`Disparo agendado para ${store.leads.length} leads (simulado)`); setBc(""); }} data-testid="conn-broadcast-send">Enviar para {store.leads.length} leads</Button>
          </Panel>
        </ProGate>
      </div>
    </>
  );
}

function ChatMetrics({ store, monthly }: { store: ChatStore; monthly: number }) {
  const total = store.leads.length;
  const by = (s: LeadStage) => store.leads.filter((l) => l.stage === s).length;
  const botRate = total ? Math.round((by("concluido") / total) * 100) : 0;
  const pct = monthly === Infinity ? 0 : Math.min(100, (store.monthCount / monthly) * 100);
  return (
    <>
      <PageHeader title="Métricas · Chatbot" subtitle="Volume de atendimentos e desempenho do bot." />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Leads totais" value={total} testId="chat-metric-total" />
        <StatCard label="Concluídos" value={`${botRate}%`} color="#22D3EE" />
        <StatCard label="Aguardando humano" value={by("humano")} color="#FBBF24" />
        <StatCard label="WhatsApp / Webchat" value={`${store.leads.filter((l) => l.channel === "whatsapp").length} / ${store.leads.filter((l) => l.channel === "webchat").length}`} color="#818CF8" />
      </div>
      <Panel>
        <div className="mb-2 flex justify-between text-sm"><span className="text-white">Atendimentos no mês</span><span className="text-dim">{store.monthCount} / {monthly === Infinity ? "ilimitado" : monthly}</span></div>
        <div className="h-3 rounded-full bg-line"><div className="h-3 rounded-full bg-gradient-to-r from-emerald to-cyan transition-[width] duration-500" style={{ width: `${pct}%` }} /></div>
      </Panel>
    </>
  );
}
