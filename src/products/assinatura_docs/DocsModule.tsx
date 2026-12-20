import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Eraser, FileCheck2, FilePlus2, PenLine, Printer, Send, ShieldCheck, Trash2, Upload, UserPlus, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Kanban } from "@/components/common/Kanban";
import { PageHeader, Panel, ProGate, StatCard, fieldCls } from "@/components/common/ui";
import { useSubscriptions } from "@/shared/SubscriptionContext";
import { cn } from "@/lib/utils";
import { CvBuilder } from "./CvBuilder";
import { DOC_LIMITS, TEMPLATES, newDoc, newSigner, sha256, useDocsStore, type DocStage, type DocsStore, type SignDoc, type Signature } from "./store";

const STAGES = [
  { id: "rascunho", title: "Rascunho", color: "#8B949E" },
  { id: "aguardando", title: "Aguardando Assinatura", color: "#FBBF24" },
  { id: "assinado", title: "Assinado", color: "#10B981" },
  { id: "expirado", title: "Expirado", color: "#F87171" },
];

export default function DocsModule({ tab }: { tab: string }) {
  const { planOf } = useSubscriptions();
  const limits = DOC_LIMITS[planOf("assinatura_docs") ?? "semanal"] ?? DOC_LIMITS.semanal;
  const [store, setStore] = useDocsStore();
  const [editing, setEditing] = useState<SignDoc | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);

  // Expire documents that passed their deadline without all signatures.
  useEffect(() => {
    const now = Date.now();
    if (store.docs.some((d) => d.stage === "aguardando" && new Date(d.expiresAt).getTime() < now))
      setStore((s) => ({ ...s, docs: s.docs.map((d) => (d.stage === "aguardando" && new Date(d.expiresAt).getTime() < now ? { ...d, stage: "expirado" } : d)) }));
  }, [store.docs, setStore]);

  const create = () => {
    if (store.docs.length >= limits.docs) return toast.error(`Seu plano permite ${limits.docs} documentos. Faça upgrade.`);
    setEditing(newDoc());
  };
  const dialogs = (
    <>
      <DocEditor doc={editing} onClose={() => setEditing(null)} setStore={setStore} limits={limits} />
      <DocViewer id={viewing} store={store} setStore={setStore} onClose={() => setViewing(null)} />
    </>
  );

  if (tab === "curriculo") return <CvBuilder />;
  if (tab === "metricas") return <DocMetrics store={store} />;
  if (tab === "documentos")
    return (
      <>
        <PageHeader title="Documentos" subtitle={`${store.docs.length}/${limits.docs === Infinity ? "∞" : limits.docs} documentos no seu plano.`} actions={<Button onClick={create} data-testid="docs-new"><FilePlus2 className="size-4" /> Novo documento</Button>} />
        <Panel className="p-0 sm:p-0">
          <ul className="divide-y divide-line" data-testid="docs-list">
            {store.docs.map((d) => {
              const st = STAGES.find((s) => s.id === d.stage)!;
              const signed = d.signers.filter((s) => s.signedAt).length;
              return (
                <li key={d.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5" data-testid={`docs-row-${d.id}`}>
                  <span className="size-2 rounded-full" style={{ background: st.color }} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-white">{d.title}</p>
                    <p className="text-xs text-dim">{st.title} · {signed}/{d.signers.length} assinaturas {d.protocol && `· ${d.protocol}`}</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => setViewing(d.id)} data-testid={`docs-open-${d.id}`}><Eye className="size-3.5" /> Abrir</Button>
                  {d.stage === "rascunho" && <Button size="sm" variant="outline" onClick={() => setEditing(d)} data-testid={`docs-edit-${d.id}`}><PenLine className="size-3.5" /> Editar</Button>}
                  <Button size="icon" variant="outline" onClick={() => confirm("Excluir documento?") && setStore((s) => ({ ...s, docs: s.docs.filter((x) => x.id !== d.id) }))} aria-label="Excluir" data-testid={`docs-delete-${d.id}`}><Trash2 className="size-3.5" /></Button>
                </li>
              );
            })}
            {store.docs.length === 0 && <li className="p-5 text-sm text-dim">Nenhum documento ainda.</li>}
          </ul>
        </Panel>
        {dialogs}
      </>
    );

  return (
    <>
      <PageHeader title="Assinatura de Documentos" subtitle="Acompanhe cada documento do rascunho à assinatura." actions={<Button onClick={create} data-testid="docs-new"><FilePlus2 className="size-4" /> Novo documento</Button>} />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STAGES.map((s) => <StatCard key={s.id} label={s.title} value={store.docs.filter((d) => d.stage === s.id).length} color={s.color} testId={`docs-stat-${s.id}`} />)}
      </div>
      <Kanban
        testId="docs-kanban"
        columns={STAGES}
        items={store.docs.map((d) => ({ ...d, column: d.stage }))}
        onMove={(id, to) => {
          const d = store.docs.find((x) => x.id === id)!;
          if (to === "assinado" && d.signers.some((s) => !s.signedAt)) return toast.error("Todos os signatários precisam assinar primeiro");
          if (to === "aguardando" && d.signers.some((s) => !s.name || !s.email)) return toast.error("Preencha nome e e-mail dos signatários");
          if (d.stage === "assinado") return toast.error("Documentos assinados não podem mudar de etapa");
          setStore((s) => ({ ...s, docs: s.docs.map((x) => (x.id === id ? { ...x, stage: to as DocStage, expiresAt: to === "aguardando" && new Date(x.expiresAt) < new Date() ? new Date(Date.now() + 7 * 864e5).toISOString() : x.expiresAt } : x)) }));
        }}
        renderCard={(d) => (
          <button className="w-full text-left" onClick={() => setViewing(d.id)}>
            <p className="font-medium text-white">{d.title}</p>
            <p className="mt-1 text-xs text-dim">{d.signers.filter((s) => s.signedAt).length}/{d.signers.length} assinaturas</p>
            <p className="text-[11px] text-[#6E7681]">expira {new Date(d.expiresAt).toLocaleDateString()}</p>
          </button>
        )}
      />
      {dialogs}
    </>
  );
}

type SetStore = (fn: (s: DocsStore) => DocsStore) => void;

function DocEditor({ doc, onClose, setStore, limits }: { doc: SignDoc | null; onClose: () => void; setStore: SetStore; limits: (typeof DOC_LIMITS)[string] }) {
  const [d, setD] = useState<SignDoc | null>(doc);
  useEffect(() => {
    setD(doc);
  }, [doc]);
  if (!d) return null;
  const save = (send: boolean) => {
    if (!d.title.trim()) return toast.error("Dê um título ao documento");
    if (!d.content.trim() && !d.fileData) return toast.error("Escreva o conteúdo ou envie um arquivo");
    if (send && d.signers.some((s) => !s.name.trim() || !/^\S+@\S+\.\S+$/.test(s.email))) return toast.error("Informe nome e e-mail válido de cada signatário");
    const out = { ...d, stage: (send ? "aguardando" : "rascunho") as DocStage };
    setStore((s) => ({ ...s, docs: s.docs.some((x) => x.id === d.id) ? s.docs.map((x) => (x.id === d.id ? out : x)) : [out, ...s.docs] }));
    toast.success(send ? "Documento enviado para assinatura" : "Rascunho salvo");
    onClose();
  };
  const setSigner = (id: string, patch: Partial<SignDoc["signers"][number]>) => setD({ ...d, signers: d.signers.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl" data-testid="docs-editor">
        <DialogHeader><DialogTitle>Documento</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <input className={fieldCls} placeholder="Título" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} data-testid="docs-title" />
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-line-2 px-3 text-sm text-dim transition-colors hover:border-cyan hover:text-white" data-testid="docs-upload">
              <Upload className="size-4" /> {d.fileName || "Enviar arquivo (PDF, TXT, imagem)"}
              <input
                type="file"
                accept=".pdf,.txt,.md,image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  if (f.size > 1_500_000) return toast.error("Arquivo muito grande (máx. 1,5 MB)");
                  const r = new FileReader();
                  if (f.type.startsWith("text/") || /\.(txt|md)$/i.test(f.name)) {
                    r.onload = () => setD({ ...d, content: String(r.result), fileName: f.name, title: d.title || f.name.replace(/\.\w+$/, "") });
                    r.readAsText(f);
                  } else {
                    r.onload = () => setD({ ...d, fileData: String(r.result), fileName: f.name, title: d.title || f.name.replace(/\.\w+$/, "") });
                    r.readAsDataURL(f);
                  }
                }}
              />
            </label>
            <ProGate unlocked={limits.templates} product="assinatura_docs" label="Modelos prontos">
              <select className={cn(fieldCls, "h-9 w-56")} defaultValue="" onChange={(e) => { const t = TEMPLATES.find((x) => x.name === e.target.value); if (t) setD({ ...d, content: t.content, title: d.title || t.name }); }} data-testid="docs-template">
                <option value="" disabled>Usar modelo…</option>
                {TEMPLATES.map((t) => <option key={t.name}>{t.name}</option>)}
              </select>
            </ProGate>
          </div>
          <textarea rows={8} className={cn(fieldCls, "h-auto py-2 font-mono text-xs")} placeholder="Conteúdo do documento" value={d.content} onChange={(e) => setD({ ...d, content: e.target.value })} data-testid="docs-content" />
          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs uppercase tracking-wider text-dim">Signatários ({d.signers.length}/{limits.signers === Infinity ? "∞" : limits.signers})</p>
              <Button size="sm" variant="ghost" onClick={() => (d.signers.length >= limits.signers ? toast.error("Limite de signatários do plano") : setD({ ...d, signers: [...d.signers, newSigner()] }))} data-testid="docs-add-signer"><UserPlus className="size-3.5" /> Adicionar</Button>
            </div>
            <div className="space-y-2">
              {d.signers.map((s, i) => (
                <div key={s.id} className="grid gap-2 sm:grid-cols-[1fr_1fr_160px_auto]">
                  <input className={fieldCls} placeholder="Nome" value={s.name} onChange={(e) => setSigner(s.id, { name: e.target.value })} data-testid={`docs-signer-name-${i}`} />
                  <input className={fieldCls} type="email" placeholder="E-mail" value={s.email} onChange={(e) => setSigner(s.id, { email: e.target.value })} data-testid={`docs-signer-email-${i}`} />
                  <input className={fieldCls} placeholder="CPF / documento" value={s.docId} onChange={(e) => setSigner(s.id, { docId: e.target.value })} data-testid={`docs-signer-doc-${i}`} />
                  <Button variant="outline" size="icon" disabled={d.signers.length === 1} onClick={() => setD({ ...d, signers: d.signers.filter((x) => x.id !== s.id) })} aria-label="Remover"><Trash2 className="size-4" /></Button>
                </div>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-dim">
            Prazo para assinar:
            <input type="date" className={cn(fieldCls, "w-44")} value={d.expiresAt.slice(0, 10)} onChange={(e) => e.target.value && setD({ ...d, expiresAt: new Date(`${e.target.value}T23:59:59`).toISOString() })} data-testid="docs-expires" />
          </label>
          <div className="flex gap-2 pt-2">
            <Button variant="outline" className="flex-1" onClick={() => save(false)} data-testid="docs-save-draft">Salvar rascunho</Button>
            <Button className="flex-1" onClick={() => save(true)} data-testid="docs-send"><Send className="size-4" /> Enviar para assinatura</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DocViewer({ id, store, setStore, onClose }: { id: string | null; store: DocsStore; setStore: SetStore; onClose: () => void }) {
  const d = store.docs.find((x) => x.id === id);
  const [signing, setSigning] = useState<string | null>(null);
  if (!d) return null;

  const applySignature = async (signerId: string, sig: Signature) => {
    const signers = d.signers.map((s) => (s.id === signerId ? { ...s, signature: sig, signedAt: new Date().toISOString() } : s));
    const all = signers.every((s) => s.signedAt);
    let extra: Partial<SignDoc> = {};
    if (all) {
      const hash = await sha256(JSON.stringify({ t: d.title, c: d.content, f: d.fileData.slice(0, 2000), s: signers.map((s) => [s.name, s.email, s.docId, s.signedAt, s.signature?.data.slice(0, 200)]) }));
      extra = { stage: "assinado", hash, protocol: `XES-${new Date().getFullYear()}-${hash.slice(0, 8).toUpperCase()}`, signedAt: new Date().toISOString() };
    }
    setStore((s) => ({ ...s, docs: s.docs.map((x) => (x.id === d.id ? { ...x, signers, ...extra } : x)) }));
    toast.success(all ? "Documento totalmente assinado! Protocolo gerado." : "Assinatura registrada");
    setSigning(null);
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl" data-testid="docs-viewer">
        <DialogHeader><DialogTitle>{d.title}</DialogTitle></DialogHeader>
        <div className="print-area rounded-lg bg-white p-6 text-[#111]" data-testid="docs-viewer-paper">
          <h2 className="mb-4 text-xl font-bold">{d.title}</h2>
          {d.fileData && (d.fileData.startsWith("data:image") ? <img src={d.fileData} alt="" className="mb-4 max-h-96" /> : d.fileData.startsWith("data:application/pdf") ? <object data={d.fileData} type="application/pdf" className="mb-4 h-96 w-full">PDF anexado: {d.fileName}</object> : <p className="mb-4 text-sm">Anexo: {d.fileName}</p>)}
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">{d.content}</pre>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {d.signers.map((s) => (
              <div key={s.id} className="border-t border-[#999] pt-2 text-xs" data-testid={`docs-signature-block-${s.id}`}>
                <div className="flex h-16 items-end">
                  {s.signature ? (s.signature.kind === "draw" ? <img src={s.signature.data} alt="assinatura" className="h-16" /> : <span className="font-signature text-3xl">{s.signature.data}</span>) : <span className="text-[#999]">pendente</span>}
                </div>
                <p className="font-semibold">{s.name}</p>
                <p>{s.email} {s.docId && `· ${s.docId}`}</p>
                {s.signedAt && <p className="text-[#555]">Assinado em {new Date(s.signedAt).toLocaleString()}</p>}
              </div>
            ))}
          </div>
          {d.stage === "assinado" && (
            <div className="mt-6 rounded-md border border-[#10B981] bg-[#ECFDF5] p-3 text-xs" data-testid="docs-protocol">
              <p className="flex items-center gap-1 font-bold text-[#047857]"><ShieldCheck className="size-4" /> Protocolo {d.protocol}</p>
              <p className="mt-1 break-all font-mono">SHA-256: {d.hash}</p>
              <p className="mt-1 text-[#555]">Concluído em {new Date(d.signedAt).toLocaleString()} · xesma.com</p>
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {d.stage === "aguardando" && d.signers.filter((s) => !s.signedAt).map((s) => (
            <Button key={s.id} onClick={() => setSigning(s.id)} data-testid={`docs-sign-as-${s.id}`}><PenLine className="size-4" /> Assinar como {s.name || "signatário"}</Button>
          ))}
          {d.stage === "rascunho" && <p className="text-sm text-dim">Envie para assinatura para liberar as assinaturas.</p>}
          {d.stage === "expirado" && <p className="text-sm text-red-400">Prazo expirado. Arraste para "Aguardando Assinatura" para reabrir por mais 7 dias.</p>}
          <Button variant="outline" onClick={() => window.print()} data-testid="docs-print"><Printer className="size-4" /> Imprimir / PDF</Button>
        </div>
        <SignaturePad open={!!signing} name={d.signers.find((s) => s.id === signing)?.name ?? ""} onCancel={() => setSigning(null)} onSign={(sig) => signing && applySignature(signing, sig)} />
      </DialogContent>
    </Dialog>
  );
}

function SignaturePad({ open, name, onCancel, onSign }: { open: boolean; name: string; onCancel: () => void; onSign: (s: Signature) => void }) {
  const [mode, setMode] = useState<"draw" | "type">("draw");
  const [typed, setTyped] = useState(name);
  const [agree, setAgree] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const dirty = useRef(false);
  useEffect(() => { setTyped(name); setAgree(false); dirty.current = false; }, [name, open]);

  const pos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * e.currentTarget.width, ((e.clientY - r.top) / r.height) * e.currentTarget.height] as const;
  };
  const clear = () => { const c = canvas.current; c?.getContext("2d")?.clearRect(0, 0, c.width, c.height); dirty.current = false; };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="sm:max-w-md" data-testid="signature-pad">
        <DialogHeader><DialogTitle>Assinar documento</DialogTitle></DialogHeader>
        <div className="inline-flex rounded-lg border border-line bg-page p-1">
          {(["draw", "type"] as const).map((m) => (
            <button key={m} onClick={() => setMode(m)} className={cn("rounded-md px-3 py-1 text-sm transition-colors", mode === m ? "bg-emerald font-semibold text-[#04130D]" : "text-dim")} data-testid={`signature-mode-${m}`}>{m === "draw" ? "Desenhar" : "Digitar"}</button>
          ))}
        </div>
        {mode === "draw" ? (
          <div>
            <canvas
              ref={canvas}
              width={600}
              height={200}
              className="h-36 w-full touch-none rounded-lg bg-white"
              onPointerDown={(e) => { drawing.current = true; const ctx = e.currentTarget.getContext("2d")!; const [x, y] = pos(e); ctx.beginPath(); ctx.moveTo(x, y); e.currentTarget.setPointerCapture(e.pointerId); }}
              onPointerMove={(e) => { if (!drawing.current) return; const ctx = e.currentTarget.getContext("2d")!; ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.strokeStyle = "#0B2A6F"; const [x, y] = pos(e); ctx.lineTo(x, y); ctx.stroke(); dirty.current = true; }}
              onPointerUp={() => (drawing.current = false)}
              data-testid="signature-canvas"
            />
            <button onClick={clear} className="mt-1 flex items-center gap-1 text-xs text-dim hover:text-white" data-testid="signature-clear"><Eraser className="size-3" /> Limpar</button>
          </div>
        ) : (
          <div>
            <input className={fieldCls} value={typed} onChange={(e) => setTyped(e.target.value)} data-testid="signature-typed-input" />
            <div className="mt-2 grid h-24 place-items-center rounded-lg bg-white font-signature text-4xl text-[#0B2A6F]">{typed}</div>
          </div>
        )}
        <label className="flex items-start gap-2 text-xs text-dim">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 accent-emerald-500" data-testid="signature-agree" />
          Declaro que li o documento e concordo em assiná-lo eletronicamente.
        </label>
        <Button
          disabled={!agree}
          onClick={() => {
            if (mode === "draw") {
              if (!dirty.current) return toast.error("Desenhe sua assinatura");
              onSign({ kind: "draw", data: canvas.current!.toDataURL("image/png") });
            } else {
              if (typed.trim().length < 2) return toast.error("Digite seu nome");
              onSign({ kind: "type", data: typed.trim() });
            }
          }}
          data-testid="signature-confirm"
        >
          <FileCheck2 className="size-4" /> Confirmar assinatura
        </Button>
      </DialogContent>
    </Dialog>
  );
}

function DocMetrics({ store }: { store: DocsStore }) {
  const signed = store.docs.filter((d) => d.stage === "assinado");
  const avgH = signed.length ? signed.reduce((a, d) => a + (new Date(d.signedAt).getTime() - new Date(d.createdAt).getTime()), 0) / signed.length / 36e5 : 0;
  const sigs = store.docs.reduce((a, d) => a + d.signers.filter((s) => s.signedAt).length, 0);
  return (
    <>
      <PageHeader title="Métricas · Documentos" subtitle="Volume e velocidade das assinaturas." />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Documentos" value={store.docs.length} testId="docs-metric-total" />
        <StatCard label="Assinados" value={signed.length} color="#10B981" />
        <StatCard label="Assinaturas coletadas" value={sigs} color="#22D3EE" />
        <StatCard label="Tempo médio" value={signed.length ? `${avgH.toFixed(1)} h` : "—"} color="#FBBF24" />
      </div>
      <Panel>
        <h2 className="mb-3 font-heading font-semibold text-white">Protocolos emitidos</h2>
        <ul className="divide-y divide-line">
          {signed.length === 0 && <li className="py-3 text-sm text-dim">Nenhum documento concluído.</li>}
          {signed.map((d) => <li key={d.id} className="flex justify-between py-2.5 text-sm"><span className="text-white">{d.title}</span><span className="font-mono text-xs text-cyan">{d.protocol}</span></li>)}
        </ul>
      </Panel>
    </>
  );
}
