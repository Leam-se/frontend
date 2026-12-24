import { Link } from "react-router-dom";
import { ArrowUpRight, Lock } from "lucide-react";
import { PRODUCTS, type ProductId } from "@/constants/products";
import { useSubscriptions } from "@/shared/SubscriptionContext";
import { useWorkspace } from "@/shared/WorkspaceContext";
import { toast } from "sonner";
import { PageHeader, StatCard } from "@/components/common/ui";
import { Kanban } from "@/components/common/Kanban";
import { useBioStore } from "@/products/link_bio/store";
import { useChatStore } from "@/products/chatbot/store";
import { useMktStore } from "@/products/marketing/store";
import { useQuery } from "@tanstack/react-query";
import { apiGet, apiPost } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "@/shared/SubscriptionContext";
import type { ApiDoc } from "@/products/assinatura_docs/api";

const COLS = [
  { id: "entrada", title: "Entrada", color: "#22D3EE" },
  { id: "andamento", title: "Em andamento", color: "#FBBF24" },
  { id: "concluido", title: "Concluído", color: "#10B981" },
];

interface Card { id: string; product: ProductId; title: string; sub: string; col: string; to: string }

type Col = "entrada" | "andamento" | "concluido";

export default function Dashboard() {
  const { profile } = useWorkspace();
  const { statusOf, planOf } = useSubscriptions();
  const [bio, setBio] = useBioStore();
  const [chat, setChat] = useChatStore();
  const [mkt, setMkt] = useMktStore();
  const docsQ = useQuery({ queryKey: ["docs"], queryFn: () => apiGet<ApiDoc[]>("/docs"), enabled: statusOf("assinatura_docs") === "active" });
  const docs = { docs: docsQ.data ?? [] };
  const qc = useQueryClient();
  const on = (p: ProductId) => statusOf(p) === "active";

  const cards: Card[] = [
    ...bio.pages.map((p) => ({ id: `b-${p.id}`, product: "link_bio" as const, title: p.title, sub: `${p.views} visitas · ${p.blocks.reduce((a, b) => a + b.clicks, 0)} cliques`, col: p.stage === "rascunho" ? "entrada" : p.stage === "pausada" ? "andamento" : "concluido", to: "/app/link_bio/painel" })),
    ...bio.orders.map((o) => ({ id: `o-${o.id}`, product: "link_bio" as const, title: `Pedido: ${o.title}`, sub: o.buyer, col: o.status === "pago" ? "concluido" : "andamento", to: "/app/link_bio/links" })),
    ...(on("chatbot") ? chat.leads.map((l) => ({ id: `c-${l.id}`, product: "chatbot" as const, title: l.name, sub: l.message, col: l.stage === "novo" ? "entrada" : l.stage === "concluido" ? "concluido" : "andamento", to: "/app/chatbot/painel" })) : []),
    ...(on("marketing") ? mkt.posts.map((p) => ({ id: `m-${p.id}`, product: "marketing" as const, title: p.title || "Post", sub: p.scheduledAt ? new Date(p.scheduledAt).toLocaleString([], { dateStyle: "short", timeStyle: "short" }) : "sem data", col: p.stage === "ideias" ? "entrada" : p.stage === "publicado" ? "concluido" : "andamento", to: "/app/marketing/painel" })) : []),
    ...(on("assinatura_docs") ? docs.docs.map((d) => ({ id: `d-${d.id}`, product: "assinatura_docs" as const, title: d.title, sub: `${d.signers.filter((s) => s.signed).length}/${d.signers.length} assinaturas`, col: d.stage === "rascunho" ? "entrada" : d.stage === "assinado" ? "concluido" : "andamento", to: "/app/assinatura_docs/painel" })) : []),
  ];

  // Moving a unified card updates the stage in its source product.
  const move = (cardId: string, to: string) => {
    const col = to as Col;
    const [kind, ...rest] = cardId.split("-");
    const id = rest.join("-");
    if (kind === "b") {
      const stage = ({ entrada: "rascunho", andamento: "pausada", concluido: "publicada" } as const)[col];
      setBio((s) => ({ ...s, pages: s.pages.map((p) => (p.id === id ? { ...p, stage } : p)) }));
    } else if (kind === "o") {
      const status = col === "concluido" ? "pago" : "aguardando";
      setBio((s) => ({ ...s, orders: s.orders.map((o) => (o.id === id ? { ...o, status } : o)) }));
    } else if (kind === "c") {
      const stage = ({ entrada: "novo", andamento: "bot", concluido: "concluido" } as const)[col];
      setChat((s) => ({ ...s, leads: s.leads.map((l) => (l.id === id ? { ...l, stage } : l)) }));
    } else if (kind === "m") {
      const stage = ({ entrada: "ideias", andamento: "criacao", concluido: "publicado" } as const)[col];
      setMkt((s) => ({ ...s, posts: s.posts.map((p) => (p.id === id ? { ...p, stage } : p)) }));
    } else if (kind === "d") {
      if (col !== "andamento") return toast.info("Documentos mudam de etapa ao serem assinados ou expirarem");
      apiPost(`/docs/${id}/send`).then(() => { qc.invalidateQueries({ queryKey: ["docs"] }); toast.success("Enviado para assinatura"); }, (e) => toast.error(errorMessage(e)));
    }
  };

  const live: ProductId[] = ["link_bio", "chatbot", "marketing", "assinatura_docs"];
  const first = profile.full_name.split(" ")[0];

  return (
    <div className="animate-rise">
      <PageHeader title={`Olá, ${first}`} subtitle={`${profile.company_name} · Painel unificado de todos os seus produtos xesma.`} />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Produtos ativos" value={`${live.filter(on).length}/4`} testId="dash-stat-active" />
        <StatCard label="Visitas na bio" value={bio.pages.reduce((a, p) => a + p.views, 0)} color="#818CF8" testId="dash-stat-views" />
        <StatCard label="Leads no chatbot" value={on("chatbot") ? chat.leads.length : "—"} color="#10B981" testId="dash-stat-leads" />
        <StatCard label="Docs pendentes" value={on("assinatura_docs") ? docs.docs.filter((d) => d.stage === "aguardando").length : "—"} color="#2DD4BF" testId="dash-stat-docs" />
      </div>

      <div className="mb-8 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {live.map((id) => {
          const p = PRODUCTS[id];
          const active = on(id);
          return (
            <Link
              key={id}
              to={`/app/${id}/${active ? "painel" : "assinatura"}`}
              className="group relative overflow-hidden rounded-xl border border-line bg-panel p-4 transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-line-2"
              data-testid={`dash-product-${id}`}
            >
              <div className="flex items-center justify-between">
                <span className="grid size-9 place-items-center rounded-lg" style={{ background: `${p.color}1F` }}><p.icon className="size-4" style={{ color: p.color }} /></span>
                {active ? <span className="flex items-center gap-1.5 text-xs text-emerald"><span className="size-2 rounded-full bg-emerald" />{planOf(id) === "free" ? "Grátis" : "Ativo"}</span> : <span className="flex items-center gap-1 text-xs text-amber-300"><Lock className="size-3" />Assinar</span>}
              </div>
              <p className="mt-3 font-medium text-white">{p.name}</p>
              <p className="text-xs text-dim">{p.pitch}</p>
              <ArrowUpRight className="absolute bottom-3 right-3 size-4 text-dim opacity-0 transition-opacity group-hover:opacity-100" />
            </Link>
          );
        })}
      </div>

      <h2 className="mb-3 font-heading text-lg font-semibold text-white">Kanban unificado</h2>
      <Kanban
        testId="dash-kanban"
        columns={COLS}
        items={cards.map((c) => ({ ...c, column: c.col }))}
        onMove={move}
        renderCard={(x) => {
          const p = PRODUCTS[x.product];
          return (
            <Link to={x.to} draggable={false} className="block" data-testid={`dash-card-${x.id}`}>
              <span className="mb-1 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold" style={{ background: `${p.color}1F`, color: p.color }}><p.icon className="size-3" />{p.name}</span>
              <p className="truncate text-sm font-medium text-white">{x.title}</p>
              <p className="truncate text-xs text-dim">{x.sub}</p>
            </Link>
          );
        }}
      />
    </div>
  );
}
