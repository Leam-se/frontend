import { useState } from "react";
import { toast } from "sonner";
import { Check, Copy, ExternalLink, Eye, Image as ImageIcon, MousePointerClick, Plus, Trash2, Upload, Users, Youtube, Link2, FileInput, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kanban } from "@/components/common/Kanban";
import { EmptyState, PageHeader, Panel, ProBadge, ProGate, StatCard, fieldCls } from "@/components/common/ui";
import { useSubscriptions } from "@/shared/SubscriptionContext";
import { formatMoney } from "@/shared/currency";
import { uid } from "@/hooks/useLocalStore";
import { readImage } from "@/lib/media";
import { cn } from "@/lib/utils";
import { BioPreview } from "./BioPreview";
import { publicUrl, useBioSync } from "./sync";
import { apiPatch } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { NETWORKS, PRESETS, newPage, usePageOps, type BioStage, type BlockType, type BioPage } from "./store";

const STAGES = [
  { id: "rascunho", title: "Rascunho", color: "#8B949E" },
  { id: "publicada", title: "Publicada", color: "#10B981" },
  { id: "destaque", title: "Em destaque", color: "#22D3EE" },
  { id: "pausada", title: "Pausada", color: "#FBBF24" },
];

function copyText(text: string) {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  ta.setSelectionRange(0, text.length);
  const ok = document.execCommand("copy");
  ta.remove();
  return ok ? Promise.resolve() : Promise.reject(new Error("copy"));
}

function PublicLinkActions({ slug, stage }: { slug: string; stage: BioStage }) {
  const url = publicUrl(slug);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="outline" onClick={() => copyText(url).then(() => toast.success("Link copiado!"), () => toast.error("Não foi possível copiar"))} data-testid="bio-copy-link">
        <Copy className="size-3.5" /> Copiar link
      </Button>
      <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line-2 px-3 text-sm text-white transition-colors hover:border-cyan" data-testid="bio-open-public">
        <ExternalLink className="size-3.5" /> Ver página pública
      </a>
      {stage === "pausada" && <span className="text-xs text-amber-300">Pausada: visitantes não veem a página</span>}
    </div>
  );
}

export default function LinkBioModule({ tab }: { tab: string }) {
  const { planOf } = useSubscriptions();
  const pro = planOf("link_bio") === "pro";
  const ops = usePageOps();
  const { store, setStore, page } = ops;
  useBioSync();

  const Header = ({ title, subtitle }: { title: string; subtitle: string }) => (
    <PageHeader
      title={title}
      subtitle={subtitle}
      actions={
        <div className="flex items-center gap-2">
          <select className={cn(fieldCls, "w-48")} value={page.id} onChange={(e) => setStore((s) => ({ ...s, activeId: e.target.value }))} data-testid="bio-page-selector">
            {store.pages.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
          {!pro && <span className="text-xs text-dim">Plano Grátis</span>}
        </div>
      }
    />
  );

  if (tab === "painel") {
    const views = store.pages.reduce((a, p) => a + p.views, 0);
    const clicks = store.pages.reduce((a, p) => a + p.blocks.reduce((x, b) => x + b.clicks, 0), 0);
    return (
      <>
        <PageHeader title="Link na Bio" subtitle="Status das suas páginas. Arraste os cards entre as etapas." actions={<AddPageButton ops={ops} pro={pro} />} />
        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Páginas" value={`${store.pages.length}/${pro ? 5 : 1}`} testId="bio-stat-pages" />
          <StatCard label="Visualizações" value={views} color="#22D3EE" testId="bio-stat-views" />
          <StatCard label="Cliques" value={clicks} color="#818CF8" testId="bio-stat-clicks" />
          <StatCard label="Leads + pedidos" value={store.leads.length + store.orders.length} color="#FBBF24" testId="bio-stat-leads" />
        </div>
        <Kanban
          testId="bio-kanban"
          columns={STAGES}
          items={store.pages.map((p) => ({ ...p, column: p.stage }))}
          onMove={(id, to) => ops.updatePage(id, (p) => ({ ...p, stage: to as BioStage }))}
          renderCard={(p) => (
            <button className="w-full text-left" onClick={() => setStore((s) => ({ ...s, activeId: p.id }))}>
              <p className="font-medium text-white">{p.title}</p>
              <p className="text-xs text-dim">xesma.com/{p.slug}</p>
              <p className="mt-2 flex gap-3 text-xs text-dim">
                <span className="flex items-center gap-1"><Eye className="size-3" />{p.views}</span>
                <span className="flex items-center gap-1"><MousePointerClick className="size-3" />{p.blocks.reduce((a, b) => a + b.clicks, 0)}</span>
              </p>
            </button>
          )}
        />
      </>
    );
  }

  if (tab === "metricas") return <Metrics />;

  return (
    <>
      <Header
        title={tab === "minha-pagina" ? "Minha página" : tab === "links" ? "Links & Catálogo" : "Aparência"}
        subtitle={tab === "minha-pagina" ? "Perfil, redes sociais e páginas." : tab === "links" ? "Botões, vídeos, formulários, catálogo e PIX." : "Cores, gradiente e domínio próprio."}
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-5">
          {tab === "minha-pagina" && <ProfileEditor ops={ops} pro={pro} />}
          {tab === "links" && <LinksEditor ops={ops} pro={pro} />}
          {tab === "aparencia" && <AppearanceEditor ops={ops} pro={pro} />}
        </div>
        <div className="xl:sticky xl:top-4 xl:self-start">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-medium text-white">Pré-visualização</p>
            <PublicLinkActions slug={page.slug} stage={page.stage} />
          </div>
          <BioPreview page={page} pro={pro} />
        </div>
      </div>
    </>
  );
}

type Ops = ReturnType<typeof usePageOps>;

function AddPageButton({ ops, pro }: { ops: Ops; pro: boolean }) {
  const max = pro ? 5 : 1;
  return (
    <Button
      onClick={() => {
        if (ops.store.pages.length >= max) return toast.error(pro ? "Limite de 5 páginas atingido" : "O plano Grátis permite 1 página. Faça upgrade para o PRO.");
        const p = newPage(ops.store.pages.length + 1);
        ops.setStore((s) => ({ ...s, pages: [...s.pages, p], activeId: p.id }));
        toast.success("Página criada");
      }}
      data-testid="bio-add-page"
    >
      <Plus className="size-4" /> Nova página {!pro && <ProBadge />}
    </Button>
  );
}

function ProfileEditor({ ops, pro }: { ops: Ops; pro: boolean }) {
  const { page, update, store, setStore } = ops;
  const maxSocial = pro ? NETWORKS.length : 3;
  return (
    <>
      <Panel>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-heading font-semibold text-white">Perfil</h2>
          <div className="flex gap-2">
            <AddPageButton ops={ops} pro={pro} />
            {store.pages.length > 1 && (
              <Button
                variant="outline"
                onClick={() => {
                  if (!confirm(`Excluir a página "${page.title}"?`)) return;
                  setStore((s) => {
                    const pages = s.pages.filter((p) => p.id !== page.id);
                    return { ...s, pages, activeId: pages[0].id };
                  });
                }}
                data-testid="bio-delete-page"
              >
                <Trash2 className="size-4" /> Excluir
              </Button>
            )}
          </div>
        </div>
        <div className="flex flex-col gap-4 sm:flex-row">
          <label className="group relative grid size-24 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-full border border-dashed border-line-2 bg-page transition-colors hover:border-cyan" data-testid="bio-avatar-upload">
            {page.avatar ? <img src={page.avatar} alt="" className="size-full object-cover" /> : <Upload className="size-5 text-dim" />}
            <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) update({ avatar: await readImage(f, 300) }); }} />
          </label>
          <div className="flex-1 space-y-3">
            <input className={fieldCls} value={page.title} onChange={(e) => update({ title: e.target.value })} placeholder="Nome da página" data-testid="bio-title-input" />
            <div className="flex items-center rounded-lg border border-line-2 bg-page pl-3 text-sm text-dim focus-within:border-cyan">
              xesma.com/
              <input className="h-10 flex-1 bg-transparent pr-3 text-white focus:outline-none" value={page.slug} onChange={(e) => update({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })} data-testid="bio-slug-input" />
            </div>
            <textarea rows={2} className={cn(fieldCls, "h-auto py-2")} value={page.bio} onChange={(e) => update({ bio: e.target.value })} placeholder="Bio" data-testid="bio-bio-input" />
          </div>
        </div>
      </Panel>
      <Panel>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-heading font-semibold text-white">Redes sociais <span className="text-sm font-normal text-dim">({page.socials.length}/{maxSocial})</span></h2>
          <Button
            size="sm"
            onClick={() => {
              if (page.socials.length >= maxSocial) return toast.error(pro ? "Todas as redes já adicionadas" : "Grátis: até 3 redes. Faça upgrade para liberar todas.");
              const used = new Set(page.socials.map((s) => s.network));
              const network = NETWORKS.find((n) => !used.has(n)) ?? "site";
              update({ socials: [...page.socials, { id: uid(), network, url: "https://" }] });
            }}
            data-testid="bio-add-social"
          >
            <Plus className="size-4" /> Adicionar
          </Button>
        </div>
        <div className="space-y-2">
          {page.socials.map((s) => (
            <div key={s.id} className="flex gap-2" data-testid={`bio-social-row-${s.id}`}>
              <select className={cn(fieldCls, "w-36")} value={s.network} onChange={(e) => update({ socials: page.socials.map((x) => (x.id === s.id ? { ...x, network: e.target.value } : x)) })}>
                {NETWORKS.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
              <input className={fieldCls} value={s.url} onChange={(e) => update({ socials: page.socials.map((x) => (x.id === s.id ? { ...x, url: e.target.value } : x)) })} />
              <Button variant="outline" size="icon" onClick={() => update({ socials: page.socials.filter((x) => x.id !== s.id) })} aria-label="Remover" data-testid={`bio-remove-social-${s.id}`}><Trash2 className="size-4" /></Button>
            </div>
          ))}
        </div>
      </Panel>
    </>
  );
}

const BLOCKS: { type: BlockType; label: string; icon: typeof Link2; pro: boolean }[] = [
  { type: "link", label: "Botão de link", icon: Link2, pro: false },
  { type: "image_button", label: "Botão com imagem", icon: ImageIcon, pro: true },
  { type: "youtube", label: "Vídeo do YouTube", icon: Youtube, pro: true },
  { type: "form", label: "Formulário de leads", icon: FileInput, pro: true },
];

function LinksEditor({ ops, pro }: { ops: Ops; pro: boolean }) {
  const { page, update, store, setStore } = ops;
  const qc = useQueryClient();
  const setBlock = (id: string, patch: Partial<BioPage["blocks"][number]>) => update({ blocks: page.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)) });
  const [item, setItem] = useState({ title: "", description: "", price: "", image: "" });
  const orders = store.orders.filter((o) => o.pageId === page.id);
  return (
    <>
      <Panel>
        <h2 className="mb-3 font-heading font-semibold text-white">Adicionar bloco</h2>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {BLOCKS.map((b) => (
            <button
              key={b.type}
              onClick={() => {
                if (b.pro && !pro) return toast.error(`${b.label} é um recurso PRO`);
                update({ blocks: [...page.blocks, { id: uid(), type: b.type, title: b.type === "form" ? "Receba novidades" : b.label, url: b.type === "youtube" ? "https://youtu.be/dQw4w9WgXcQ" : "https://", image: "", clicks: 0 }] });
              }}
              className={cn("flex flex-col items-start gap-2 rounded-lg border border-line bg-page p-3 text-left text-sm transition-[border-color,transform] hover:-translate-y-0.5 hover:border-cyan", b.pro && !pro && "opacity-70")}
              data-testid={`bio-add-block-${b.type}`}
            >
              <b.icon className="size-4 text-cyan" />
              <span className="text-white">{b.label}</span>
              {b.pro && !pro && <ProBadge />}
            </button>
          ))}
        </div>
        <div className="mt-4 space-y-2">
          {page.blocks.map((b) => (
            <div key={b.id} className="flex flex-col gap-2 rounded-lg border border-line p-3 sm:flex-row sm:items-center" data-testid={`bio-block-row-${b.id}`}>
              <span className="w-28 shrink-0 text-xs uppercase tracking-wider text-dim">{BLOCKS.find((x) => x.type === b.type)?.label}</span>
              <input className={fieldCls} value={b.title} onChange={(e) => setBlock(b.id, { title: e.target.value })} placeholder="Título" />
              {b.type !== "form" && <input className={fieldCls} value={b.url} onChange={(e) => setBlock(b.id, { url: e.target.value })} placeholder="URL" />}
              {b.type === "image_button" && (
                <label className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-line-2 px-3 text-xs text-dim hover:text-white">
                  <Upload className="size-3.5" /> Imagem
                  <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setBlock(b.id, { image: await readImage(f) }); }} />
                </label>
              )}
              <span className="shrink-0 text-xs text-dim">{b.clicks} cliques</span>
              <Button variant="outline" size="icon" onClick={() => update({ blocks: page.blocks.filter((x) => x.id !== b.id) })} aria-label="Remover bloco" data-testid={`bio-remove-block-${b.id}`}><Trash2 className="size-4" /></Button>
            </div>
          ))}
          {page.blocks.length === 0 && <EmptyState title="Nenhum bloco" text="Adicione um botão para começar." />}
        </div>
      </Panel>

      <ProGate unlocked={pro} product="link_bio" label="Catálogo com checkout PIX">
        <Panel>
          <h2 className="mb-3 flex items-center gap-2 font-heading font-semibold text-white"><ShoppingBag className="size-4 text-cyan" /> Catálogo de produtos</h2>
          <div className="mb-4 grid gap-2 sm:grid-cols-3">
            <input className={fieldCls} placeholder="Chave PIX (CPF, e-mail, telefone…)" value={page.pixKey} onChange={(e) => update({ pixKey: e.target.value })} data-testid="bio-pix-key" />
            <input className={fieldCls} placeholder="Nome do recebedor" value={page.pixName} onChange={(e) => update({ pixName: e.target.value })} data-testid="bio-pix-name" />
            <input className={fieldCls} placeholder="Cidade" value={page.pixCity} onChange={(e) => update({ pixCity: e.target.value })} data-testid="bio-pix-city" />
          </div>
          <form
            className="grid gap-2 rounded-lg border border-dashed border-line-2 p-3 sm:grid-cols-[1fr_1fr_120px_auto_auto]"
            onSubmit={(e) => {
              e.preventDefault();
              const cents = Math.round(parseFloat(item.price.replace(",", ".")) * 100);
              if (!item.title || !cents) return toast.error("Informe nome e preço");
              update({ catalog: [...page.catalog, { id: uid(), title: item.title, description: item.description, price_cents: cents, image: item.image }] });
              setItem({ title: "", description: "", price: "", image: "" });
              toast.success("Produto adicionado ao catálogo");
            }}
          >
            <input className={fieldCls} placeholder="Produto" value={item.title} onChange={(e) => setItem({ ...item, title: e.target.value })} data-testid="bio-catalog-title" />
            <input className={fieldCls} placeholder="Descrição" value={item.description} onChange={(e) => setItem({ ...item, description: e.target.value })} />
            <input className={fieldCls} placeholder="R$ 0,00" inputMode="decimal" value={item.price} onChange={(e) => setItem({ ...item, price: e.target.value })} data-testid="bio-catalog-price" />
            <label className="inline-flex h-10 cursor-pointer items-center gap-1 rounded-lg border border-line-2 px-3 text-xs text-dim hover:text-white">
              {item.image ? <Check className="size-3.5 text-emerald" /> : <Upload className="size-3.5" />} Foto
              <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setItem({ ...item, image: await readImage(f, 400) }); }} />
            </label>
            <Button type="submit" data-testid="bio-catalog-add"><Plus className="size-4" /> Adicionar</Button>
          </form>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {page.catalog.map((c) => (
              <div key={c.id} className="flex items-center gap-3 rounded-lg border border-line p-2" data-testid={`bio-catalog-item-${c.id}`}>
                {c.image ? <img src={c.image} alt="" className="size-12 rounded-md object-cover" /> : <div className="size-12 rounded-md bg-line" />}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-white">{c.title}</p>
                  <p className="text-xs text-dim">{formatMoney(c.price_cents, "BRL")}</p>
                </div>
                <Button variant="outline" size="icon" onClick={() => update({ catalog: page.catalog.filter((x) => x.id !== c.id) })} aria-label="Remover produto"><Trash2 className="size-4" /></Button>
              </div>
            ))}
          </div>
          <h3 className="mb-2 mt-5 text-sm font-semibold text-white">Pedidos ({orders.length})</h3>
          <ul className="divide-y divide-line rounded-lg border border-line" data-testid="bio-orders">
            {orders.length === 0 && <li className="p-3 text-sm text-dim">Nenhum pedido ainda. Teste comprando pela pré-visualização.</li>}
            {orders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                <span className="text-white">{o.title} · {o.buyer} <span className="font-mono text-xs text-dim">{o.txid}</span></span>
                <span className="flex items-center gap-2">
                  <span className="text-dim">{formatMoney(o.price_cents, "BRL")}</span>
                  {o.status === "pago" ? (
                    <span className="rounded-md bg-emerald/15 px-2 py-0.5 text-xs text-emerald">Pago</span>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => apiPatch(`/bio/orders/${o.id}`).then(() => { setStore((s) => ({ ...s, orders: s.orders.map((x) => (x.id === o.id ? { ...x, status: "pago" } : x)) })); qc.invalidateQueries({ queryKey: ["bio-state"] }); toast.success("Pagamento confirmado"); })} data-testid={`bio-order-confirm-${o.id}`}>
                      Confirmar PIX
                    </Button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      </ProGate>
    </>
  );
}

function AppearanceEditor({ ops, pro }: { ops: Ops; pro: boolean }) {
  const { page, update } = ops;
  const t = page.theme;
  const setT = (patch: Partial<typeof t>) => update({ theme: { ...t, ...patch, preset: "custom" } });
  return (
    <>
      <Panel>
        <h2 className="mb-3 font-heading font-semibold text-white">Temas prontos</h2>
        <div className="grid grid-cols-3 gap-3">
          {Object.entries(PRESETS).map(([name, th]) => (
            <button
              key={name}
              onClick={() => update({ theme: { ...th, preset: name } })}
              className={cn("rounded-xl border p-3 text-left transition-[border-color,transform] hover:-translate-y-0.5", t.preset === name ? "border-emerald" : "border-line")}
              data-testid={`bio-preset-${name}`}
            >
              <div className="h-14 rounded-lg" style={{ background: th.gradient ? `linear-gradient(160deg, ${th.bg1}, ${th.bg2})` : th.bg1 }}>
                <div className="mx-auto translate-y-5 h-3 w-2/3 rounded" style={{ background: th.button }} />
              </div>
              <p className="mt-2 text-sm text-white">{name}</p>
            </button>
          ))}
        </div>
      </Panel>
      <ProGate unlocked={pro} product="link_bio" label="Personalização total de cores">
        <Panel>
          <h2 className="mb-3 font-heading font-semibold text-white">Cores personalizadas</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {([["bg1", "Fundo"], ["bg2", "Fundo 2 (gradiente)"], ["button", "Botões"], ["buttonText", "Texto dos botões"], ["text", "Texto"]] as const).map(([k, label]) => (
              <label key={k} className="flex items-center gap-3 rounded-lg border border-line p-2 text-sm text-dim">
                <input type="color" value={t[k]} onChange={(e) => setT({ [k]: e.target.value })} className="size-9 cursor-pointer rounded border-0 bg-transparent" data-testid={`bio-color-${k}`} />
                {label}
              </label>
            ))}
            <label className="flex items-center gap-3 rounded-lg border border-line p-2 text-sm text-dim">
              <input type="checkbox" checked={t.gradient} onChange={(e) => setT({ gradient: e.target.checked })} className="size-4 accent-emerald-500" data-testid="bio-gradient-toggle" />
              Usar gradiente
            </label>
          </div>
        </Panel>
      </ProGate>
      <ProGate unlocked={pro} product="link_bio" label="Domínio personalizado">
        <Panel>
          <h2 className="mb-1 font-heading font-semibold text-white">Domínio personalizado</h2>
          <p className="mb-3 text-sm text-dim">Use um subdomínio, por exemplo <span className="font-mono text-cyan">links.suamarca.com</span>. No painel DNS do seu domínio, crie um registro CNAME apontando esse subdomínio para <span className="font-mono text-cyan">bio.xesma.com</span>.</p>
          <input className={fieldCls} placeholder="links.suamarca.com" value={page.domain} onChange={(e) => update({ domain: e.target.value.toLowerCase().trim() })} data-testid="bio-domain-input" />
          <p className="mt-3 rounded-lg border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-200">
            O domínio ainda não é verificado nem conectado automaticamente: a hospedagem da Xesma precisa habilitar o roteamento e o certificado HTTPS. Salvar aqui, sozinho, não publica a página nesse domínio.
          </p>
        </Panel>
      </ProGate>
    </>
  );
}

function Metrics() {
  const { store } = usePageOps();
  const rows = store.pages.flatMap((p) => p.blocks.map((b) => ({ page: p.title, ...b })));
  const max = Math.max(1, ...rows.map((r) => r.clicks));
  const views = store.pages.reduce((a, p) => a + p.views, 0);
  const clicks = rows.reduce((a, r) => a + r.clicks, 0);
  const paid = store.orders.filter((o) => o.status === "pago").reduce((a, o) => a + o.price_cents, 0);
  return (
    <>
      <PageHeader title="Métricas · Link na Bio" subtitle="Visitas, cliques por botão, leads e vendas via PIX." />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Visualizações" value={views} testId="bio-metric-views" />
        <StatCard label="Cliques" value={clicks} color="#22D3EE" testId="bio-metric-clicks" />
        <StatCard label="CTR" value={views ? `${Math.round((clicks / views) * 100)}%` : "—"} color="#818CF8" />
        <StatCard label="Vendas confirmadas" value={formatMoney(paid, "BRL")} color="#FBBF24" testId="bio-metric-sales" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel>
          <h2 className="mb-4 font-heading font-semibold text-white">Cliques por botão</h2>
          <div className="space-y-3">
            {rows.map((r) => (
              <div key={r.id}>
                <div className="mb-1 flex justify-between text-sm"><span className="truncate text-white">{r.title} <span className="text-dim">· {r.page}</span></span><span className="text-dim">{r.clicks}</span></div>
                <div className="h-2 rounded-full bg-line"><div className="h-2 rounded-full bg-gradient-to-r from-emerald to-cyan transition-[width] duration-500" style={{ width: `${(r.clicks / max) * 100}%` }} /></div>
              </div>
            ))}
          </div>
        </Panel>
        <Panel>
          <h2 className="mb-4 flex items-center gap-2 font-heading font-semibold text-white"><Users className="size-4 text-cyan" /> Leads capturados</h2>
          <ul className="divide-y divide-line" data-testid="bio-leads-list">
            {store.leads.length === 0 && <li className="py-3 text-sm text-dim">Adicione um formulário de leads (PRO) e teste pela pré-visualização.</li>}
            {store.leads.map((l) => (
              <li key={l.id} className="py-2.5 text-sm"><span className="text-white">{l.name}</span> <span className="text-dim">· {l.email} {l.phone && `· ${l.phone}`}</span></li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
