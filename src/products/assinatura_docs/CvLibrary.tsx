import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Copy, Download, FileUser, Pencil, Plus, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, Panel, fieldCls } from "@/components/common/ui";
import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/api";
import { errorMessage } from "@/shared/SubscriptionContext";
import { useLocalStore } from "@/hooks/useLocalStore";
import { CvBuilder, CvPreview } from "./CvBuilder";
import { fmtLimit, type ApiCv } from "./api";
import type { CvData } from "./store";

const EMPTY: CvData = {
  name: "", title: "", email: "", phone: "", address: "", birth: "", nationality: "", website: "", photo: "", summary: "",
  experience: [], education: [], motherTongue: "Português", languages: [], skills: [], digital: [],
};

/** Real PDF file generated from the A4 preview. */
async function downloadPdf(cv: ApiCv) {
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-10000px;top:0;width:794px";
  document.body.appendChild(host);
  const { createRoot } = await import("react-dom/client");
  const root = createRoot(host);
  root.render(<CvPreview cv={cv.data} />);
  await new Promise((r) => setTimeout(r, 350));
  const html2pdf = (await import("html2pdf.js")).default;
  try {
    await html2pdf().set({ margin: 0, filename: `${cv.label}.pdf`, image: { type: "jpeg", quality: 0.96 },
      html2canvas: { scale: 2, useCORS: true }, jsPDF: { unit: "mm", format: "a4", orientation: "portrait" } })
      .from(host.firstElementChild as HTMLElement).save();
    toast.success("PDF baixado");
  } finally {
    root.unmount();
    host.remove();
  }
}

export function CvLibrary({ usage }: { usage?: { plan: string | null; cvs_used: number; cvs_limit: number; resets_at: string | null } }) {
  const qc = useQueryClient();
  const cvs = useQuery({ queryKey: ["cvs"], queryFn: () => apiGet<ApiCv[]>("/cvs") });
  const [legacy, setLegacy] = useLocalStore<{ cv?: CvData; migrated?: boolean }>("assinatura_docs", () => ({}));
  const [open, setOpen] = useState<ApiCv | null>(null);
  const [draft, setDraft] = useState<CvData>(EMPTY);
  const [label, setLabel] = useState("");
  const [dirty, setDirty] = useState(false);
  const refresh = () => { qc.invalidateQueries({ queryKey: ["cvs"] }); qc.invalidateQueries({ queryKey: ["rh-usage"] }); };
  const onErr = (e: unknown) => toast.error(errorMessage(e));

  const create = useMutation({
    mutationFn: (body: { label: string; data: CvData }) => apiPost<ApiCv>("/cvs", body as never),
    onSuccess: (c) => { refresh(); toast.success("Currículo criado em Meus Currículos"); edit(c); },
    onError: onErr,
  });
  const save = useMutation({
    mutationFn: () => apiPut<ApiCv>(`/cvs/${open!.id}`, { label, data: draft } as never),
    onSuccess: (c) => { refresh(); setOpen(c); setDirty(false); toast.success("Currículo salvo"); },
    onError: onErr,
  });
  const dup = useMutation({ mutationFn: (id: string) => apiPost<ApiCv>(`/cvs/${id}/duplicate`), onSuccess: () => { refresh(); toast.success("Cópia criada"); }, onError: onErr });
  const del = useMutation({ mutationFn: (id: string) => apiDelete(`/cvs/${id}`), onSuccess: () => { refresh(); toast.success("Currículo excluído"); }, onError: onErr });

  // One-time import of the CV previously kept only in this browser (does not count toward the plan).
  useEffect(() => {
    if (!cvs.data || legacy.migrated) return;
    const old = legacy.cv;
    setLegacy((s) => ({ ...s, migrated: true }));
    if (cvs.data.length === 0 && old && old.name.trim()) create.mutate({ label: old.name || "Meu currículo", data: old });
  }, [cvs.data, legacy, setLegacy, create]);

  function edit(c: ApiCv) {
    setOpen(c);
    setDraft({ ...EMPTY, ...c.data });
    setLabel(c.label);
    setDirty(false);
  }

  if (open)
    return (
      <CvBuilder
        cv={draft}
        title={label || "Currículo"}
        set={(p) => { setDraft((d) => ({ ...d, ...p })); setDirty(true); }}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <input className={`${fieldCls} w-44`} value={label} onChange={(e) => { setLabel(e.target.value); setDirty(true); }} aria-label="Nome do currículo" data-testid="cv-label" />
            <Button disabled={!dirty || save.isPending} onClick={() => save.mutate()} data-testid="cv-save"><Save className="size-4" /> {dirty ? "Salvar" : "Salvo"}</Button>
          </div>
        }
        toolbar={
          <>
            <Button variant="outline" onClick={() => (!dirty || confirm("Descartar alterações não salvas?")) && setOpen(null)} data-testid="cv-back"><ArrowLeft className="size-4" /> Meus Currículos</Button>
            <Button variant="outline" onClick={() => downloadPdf({ ...open, label, data: draft })} data-testid="cv-download-pdf"><Download className="size-4" /> Baixar PDF</Button>
          </>
        }
      />
    );

  if (cvs.isPending)
    return (
      <>
        <PageHeader title="Meu currículo" subtitle="Carregando seus currículos salvos..." />
        <Panel><p className="text-sm text-dim">Aguarde enquanto buscamos seus dados.</p></Panel>
      </>
    );

  if (cvs.isError)
    return (
      <>
        <PageHeader title="Meu currículo" subtitle="Não foi possível carregar seus currículos." />
        <Panel>
          <p className="text-sm text-dim">Seus dados não foram alterados. Tente carregar novamente.</p>
          <Button className="mt-3" variant="outline" onClick={() => cvs.refetch()} disabled={cvs.isFetching} data-testid="cv-retry">
            {cvs.isFetching ? "Carregando..." : "Tentar novamente"}
          </Button>
        </Panel>
      </>
    );

  const list = cvs.data ?? [];
  return (
    <>
      <PageHeader
        title="Meu currículo"
        subtitle="Seus currículos ficam salvos na sua conta. Editar não consome uma nova criação."
        actions={<Button onClick={() => create.mutate({ label: `Currículo ${list.length + 1}`, data: EMPTY })} disabled={create.isPending} data-testid="cv-new"><Plus className="size-4" /> Novo currículo</Button>}
      />
      {usage && (
        <p className="mb-4 text-xs text-dim" data-testid="cv-quota">
          {usage.plan && usage.resets_at
            ? <>Plano RH {usage.plan}: {usage.cvs_used}/{fmtLimit(usage.cvs_limit)} currículos neste período · renova em {new Date(usage.resets_at).toLocaleDateString()}</>
            : <>Assine o Plano RH Mensal por R$ 199/mês para criar e gerenciar currículos.</>}
        </p>
      )}
      <Panel>
        {list.length === 0 ? <EmptyState title="Nenhum currículo ainda" text="Crie seu primeiro currículo no modelo europeu." /> : (
          <ul className="divide-y divide-line">
            {list.map((c) => (
              <li key={c.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center" data-testid={`cv-row-${c.id}`}>
                <FileUser className="hidden size-5 text-[#2DD4BF] sm:block" />
                <button className="min-w-0 flex-1 text-left" onClick={() => edit(c)}>
                  <p className="truncate font-medium text-white">{c.label}</p>
                  <p className="text-xs text-dim">{c.data.name || "Sem nome"} · atualizado {new Date(c.updated_at).toLocaleString()}</p>
                </button>
                <div className="flex flex-wrap gap-1.5">
                  <Button size="sm" variant="outline" onClick={() => edit(c)} data-testid={`cv-edit-${c.id}`}><Pencil className="size-3.5" /> Editar</Button>
                  <Button size="sm" variant="outline" onClick={() => downloadPdf(c)} data-testid={`cv-pdf-${c.id}`}><Download className="size-3.5" /> PDF</Button>
                  <Button size="sm" variant="outline" onClick={() => dup.mutate(c.id)} aria-label="Duplicar" data-testid={`cv-duplicate-${c.id}`}><Copy className="size-3.5" /></Button>
                  <Button size="sm" variant="outline" onClick={() => confirm(`Excluir "${c.label}"?`) && del.mutate(c.id)} aria-label="Excluir" data-testid={`cv-delete-${c.id}`}><Trash2 className="size-3.5" /></Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
