import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel, StatCard, fieldCls } from "@/components/common/ui";
import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api";
import { errorMessage } from "@/shared/SubscriptionContext";

interface Seller { id: string; name: string; email: string; commission_percent: number; status: string }
interface Product { id: string; name: string; price: number; stock: number; seller_id: string }
interface Order { id: string; product_name: string; buyer_name: string; total: number; commission: number; payout: number; status: string }

export default function MarketplaceModule({ tab }: { tab: string }) {
  const qc = useQueryClient();
  const sellers = useQuery({ queryKey: ["mkt-sellers"], queryFn: () => apiGet<Seller[]>("/mkt/sellers") });
  const products = useQuery({ queryKey: ["mkt-products"], queryFn: () => apiGet<Product[]>("/mkt/products") });
  const orders = useQuery({ queryKey: ["mkt-orders"], queryFn: () => apiGet<{ total: number; items: Order[] }>("/mkt/orders?page_size=100") });
  const usage = useQuery({ queryKey: ["mkt-usage"], queryFn: () => apiGet<{ requests: number; order_volume: number; amount_due: number }>("/mkt/usage") });
  if (tab === "painel") return <><PageHeader title="Marketplace" subtitle="Operações multi-seller cobradas por requisição e volume." /><div className="grid gap-3 sm:grid-cols-3"><StatCard label="Lojistas" value={sellers.data?.length ?? 0} /><StatCard label="Pedidos" value={orders.data?.total ?? 0} /><StatCard label="Consumo" value={`R$ ${(usage.data?.amount_due ?? 0).toFixed(3)}`} hint="Sem mensalidade fixa" /></div></>;
  if (tab === "lojistas") return <Sellers sellers={sellers.data ?? []} refresh={() => qc.invalidateQueries()} />;
  if (tab === "produtos") return <Products sellers={sellers.data ?? []} products={products.data ?? []} refresh={() => qc.invalidateQueries()} />;
  if (tab === "pedidos") return <Orders products={products.data ?? []} orders={orders.data?.items ?? []} refresh={() => qc.invalidateQueries()} />;
  if (tab === "chaves") return <Keys />;
  return <><PageHeader title="Consumo sob demanda" subtitle="R$ 0,005 por requisição autenticada + 0,5% sobre pedidos pagos." /><Panel><p className="font-heading text-3xl text-white">R$ {(usage.data?.amount_due ?? 0).toFixed(3)}</p><p className="mt-2 text-sm text-dim">{usage.data?.requests ?? 0} requisições · R$ {(usage.data?.order_volume ?? 0).toFixed(2)} em volume de pedidos</p></Panel></>;
}

function Sellers({ sellers, refresh }: { sellers: Seller[]; refresh: () => void }) {
  const [name, setName] = useState(""); const [email, setEmail] = useState("");
  const save = useMutation({ mutationFn: () => apiPost("/mkt/sellers", { name, email }), onSuccess: () => { setName(""); setEmail(""); refresh(); toast.success("Lojista cadastrado"); }, onError: e => toast.error(errorMessage(e)) });
  const approve = useMutation({ mutationFn: (id: string) => apiPatch(`/mkt/sellers/${id}/approve`, {}), onSuccess: () => { refresh(); toast.success("Lojista aprovado"); } });
  return <><PageHeader title="Lojistas" subtitle="Cadastro, aprovação e comissão." /><Panel><div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]"><input className={fieldCls} placeholder="Nome da loja" value={name} onChange={e => setName(e.target.value)} /><input className={fieldCls} type="email" placeholder="E-mail" value={email} onChange={e => setEmail(e.target.value)} /><Button onClick={() => save.mutate()}><Plus className="size-4" /> Cadastrar</Button></div></Panel><div className="mt-4 space-y-2">{sellers.map(s => <Panel key={s.id} className="flex items-center gap-3"><div className="flex-1"><p className="text-white">{s.name}</p><p className="text-xs text-dim">{s.email} · {s.commission_percent}% comissão</p></div><span className={s.status === "approved" ? "text-emerald" : "text-amber-300"}>{s.status}</span>{s.status !== "approved" && <Button size="sm" onClick={() => approve.mutate(s.id)}>Aprovar</Button>}</Panel>)}</div></>;
}

function Products({ sellers, products, refresh }: { sellers: Seller[]; products: Product[]; refresh: () => void }) {
  const [sellerId, setSellerId] = useState(""); const [name, setName] = useState(""); const [price, setPrice] = useState("0"); const [stock, setStock] = useState("10");
  const save = useMutation({ mutationFn: () => apiPost("/mkt/products", { seller_id: sellerId, name, price: Number(price), stock: Number(stock) }), onSuccess: () => { refresh(); toast.success("Produto criado"); }, onError: e => toast.error(errorMessage(e)) });
  return <><PageHeader title="Catálogo" subtitle="Produtos e estoque por lojista." /><Panel><div className="grid gap-2 md:grid-cols-4"><select className={fieldCls} value={sellerId} onChange={e => setSellerId(e.target.value)}><option value="">Lojista</option>{sellers.filter(s => s.status === "approved").map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select><input className={fieldCls} placeholder="Produto" value={name} onChange={e => setName(e.target.value)} /><input className={fieldCls} type="number" value={price} onChange={e => setPrice(e.target.value)} /><div className="flex gap-2"><input className={fieldCls} type="number" value={stock} onChange={e => setStock(e.target.value)} /><Button onClick={() => save.mutate()}><Plus className="size-4" /></Button></div></div></Panel><div className="mt-4 grid gap-3 sm:grid-cols-2">{products.map(p => <Panel key={p.id}><p className="text-white">{p.name}</p><p className="text-sm text-dim">R$ {p.price.toFixed(2)} · estoque {p.stock}</p></Panel>)}</div></>;
}

function Orders({ products, orders, refresh }: { products: Product[]; orders: Order[]; refresh: () => void }) {
  const [productId, setProductId] = useState(""); const [buyer, setBuyer] = useState("");
  const save = useMutation({ mutationFn: () => apiPost("/mkt/orders", { product_id: productId, buyer_name: buyer }), onSuccess: () => { refresh(); toast.success("Pedido criado"); }, onError: e => toast.error(errorMessage(e)) });
  return <><PageHeader title="Pedidos" subtitle="Criação, comissão e repasse." /><Panel><div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]"><select className={fieldCls} value={productId} onChange={e => setProductId(e.target.value)}><option value="">Produto</option>{products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select><input className={fieldCls} placeholder="Comprador" value={buyer} onChange={e => setBuyer(e.target.value)} /><Button onClick={() => save.mutate()}><Plus className="size-4" /> Criar pedido</Button></div></Panel><div className="mt-4 divide-y divide-line rounded-xl border border-line bg-panel px-4">{orders.map(o => <div key={o.id} className="grid gap-2 py-3 text-sm sm:grid-cols-5"><span className="text-white">{o.product_name}</span><span>{o.buyer_name}</span><span>R$ {o.total.toFixed(2)}</span><span className="text-dim">Comissão R$ {o.commission.toFixed(2)}</span><span className="text-emerald">Repasse R$ {o.payout.toFixed(2)}</span></div>)}</div></>;
}

function Keys() {
  const qc = useQueryClient();
  const rows = useQuery({ queryKey: ["mkt-keys"], queryFn: () => apiGet<{ id: string; name: string; masked: string; revoked: boolean; created_at: string }[]>("/mkt/keys") });
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const create = useMutation({ mutationFn: () => apiPost<{ key: string }>("/mkt/keys", { name: "API" }), onSuccess: r => { qc.invalidateQueries({ queryKey: ["mkt-keys"] }); setCreatedKey(r.key); toast.success("Chave criada; copie e guarde em local seguro."); }, onError: e => toast.error(errorMessage(e)) });
  const revoke = useMutation({ mutationFn: (id: string) => apiDelete(`/mkt/keys/${id}`), onSuccess: () => { qc.invalidateQueries({ queryKey: ["mkt-keys"] }); toast.success("Chave revogada"); }, onError: e => toast.error(errorMessage(e)) });
  return <>
    <PageHeader title="Chaves API" subtitle="Use a chave Bearer no backend; cada chave tem limite de 120 requisições por minuto." />
    <Button onClick={() => create.mutate()} disabled={create.isPending}><Plus className="size-4" /> Criar chave</Button>
    {createdKey && <Panel className="mt-4 border-amber-400/40"><p className="text-sm text-amber-200">Copie agora; a chave completa não será mostrada novamente.</p><p className="mt-2 break-all font-mono text-xs text-white">{createdKey}</p><Button className="mt-3" variant="outline" onClick={() => { if (!navigator.clipboard) return toast.error("A cópia não está disponível neste navegador."); void navigator.clipboard.writeText(createdKey).then(() => toast.success("Chave copiada")).catch((e: unknown) => toast.error(errorMessage(e))); }}>Copiar novamente</Button></Panel>}
    <Panel className="mt-4">{rows.data?.map(k => <div key={k.id} className="flex items-center gap-3 border-b border-line py-3 last:border-0"><div className="min-w-0 flex-1"><p className="font-mono text-sm text-white">{k.masked}</p><p className="text-xs text-dim">{new Date(k.created_at).toLocaleString()} · {k.revoked ? "revogada" : "ativa"}</p></div>{k.revoked ? <span className="text-xs text-red-400">Revogada</span> : <Button size="sm" variant="outline" onClick={() => confirm("Revogar esta chave?") && revoke.mutate(k.id)}>Revogar</Button>}</div>)}</Panel>
  </>;
}
