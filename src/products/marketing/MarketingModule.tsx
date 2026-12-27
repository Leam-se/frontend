import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { CalendarClock, ChevronLeft, ChevronRight, Heart, Plus, Trash2, Upload, Eye, Link2, Images } from "lucide-react";
import { Instagram, Facebook, Linkedin, Youtube, Music2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Kanban } from "@/components/common/Kanban";
import { PageHeader, Panel, StatCard, fieldCls } from "@/components/common/ui";
import { apiDelete, apiGet, apiUrl, saveBlob } from "@/lib/api";
import { readImage } from "@/lib/media";
import { cn } from "@/lib/utils";
import { NETWORK_META, emptyPost, useMktStore, type MktStore, type Network, type Post, type PostStage } from "./store";

const STAGES = [
  { id: "ideias", title: "Ideias", color: "#818CF8" },
  { id: "criacao", title: "Em Criação", color: "#FBBF24" },
  { id: "agendado", title: "Agendado", color: "#22D3EE" },
  { id: "publicado", title: "Publicado", color: "#10B981" },
];
const ICON: Record<Network, typeof Instagram> = { instagram: Instagram, facebook: Facebook, tiktok: Music2, linkedin: Linkedin, youtube: Youtube, whatsapp: Images };
const toLocal = (iso: string) => (iso ? new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");

interface InstagramAccountStatus { connected: boolean; handle: string; expires_at: string | null }

async function prepareWhatsAppStatus(post: Post) {
  if (!post.image && !post.caption.trim()) return toast.error("Adicione uma imagem ou uma legenda antes de preparar o Status");
  try {
    if (post.image) {
      const response = await fetch(post.image);
      if (!response.ok) throw new Error("Não foi possível carregar a imagem do post");
      const image = await response.blob();
      const extension = image.type === "image/jpeg" ? "jpg" : image.type.split("/")[1] || "png";
      saveBlob(image, `whatsapp-status.${extension}`);
    }
    if (post.caption.trim()) {
      try {
        await navigator.clipboard.writeText(post.caption);
      } catch {
        toast.error("Mídia preparada, mas a legenda não foi copiada. Copie-a manualmente do post.");
        return;
      }
    }
    toast.success("Conteúdo preparado. No WhatsApp, abra Atualizações → Meu status e publique manualmente.");
  } catch (error) {
    toast.error(error instanceof Error ? error.message : "Não foi possível preparar o conteúdo para o Status");
  }
}

export default function MarketingModule({ tab }: { tab: string }) {
  const [store, setStore] = useMktStore();
  const [editing, setEditing] = useState<Post | null>(null);
  const queryClient = useQueryClient();
  const instagram = useQuery({
    queryKey: ["marketing-instagram-account"],
    queryFn: () => apiGet<InstagramAccountStatus>("/marketing/accounts/instagram"),
  });
  const disconnectInstagram = useMutation({
    mutationFn: () => apiDelete("/marketing/accounts/instagram"),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["marketing-instagram-account"] });
      toast.success("Instagram desconectado do Xesma");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Não foi possível desconectar o Instagram"),
  });

  useEffect(() => {
    const existing = new Set(store.accounts.map((account) => account.network));
    const missing = (Object.keys(NETWORK_META) as Network[]).filter((network) => !existing.has(network));
    const accounts = store.accounts.map((account) =>
      account.network === "whatsapp" && (account.connected || account.handle)
        ? { ...account, connected: false, handle: "", followers: 0 }
        : account,
    );
    if (missing.length || accounts.some((account, index) => account !== store.accounts[index])) {
      setStore((current) => ({
        ...current,
        accounts: [...accounts, ...missing.map((network) => ({ network, connected: false, handle: "", followers: 0 }))],
      }));
    }
  }, [store.accounts, setStore]);

  useEffect(() => {
    if (!instagram.data) return;
    setStore((current) => {
      const account = current.accounts.find((item) => item.network === "instagram");
      if (account?.connected === instagram.data.connected && account.handle === instagram.data.handle) return current;
      return {
        ...current,
        accounts: current.accounts.map((item) =>
          item.network === "instagram"
            ? { ...item, connected: instagram.data.connected, handle: instagram.data.handle, followers: 0 }
            : item,
        ),
      };
    });
  }, [instagram.data, setStore]);

  // Auto-publish scheduled posts whose time has passed (simulated publishing).
  useEffect(() => {
    const now = Date.now();
    const due = store.posts.filter((p) => p.stage === "agendado" && p.scheduledAt && new Date(p.scheduledAt).getTime() <= now);
    if (due.length) {
      setStore((s) => ({ ...s, posts: s.posts.map((p) => (due.some((d) => d.id === p.id) ? { ...p, stage: "publicado", likes: 20 + Math.floor(Math.random() * 180), reach: 300 + Math.floor(Math.random() * 2500) } : p)) }));
      toast.success(`${due.length} post(s) agendado(s) foram publicados`);
    }
  }, [store.posts, setStore]);

  const newPost = (date?: Date) => {
    const p = emptyPost();
    if (date) {
      date.setHours(10, 0, 0, 0);
      p.scheduledAt = date.toISOString();
      p.stage = "agendado";
    }
    p.networks = store.accounts.filter((a) => a.connected && a.network !== "whatsapp" && a.network !== "instagram").map((a) => a.network);
    setEditing(p);
  };
  const dialog = <PostDialog post={editing} store={store} onClose={() => setEditing(null)} setStore={setStore} />;

  if (tab === "redes") return (
    <Networks
      store={store}
      setStore={setStore}
      instagramLoading={instagram.isLoading}
      instagramError={instagram.isError}
      onInstagramDisconnect={() => disconnectInstagram.mutate()}
      disconnectingInstagram={disconnectInstagram.isPending}
    />
  );
  if (tab === "calendario") return <><Calendar store={store} onNew={newPost} onEdit={setEditing} />{dialog}</>;
  if (tab === "metricas") return <MktMetrics store={store} />;

  const publishableAccounts = store.accounts.filter((a) => a.network !== "whatsapp");
  const connected = publishableAccounts.filter((a) => a.connected).length;
  return (
    <>
      <PageHeader title="Marketing Digital" subtitle="Planeje suas postagens: da ideia à publicação." actions={<Button onClick={() => newPost()} data-testid="mkt-new-post"><Plus className="size-4" /> Novo post</Button>} />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Redes conectadas" value={`${connected}/${publishableAccounts.length}`} testId="mkt-stat-connected" />
        {STAGES.slice(1).map((s) => <StatCard key={s.id} label={s.title} value={store.posts.filter((p) => p.stage === s.id).length} color={s.color} />)}
      </div>
      <Kanban
        testId="mkt-kanban"
        columns={STAGES}
        items={store.posts.map((p) => ({ ...p, column: p.stage }))}
        onMove={(id, to) => {
          const p = store.posts.find((x) => x.id === id);
          if (to === "agendado" && p && !p.scheduledAt) {
            toast.message("Defina data e hora para agendar");
            return setEditing({ ...p, stage: "agendado" });
          }
          setStore((s) => ({ ...s, posts: s.posts.map((x) => (x.id === id ? { ...x, stage: to as PostStage } : x)) }));
        }}
        renderCard={(p) => <PostCard post={p} onClick={() => setEditing(p)} />}
      />
      {dialog}
    </>
  );
}

function PostCard({ post, onClick }: { post: Post; onClick: () => void }) {
  return (
    <button onClick={onClick} className="w-full text-left" data-testid={`mkt-post-open-${post.id}`}>
      {post.image && <img src={post.image} alt="" className="mb-2 h-24 w-full rounded-md object-cover" />}
      <p className="font-medium text-white">{post.title || "Sem título"}</p>
      <p className="line-clamp-2 text-xs text-dim">{post.caption}</p>
      <div className="mt-2 flex items-center gap-1.5">
        {post.networks.map((n) => { const I = ICON[n]; return <I key={n} className="size-3.5" style={{ color: NETWORK_META[n].color }} />; })}
        {post.scheduledAt && <span className="ml-auto flex items-center gap-1 text-[11px] text-cyan"><CalendarClock className="size-3" />{new Date(post.scheduledAt).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}</span>}
      </div>
    </button>
  );
}

function PostDialog({ post, store, onClose, setStore }: { post: Post | null; store: MktStore; onClose: () => void; setStore: (fn: (s: MktStore) => MktStore) => void }) {
  const [p, setP] = useState<Post | null>(post);
  useEffect(() => {
    setP(post);
  }, [post]);
  if (!p) return null;
  const exists = store.posts.some((x) => x.id === p.id);
  const save = () => {
    if (!p.title.trim()) return toast.error("Dê um título ao post");
    if (p.stage === "agendado") {
      if (!p.scheduledAt) return toast.error("Escolha data e hora para agendar");
      if (p.networks.length === 0) return toast.error("Selecione ao menos uma rede conectada");
    }
    setStore((s) => ({ ...s, posts: exists ? s.posts.map((x) => (x.id === p.id ? p : x)) : [p, ...s.posts] }));
    toast.success(exists ? "Post atualizado" : "Post criado");
    onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg" data-testid="mkt-post-dialog">
        <DialogHeader><DialogTitle>{exists ? "Editar post" : "Novo post"}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <label className="relative grid h-40 cursor-pointer place-items-center overflow-hidden rounded-lg border border-dashed border-line-2 bg-page text-sm text-dim transition-colors hover:border-cyan" data-testid="mkt-post-image-upload">
            {p.image ? <img src={p.image} alt="" className="size-full object-cover" /> : <span className="flex items-center gap-2"><Upload className="size-4" /> Enviar imagem</span>}
            <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setP({ ...p, image: await readImage(f, 800) }); }} />
          </label>
          <input className={fieldCls} placeholder="Título interno" value={p.title} onChange={(e) => setP({ ...p, title: e.target.value })} data-testid="mkt-post-title" />
          <textarea rows={4} className={cn(fieldCls, "h-auto py-2")} placeholder="Legenda" value={p.caption} onChange={(e) => setP({ ...p, caption: e.target.value })} data-testid="mkt-post-caption" />
          <p className="text-right text-[11px] text-dim">{p.caption.length}/2200</p>
          <div>
            <p className="mb-2 text-xs uppercase tracking-wider text-dim">Publicar em</p>
            <div className="flex flex-wrap gap-2">
              {store.accounts.map((a) => {
                const I = ICON[a.network];
                const on = p.networks.includes(a.network);
                const canPublish = a.network !== "whatsapp" && a.network !== "instagram";
                return (
                  <button
                    key={a.network}
                    type="button"
                    disabled={!a.connected || !canPublish}
                    onClick={() => setP({ ...p, networks: on ? p.networks.filter((n) => n !== a.network) : [...p.networks, a.network] })}
                    className={cn("flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-40", on ? "border-emerald bg-emerald/10 text-white" : "border-line text-dim hover:text-white")}
                    title={a.network === "whatsapp" ? "A API oficial do WhatsApp não permite publicar no Status" : a.network === "instagram" ? "A conexão da conta está disponível; a publicação pelo Xesma ainda não foi implementada" : a.connected ? "" : "Conecte esta rede em 'Redes sociais'"}
                    data-testid={`mkt-post-network-${a.network}`}
                  >
                    <I className="size-3.5" style={{ color: NETWORK_META[a.network].color }} /> {NETWORK_META[a.network].label}
                  </button>
                );
              })}
            </div>
            {!store.accounts.some((a) => a.connected) && <p className="mt-2 text-xs text-amber-300">Nenhuma rede conectada ainda.</p>}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <input type="datetime-local" className={fieldCls} value={toLocal(p.scheduledAt)} onChange={(e) => setP({ ...p, scheduledAt: e.target.value ? new Date(e.target.value).toISOString() : "" })} data-testid="mkt-post-datetime" />
            <select className={fieldCls} value={p.stage} onChange={(e) => setP({ ...p, stage: e.target.value as PostStage })} data-testid="mkt-post-stage">
              {STAGES.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
            </select>
          </div>
          <div className="flex gap-2 pt-2">
            <Button className="flex-1" onClick={save} data-testid="mkt-post-save">Salvar</Button>
            <Button type="button" variant="outline" onClick={() => void prepareWhatsAppStatus(p)} data-testid="mkt-prepare-whatsapp-status">
              <Images className="size-4" /> Preparar Status
            </Button>
            {exists && <Button variant="outline" onClick={() => { setStore((s) => ({ ...s, posts: s.posts.filter((x) => x.id !== p.id) })); onClose(); }} data-testid="mkt-post-delete"><Trash2 className="size-4" /></Button>}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Networks({
  store,
  setStore,
  instagramLoading,
  instagramError,
  onInstagramDisconnect,
  disconnectingInstagram,
}: {
  store: MktStore;
  setStore: (fn: (s: MktStore) => MktStore) => void;
  instagramLoading: boolean;
  instagramError: boolean;
  onInstagramDisconnect: () => void;
  disconnectingInstagram: boolean;
}) {
  const [handles, setHandles] = useState<Record<string, string>>({});
  const [searchParams, setSearchParams] = useSearchParams();
  const instagramResult = searchParams.get("instagram");
  useEffect(() => {
    if (!instagramResult) return;
    if (instagramResult === "connected") toast.success("Instagram conectado com sucesso");
    else if (instagramResult === "not-configured") toast.error("O login do Instagram ainda não foi configurado pelo administrador");
    else toast.error("Não foi possível conectar o Instagram. Confira as permissões e tente novamente.");
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.delete("instagram");
      return next;
    }, { replace: true });
  }, [instagramResult, setSearchParams]);
  return (
    <>
      <PageHeader title="Redes sociais" subtitle="Conecte as contas onde você vai publicar." />
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {store.accounts.map((a) => {
          const I = ICON[a.network];
          const m = NETWORK_META[a.network];
          return (
            <Panel key={a.network} className="relative overflow-hidden" data-testid={`mkt-network-${a.network}`}>
              <span className="absolute inset-x-0 top-0 h-0.5" style={{ background: m.color }} />
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl" style={{ background: `${m.color}1F` }}><I className="size-5" style={{ color: m.color }} /></span>
                <div className="flex-1">
                  <p className="font-medium text-white">{m.label}</p>
                  <p className={cn("text-xs", a.connected && a.network !== "whatsapp" ? "text-emerald" : "text-dim")} data-testid={`mkt-network-status-${a.network}`}>
                    {a.network === "whatsapp"
                      ? "Status/Story não disponível para publicação automática"
                      : a.network === "instagram" && instagramLoading
                        ? "Verificando conexão..."
                        : a.network === "instagram" && instagramError
                          ? "Não foi possível verificar a conexão"
                          : a.connected ? `Conectado · @${a.handle}` : "Desconectado"}
                  </p>
                </div>
              </div>
              {a.network === "whatsapp" ? (
                <p className="mt-4 rounded-lg border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-200">
                  A API oficial não publica no Status. Prepare o conteúdo pelo editor de posts, baixe a imagem e publique manualmente em Atualizações → Meu status no WhatsApp.
                </p>
              ) : a.network === "instagram" ? (
                <Button
                  variant={a.connected ? "outline" : "default"}
                  className="mt-4 w-full"
                  onClick={() => a.connected ? onInstagramDisconnect() : window.location.assign(apiUrl("/marketing/instagram/start"))}
                  disabled={instagramLoading || instagramError || disconnectingInstagram}
                  data-testid={a.connected ? "mkt-network-disconnect-instagram" : "mkt-network-connect-instagram"}
                >
                  {disconnectingInstagram ? "Desconectando..." : a.connected ? "Desconectar do Xesma" : "Conectar com Instagram"}
                </Button>
              ) : a.connected ? (
                <Button variant="outline" className="mt-4 w-full" onClick={() => setStore((s) => ({ ...s, accounts: s.accounts.map((x) => (x.network === a.network ? { ...x, connected: false } : x)) }))} data-testid={`mkt-network-disconnect-${a.network}`}>Desconectar</Button>
              ) : (
                <form
                  className="mt-4 flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const h = (handles[a.network] ?? "").replace(/^@/, "").trim();
                    if (!h) return toast.error("Informe o @ da conta");
                    setStore((s) => ({ ...s, accounts: s.accounts.map((x) => (x.network === a.network ? { ...x, connected: true, handle: h, followers: 500 + Math.floor(Math.random() * 5000) } : x)) }));
                    toast.success(`${m.label} conectado`);
                  }}
                >
                  <input className={fieldCls} placeholder="@suaconta" value={handles[a.network] ?? ""} onChange={(e) => setHandles({ ...handles, [a.network]: e.target.value })} data-testid={`mkt-network-handle-${a.network}`} />
                  <Button type="submit" data-testid={`mkt-network-connect-${a.network}`}><Link2 className="size-4" /> Conectar</Button>
                </form>
              )}
            </Panel>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-dim">A conexão do Instagram usa o Login para Empresas da Meta, mas a publicação pelo Xesma ainda não está implementada. Facebook, TikTok, LinkedIn e YouTube continuam em demonstração. O WhatsApp Status não possui publicação automática pela API oficial.</p>
    </>
  );
}

function Calendar({ store, onNew, onEdit }: { store: MktStore; onNew: (d: Date) => void; onEdit: (p: Post) => void }) {
  const [cursor, setCursor] = useState(() => { const d = new Date(); d.setDate(1); return d; });
  const days = useMemo(() => {
    const first = new Date(cursor);
    const start = new Date(first);
    start.setDate(1 - first.getDay());
    return Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  }, [cursor]);
  const today = new Date().toDateString();
  const move = (n: number) => setCursor((c) => { const d = new Date(c); d.setMonth(d.getMonth() + n); return d; });
  return (
    <>
      <PageHeader
        title="Calendário de postagens"
        subtitle="Clique em um dia para agendar um post."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => move(-1)} aria-label="Mês anterior" data-testid="mkt-cal-prev"><ChevronLeft className="size-4" /></Button>
            <span className="w-40 text-center font-heading capitalize text-white" data-testid="mkt-cal-month">{cursor.toLocaleDateString([], { month: "long", year: "numeric" })}</span>
            <Button variant="outline" size="icon" onClick={() => move(1)} aria-label="Próximo mês" data-testid="mkt-cal-next"><ChevronRight className="size-4" /></Button>
          </div>
        }
      />
      <div className="scroll-thin overflow-x-auto">
        <div className="grid min-w-[700px] grid-cols-7 gap-px overflow-hidden rounded-xl border border-line bg-line" data-testid="mkt-calendar">
          {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((d) => <div key={d} className="bg-alt px-2 py-2 text-xs font-semibold text-dim">{d}</div>)}
          {days.map((d) => {
            const posts = store.posts.filter((p) => p.scheduledAt && new Date(p.scheduledAt).toDateString() === d.toDateString());
            const inMonth = d.getMonth() === cursor.getMonth();
            return (
              <div key={d.toISOString()} onClick={() => onNew(new Date(d))} className={cn("group min-h-24 cursor-pointer bg-panel p-1.5 transition-colors hover:bg-[#1C222B]", !inMonth && "opacity-40")} data-testid={`mkt-cal-day-${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`}>
                <div className="flex items-center justify-between">
                  <span className={cn("grid size-6 place-items-center rounded-full text-xs", d.toDateString() === today ? "bg-emerald font-bold text-[#04130D]" : "text-dim")}>{d.getDate()}</span>
                  <Plus className="size-3 text-dim opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
                <div className="mt-1 space-y-1">
                  {posts.map((p) => (
                    <button key={p.id} onClick={(e) => { e.stopPropagation(); onEdit(p); }} className="block w-full truncate rounded px-1.5 py-0.5 text-left text-[11px] text-white" style={{ background: `${STAGES.find((s) => s.id === p.stage)?.color}33` }} data-testid={`mkt-cal-post-${p.id}`}>
                      {new Date(p.scheduledAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} {p.title}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}

function MktMetrics({ store }: { store: MktStore }) {
  const pub = store.posts.filter((p) => p.stage === "publicado");
  const reach = pub.reduce((a, p) => a + p.reach, 0);
  const likes = pub.reduce((a, p) => a + p.likes, 0);
  const followers = store.accounts.reduce((a, x) => a + (x.connected ? x.followers : 0), 0);
  return (
    <>
      <PageHeader title="Métricas · Marketing" subtitle="Desempenho estimado dos posts publicados (dados de demonstração)." />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Publicados" value={pub.length} testId="mkt-metric-published" />
        <StatCard label="Alcance" value={reach.toLocaleString()} color="#22D3EE" />
        <StatCard label="Curtidas" value={likes.toLocaleString()} color="#F472B6" />
        <StatCard label="Seguidores" value={followers.toLocaleString()} color="#FBBF24" />
      </div>
      <Panel>
        <h2 className="mb-3 font-heading font-semibold text-white">Posts publicados</h2>
        <ul className="divide-y divide-line">
          {pub.length === 0 && <li className="py-3 text-sm text-dim">Nenhum post publicado ainda.</li>}
          {pub.map((p) => (
            <li key={p.id} className="flex items-center justify-between py-2.5 text-sm">
              <span className="text-white">{p.title}</span>
              <span className="flex gap-4 text-dim"><span className="flex items-center gap-1"><Eye className="size-3.5" />{p.reach}</span><span className="flex items-center gap-1"><Heart className="size-3.5" />{p.likes}</span></span>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
