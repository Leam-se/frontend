import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiPost, apiUpload, ApiError } from "@/lib/api";
import type { ApiDoc } from "./api";
import { TEMPLATES, useDocsStore, type SignDoc } from "./store";

const FLAG = "xesma:docs-imported";

const isUntouchedSample = (d: SignDoc) => d.title === "Contrato de exemplo" && d.content === TEMPLATES[0].content && !d.fileData;

async function dataUrlToFile(url: string, name: string) {
  const blob = await (await fetch(url)).blob();
  return new File([blob], name || "documento.pdf", { type: blob.type || "application/pdf" });
}

/** Moves documents saved in this browser (before server storage) into the account, once. */
export function useLegacyDocsImport(enabled: boolean) {
  const [store] = useDocsStore();
  const qc = useQueryClient();
  const ran = useRef(false);
  useEffect(() => {
    if (!enabled || ran.current || localStorage.getItem(FLAG) === "1") return;
    ran.current = true;
    const legacy = (store.docs ?? []).filter((d) => d.title.trim() && !isUntouchedSample(d)).slice(0, 30);
    if (!legacy.length) { localStorage.setItem(FLAG, "1"); return; }
    void (async () => {
      try {
        const created = await apiPost<ApiDoc[]>("/docs/import-legacy", legacy.map((d) => ({
          title: d.title.slice(0, 160), content: d.content ?? "",
          signers: d.signers.map((s) => ({ id: s.id, name: s.name, email: s.email, doc_id: s.docId })),
        })) as never);
        for (let i = 0; i < created.length; i++) {
          const src = legacy[i];
          if (!src.fileData?.startsWith("data:application/pdf")) continue;
          const form = new FormData();
          form.append("file", await dataUrlToFile(src.fileData, src.fileName));
          await apiUpload(`/docs/${created[i].id}/file`, form).catch(() => undefined);
        }
        localStorage.setItem(FLAG, "1");
        toast.success(`${created.length} documento(s) antigo(s) importado(s) para Meus Documentos`);
        qc.invalidateQueries({ queryKey: ["docs"] });
      } catch (e) {
        if (e instanceof ApiError && e.status === 409) localStorage.setItem(FLAG, "1");
      }
    })();
  }, [enabled, store.docs, qc]);
}
