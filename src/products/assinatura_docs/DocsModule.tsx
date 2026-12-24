import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useUser } from "@clerk/react";
import { Copy, Download, Eye, FileSignature, FolderOpen, Mail, Pencil, Plus, Send, ShieldCheck, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Kanban } from "@/components/common/Kanban";
import { EmptyState, PageHeader, Panel, StatCard, fieldCls } from "@/components/common/ui";
import { apiBlob, apiDelete, apiGet, apiPost, apiPut, apiUpload, saveBlob } from "@/lib/api";
import { errorMessage } from "@/shared/SubscriptionContext";
import { uid } from "@/hooks/useLocalStore";
import { cn } from "@/lib/utils";
import { TEMPLATES } from "./store";
import { fmtLimit, type ApiDoc, type ApiSigner, type DocIn, type DocsUsage, type Placement, type SendResult, type SignerIn } from "./api";
import { SignaturePad } from "./SignaturePad";
import { PdfPages } from "./PdfPages";
import { CvLibrary } from "./CvLibrary";
import { useLegacyDocsImport } from "./legacyImport";

const STAGES = [
  { id: "rascunho", title: "Rascunho", color: "#8B949E" },
  { id: "aguardando", title: "Aguardando Assinatura", color: "#FBBF24" },
  { id: "assinado", title: "Assinado", color: "#10B981" },
  { id: "expirado", title: "Expirado", color: "#F87171" },
];
const STAGE_LABEL: Record<string, string> = Object.fromEntries(STAGES.map((s) => [s.id, s.title]));

export function useDocs() {
  return useQuery({ queryKey: ["docs"], queryFn: () => apiGet<ApiDoc[]>("/docs") });
}

async function download(d: ApiDoc) {
  try {
    saveBlob(await apiBlob(`/docs/${d.id}/download`), `${d.title}${d.final_file_id ? "-assinado" : ""}.pdf`);
    toast.success("Download iniciado");
  } catch (e) {
    toast.error(errorMessage(e));
  }
}

export async function sendForSignature(id: string) {
  const r = await apiPost<SendResult>(`/docs/${id}/send`);
  const sent = r.invites.filter((i) => i.status === "enviado").length;
  const failed = r.invites.filter((i) => i.status === "falhou");
  const mine = r.invites.some((i) => i.status === "voce");
  if (sent) toast.success(`Convite enviado por e-mail para ${sent} signatário(s)`);
  if (mine) toast.info("Você é signatário: assine pelo botão Assinar");
  if (failed.length) toast.error(`Convite não enviado para ${failed.length} signatário(s): ${failed[0].error}. Use Reenviar.`);
  return r;
}

export default function DocsModule({ tab }: { tab: string }) {
  const qc = useQueryClient();
  const docs = useDocs();
  const usage = useQuery({ queryKey: ["docs-usage"], queryFn: () => apiGet<DocsUsage>("/docs/usage") });
  const [editing, setEditing] = useState<ApiDoc | "new" | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);
  useLegacyDocsImport(docs.isSuccess);
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["docs"] });
    qc.invalidateQueries({ queryKey: ["docs-usage"] });
  };
  const del = useMutation({
    mutationFn: (id: string) => apiDelete(`/docs/${id}`),
    onSuccess: () => { refresh(); toast.success("Documento excluído"); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const dup = useMutation({
    mutationFn: (id: string) => apiPost<ApiDoc>(`/docs/${id}/duplicate`),
    onSuccess: () => { refresh(); toast.success("Cópia criada em Meus Documentos"); },
    onError: (e) => toast.error(errorMessage(e)),
  });

  if (tab === "curriculos") return <CvLibrary usage={usage.data} />;
  const list = docs.data ?? [];
  const u = usage.data;
  const newBtn = (
    <Button onClick={() => setEditing("new")} data-testid="docs-new"><Plus className="size-4" /> Novo documento</Button>
  );

  const row = (d: ApiDoc) => (
    <li key={d.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center" data-testid={`doc-row-${d.id}`}>
      <FileSignature className="hidden size-5 shrink-0 text-[#2DD4BF] sm:block" />
      <button className="min-w-0 flex-1 text-left" onClick={() => setViewing(d.id)} data-testid={`doc-open-${d.id}`}>
        <p className="truncate font-medium text-white">{d.title}</p>
        <p className="text-xs text-dim">{STAGE_LABEL[d.stage]} · {d.signers.filter((s) => s.signed).length}/{d.signers.length} assinaturas · atualizado {new Date(d.updated_at).toLocaleDateString()}</p>
      </button>
      <div className="flex flex-wrap gap-1.5">
        <Button size="sm" variant="outline" onClick={() => setViewing(d.id)} data-testid={`doc-view-${d.id}`}><Eye className="size-3.5" /> Abrir</Button>
        {!d.signers.some((s) => s.signed) && <Button size="sm" variant="outline" onClick={() => setEditing(d)} data-testid={`doc-edit-${d.id}`}><Pencil className="size-3.5" /> Editar</Button>}
        <Button size="sm" variant="outline" onClick={() => download(d)} data-testid={`doc-download-${d.id}`}><Download className="size-3.5" /> PDF</Button>
        <Button size="sm" variant="outline" onClick={() => dup.mutate(d.id)} aria-label="Duplicar" data-testid={`doc-duplicate-${d.id}`}><Copy className="size-3.5" /></Button>
        <Button size="sm" variant="outline" onClick={() => confirm(`Excluir "${d.title}"?`) && del.mutate(d.id)} aria-label="Excluir" data-testid={`doc-delete-${d.id}`}><Trash2 className="size-3.5" /></Button>
      </div>
    </li>
  );

  const quota = u && <p className="text-xs text-dim" data-testid="docs-quota">Plano {u.plan}: {u.docs_used}/{fmtLimit(u.docs_limit)} documentos neste período · renova em {new Date(u.resets_at).toLocaleDateString()}</p>;

  return (
    <>
      {tab === "painel" && (
        <>
          <PageHeader title="Assinatura de Documentos" subtitle="Acompanhe cada documento do rascunho até o PDF assinado." actions={newBtn} />
          {quota}
          <div className="mt-4">
            <Kanban
              testId="docs-kanban"
              columns={STAGES}
              items={list.map((d) => ({ ...d, column: d.stage }))}
              onMove={async (id, to) => {
                if (to === "aguardando") {
                  try { await sendForSignature(id); refresh(); } catch (e) { toast.error(errorMessage(e)); }
                } else toast.info("Essa etapa muda automaticamente (assinatura ou validade)");
              }}
              renderCard={(d) => (
                <button className="w-full text-left" onClick={() => setViewing(d.id)}>
                  <p className="truncate text-sm font-medium text-white">{d.title}</p>
                  <p className="text-xs text-dim">{d.signers.filter((s) => s.signed).length}/{d.signers.length} assinaturas</p>
                </button>
              )}
            />
          </div>
        </>
      )}
      {tab === "documentos" && (
        <>
          <PageHeader title="Meus Documentos" subtitle="Todos os documentos criados ficam salvos nesta pasta da sua conta." actions={newBtn} />
          {quota}
          <Panel className="mt-4">
            <p className="mb-2 flex items-center gap-2 text-sm font-medium text-white"><FolderOpen className="size-4 text-amber-300" /> Meus Documentos ({list.length})</p>
            {list.length ? <ul className="divide-y divide-line">{list.map(row)}</ul> : <EmptyState title="Nenhum documento ainda" text="Crie um documento ou envie um PDF para assinar." />}
          </Panel>
        </>
      )}
      {tab === "assinados" && (
        <>
          <PageHeader title="Documentos Assinados" subtitle="PDFs finais com as assinaturas incorporadas e certificado de protocolo." />
          <Panel>
            <p className="mb-2 flex items-center gap-2 text-sm font-medium text-white"><FolderOpen className="size-4 text-emerald" /> Documentos Assinados</p>
            {list.filter((d) => d.stage === "assinado").length ? (
              <ul className="divide-y divide-line">{list.filter((d) => d.stage === "assinado").map(row)}</ul>
            ) : <EmptyState title="Nenhum documento assinado" text="Quando todos os signatários assinarem, o PDF final aparece aqui." />}
          </Panel>
        </>
      )}
      {tab === "metricas" && (
        <>
          <PageHeader title="Métricas" subtitle="Seus documentos por etapa." />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {STAGES.map((s) => <StatCard key={s.id} label={s.title} value={list.filter((d) => d.stage === s.id).length} color={s.color} testId={`docs-metric-${s.id}`} />)}
          </div>
        </>
      )}
      {editing && <DocEditor doc={editing === "new" ? null : editing} usage={u} onClose={() => setEditing(null)} onSaved={(d) => { refresh(); setEditing(null); setViewing(d.id); }} />}
      {viewing && <DocViewer doc={list.find((d) => d.id === viewing) ?? null} onClose={() => setViewing(null)} onChange={refresh} />}
    </>
  );
}

function DocEditor({ doc, usage, onClose, onSaved }: { doc: ApiDoc | null; usage?: DocsUsage; onClose: () => void; onSaved: (d: ApiDoc) => void }) {
  const [f, setF] = useState<DocIn>({
    title: doc?.title ?? "", content: doc?.content ?? "", expires_days: 15,
    signers: doc?.signers.map(({ id, name, email, doc_id }) => ({ id, name, email, doc_id })) ?? [{ id: uid(), name: "", email: "", doc_id: "" }],
  });
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const setSigner = (id: string, p: Partial<SignerIn>) => setF({ ...f, signers: f.signers.map((s) => (s.id === id ? { ...s, ...p } : s)) });
  const maxSigners = usage?.signers_limit ?? 2;

  const save = async () => {
    if (!f.title.trim()) return toast.error("Dê um título ao documento");
    setBusy(true);
    try {
      let saved = doc ? await apiPut<ApiDoc>(`/docs/${doc.id}`, f as never) : await apiPost<ApiDoc>("/docs", f as never);
      if (file) {
        const form = new FormData();
        form.append("file", file);
        saved = await apiUpload<ApiDoc>(`/docs/${saved.id}/file`, form);
      }
      toast.success("Documento salvo em Meus Documentos");
      onSaved(saved);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto border-line bg-panel sm:max-w-2xl" data-testid="docs-editor">
        <DialogHeader><DialogTitle className="text-white">{doc ? "Editar documento" : "Novo documento"}</DialogTitle></DialogHeader>
        <input className={fieldCls} placeholder="Título" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} data-testid="docs-title" />
        <div className="flex flex-wrap gap-2">
          {TEMPLATES.map((t) => <button key={t.name} className="rounded-md border border-line-2 px-2 py-1 text-xs text-dim hover:text-white" onClick={() => setF({ ...f, content: t.content, title: f.title || t.name })}>{t.name}</button>)}
        </div>
        <textarea rows={8} className={cn(fieldCls, "h-auto py-2 font-serif")} placeholder="Conteúdo do documento (ou envie um PDF/imagem abaixo)" value={f.content} onChange={(e) => setF({ ...f, content: e.target.value })} data-testid="docs-content" />
        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-line-2 px-3 py-3 text-sm text-dim hover:border-cyan" data-testid="docs-file-label">
          <Upload className="size-4" /> {file ? file.name : doc?.file_name ? `Arquivo atual: ${doc.file_name} (trocar)` : "Enviar PDF, PNG ou JPG (até 10 MB)"}
          <input type="file" accept="application/pdf,image/png,image/jpeg" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} data-testid="docs-file-input" />
        </label>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-medium text-white">Signatários <span className="text-xs text-dim">(até {fmtLimit(maxSigners)})</span></p>
            <Button size="sm" variant="outline" disabled={f.signers.length >= maxSigners} onClick={() => setF({ ...f, signers: [...f.signers, { id: uid(), name: "", email: "", doc_id: "" }] })} data-testid="docs-add-signer"><Plus className="size-3.5" /> Signatário</Button>
          </div>
          {f.signers.map((s, i) => (
            <div key={s.id} className="mb-2 grid gap-2 sm:grid-cols-[1fr_1fr_140px_auto]">
              <input className={fieldCls} placeholder="Nome" value={s.name} onChange={(e) => setSigner(s.id, { name: e.target.value })} data-testid={`docs-signer-name-${i}`} />
              <input className={fieldCls} placeholder="E-mail" type="email" value={s.email} onChange={(e) => setSigner(s.id, { email: e.target.value })} data-testid={`docs-signer-email-${i}`} />
              <input className={fieldCls} placeholder="CPF / documento" value={s.doc_id} onChange={(e) => setSigner(s.id, { doc_id: e.target.value })} data-testid={`docs-signer-doc-${i}`} />
              <button className="text-dim hover:text-red-400" onClick={() => setF({ ...f, signers: f.signers.filter((x) => x.id !== s.id) })} aria-label="Remover signatário"><Trash2 className="size-4" /></button>
            </div>
          ))}
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button disabled={busy} onClick={save} data-testid="docs-save">{busy ? "Salvando…" : "Salvar"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DocViewer({ doc, onClose, onChange }: { doc: ApiDoc | null; onClose: () => void; onChange: () => void }) {
  const [signer, setSigner] = useState<string | null>(null);
  const [png, setPng] = useState<string | null>(null);
  const [placement, setPlacement] = useState<Placement | null>(null);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const { user } = useUser();
  const myEmail = (user?.primaryEmailAddress?.emailAddress ?? "").toLowerCase();
  if (!doc) return null;
  const isMe = (s: ApiSigner) => s.email.trim().toLowerCase() === myEmail;
  const resend = async (s: ApiSigner) => {
    try { await apiPost(`/docs/${doc.id}/signers/${s.id}/resend`); toast.success(`Novo convite enviado para ${s.email}`); onChange(); }
    catch (e) { toast.error(errorMessage(e)); }
  };
  const signerObj = doc.signers.find((s) => s.id === signer);
  const version = `${doc.updated_at}-${doc.signers.filter((s) => s.signed).length}`;
  const reset = () => { setSigner(null); setPng(null); setPlacement(null); setAgree(false); };

  const confirmSign = async () => {
    if (!placement || !png || !signer) return;
    setBusy(true);
    try {
      const d = await apiPost<ApiDoc>(`/docs/${doc.id}/sign`, { signer_id: signer, image: png, placement, agree } as never);
      toast.success(d.stage === "assinado" ? "Documento assinado! PDF final salvo em Documentos Assinados." : "Assinatura incorporada ao documento");
      reset();
      onChange();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[94vh] overflow-y-auto border-line bg-panel sm:max-w-3xl" data-testid="docs-viewer">
        <DialogHeader><DialogTitle className="text-white">{doc.title}</DialogTitle></DialogHeader>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded bg-line px-2 py-0.5 text-white" data-testid="docs-viewer-stage">{STAGE_LABEL[doc.stage]}</span>
          <span className="text-dim" data-testid="docs-protocol">Protocolo {doc.protocol}</span>
          {doc.hash && <span className="font-mono text-dim" data-testid="docs-hash">SHA-256 {doc.hash.slice(0, 16)}…</span>}
        </div>
        <PdfPages base={`/docs/${doc.id}`} version={version} signature={png ?? undefined} onPlace={setPlacement} />
        {png ? (
          <div className="space-y-2 rounded-lg border border-cyan/30 bg-cyan/5 p-3">
            <label className="flex items-start gap-2 text-sm text-[#CCCCCC]">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1" data-testid="signature-agree" />
              Eu, {signerObj?.name}, li e concordo com o conteúdo deste documento.
            </label>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={reset}>Cancelar</Button>
              <Button disabled={!agree || busy} onClick={confirmSign} data-testid="signature-confirm">{busy ? "Incorporando…" : "Confirmar assinatura"}</Button>
            </div>
          </div>
        ) : (
          <>
            <ul className="space-y-1.5">
              {doc.signers.map((s) => (
                <li key={s.id} className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-sm">
                  <span className="text-white">{s.name || "Sem nome"} <span className="text-dim">· {s.email}</span></span>
                  {s.signed ? <span className="text-xs text-emerald">Assinado {s.signed_at && new Date(s.signed_at).toLocaleString()}</span>
                    : doc.stage !== "aguardando" ? <span className="text-xs text-dim">Pendente</span>
                    : isMe(s) ? <Button size="sm" onClick={() => setSigner(s.id)} data-testid={`docs-sign-as-${s.id}`}>Assinar</Button>
                    : (
                      <span className="flex items-center gap-2">
                        <span className={cn("text-xs", s.invite_status === "falhou" ? "text-red-400" : "text-dim")} data-testid={`docs-invite-status-${s.id}`}>
                          {s.invite_status === "falhou" ? "Convite falhou" : s.invited_at ? `Convite enviado ${new Date(s.invited_at).toLocaleDateString()}` : "Aguardando convite"}
                        </span>
                        <Button size="sm" variant="outline" onClick={() => resend(s)} data-testid={`docs-resend-${s.id}`}><Mail className="size-3.5" /> Reenviar</Button>
                      </span>
                    )}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap justify-end gap-2">
              {doc.stage === "rascunho" && (
                <Button onClick={async () => { try { await sendForSignature(doc.id); onChange(); } catch (e) { toast.error(errorMessage(e)); } }} data-testid="docs-send"><Send className="size-4" /> Enviar para assinatura</Button>
              )}
              {doc.stage === "assinado" && (
               <a href={`/verificar/${doc.protocol}`} target="_blank" rel="noreferrer" data-testid="docs-verify-link" className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line px-3 text-sm font-medium text-white hover:bg-white/5"><ShieldCheck className="size-4" /> Página de verificação</a>
              )}
              <Button variant="outline" onClick={() => download(doc)} data-testid="docs-viewer-download"><Download className="size-4" /> Baixar PDF{doc.final_file_id ? " assinado" : ""}</Button>
            </div>
          </>
        )}
        <SignaturePad open={!!signer && !png} name={signerObj?.name ?? ""} onCancel={reset} onDone={setPng} />
      </DialogContent>
    </Dialog>
  );
}
