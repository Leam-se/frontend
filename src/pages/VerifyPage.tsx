import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, FileUp, ShieldAlert, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel, fieldCls } from "@/components/common/ui";
import { apiGet, ApiError } from "@/lib/api";
import { errorMessage } from "@/shared/SubscriptionContext";
import { BRAND } from "@/constants/products";
import type { VerifyResult } from "@/products/assinatura_docs/api";

const STATUS: Record<string, string> = { assinado: "Assinado por todos", aguardando: "Aguardando assinaturas", expirado: "Expirado", rascunho: "Rascunho" };

async function fileSha256(f: File) {
  const buf = await crypto.subtle.digest("SHA-256", await f.arrayBuffer());
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Public page (/verificar/:protocol): anyone confirms a signed PDF is authentic by protocol + file fingerprint. */
export default function VerifyPage() {
  const { protocol = "" } = useParams();
  const nav = useNavigate();
  const [input, setInput] = useState(protocol);
  const [match, setMatch] = useState<null | { ok: boolean; name: string }>(null);
  const q = useQuery({
    queryKey: ["verify", protocol],
    queryFn: () => apiGet<VerifyResult>(`/public/verify/${encodeURIComponent(protocol)}`),
    enabled: !!protocol, retry: false,
  });
  const r = q.data;

  const check = async (f: File | undefined) => {
    if (!f || !r) return;
    const h = await fileSha256(f);
    setMatch({ ok: !!r.hash && h === r.hash, name: f.name });
  };

  return (
    <main className="min-h-dvh bg-black px-4 py-8 text-white">
      <div className="mx-auto max-w-2xl space-y-4">
        <Link to="/" className="font-heading text-lg tracking-wide text-cyan">{BRAND.name}</Link>
        <Panel className="space-y-3">
          <h1 className="flex items-center gap-2 font-heading text-2xl"><ShieldCheck className="size-6 text-cyan" /> Verificar documento assinado</h1>
          <p className="text-sm text-dim">Digite o protocolo impresso na página de certificado do PDF (ex.: XES-2026-1A2B3C4D).</p>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setMatch(null); nav(`/verificar/${input.trim().toUpperCase()}`); }}>
            <input className={fieldCls} value={input} onChange={(e) => setInput(e.target.value)} placeholder="XES-AAAA-XXXXXXXX" required data-testid="verify-input" />
            <Button type="submit" data-testid="verify-submit">Verificar</Button>
          </form>
        </Panel>

        {q.isLoading && <div className="h-40 animate-pulse rounded-xl bg-panel" />}
        {q.error && (
          <Panel className="flex items-start gap-2 text-sm text-red-300" data-testid="verify-not-found">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" /> {q.error instanceof ApiError ? errorMessage(q.error) : "Não foi possível verificar"}
          </Panel>
        )}
        {r && (
          <Panel className="space-y-3" data-testid="verify-result">
            <div className="flex flex-wrap items-center gap-2">
              <span className={r.status === "assinado" ? "rounded bg-emerald/15 px-2 py-0.5 text-sm text-emerald" : "rounded bg-amber-400/15 px-2 py-0.5 text-sm text-amber-200"} data-testid="verify-status">{STATUS[r.status] ?? r.status}</span>
              <span className="text-xs text-dim">Protocolo {r.protocol}</span>
            </div>
            <p className="text-lg font-medium" data-testid="verify-title">{r.title}</p>
            {r.completed_at && <p className="text-sm text-dim">Concluído em {new Date(r.completed_at).toLocaleString()}</p>}
            <ul className="space-y-1 text-sm">
              {r.signers.map((s, i) => (
                <li key={i} className="flex justify-between rounded-lg border border-line px-3 py-2">
                  <span>{s.name}</span>
                  <span className={s.signed_at ? "text-xs text-emerald" : "text-xs text-dim"}>{s.signed_at ? `Assinou em ${new Date(s.signed_at).toLocaleString()}` : "Pendente"}</span>
                </li>
              ))}
            </ul>
            {r.hash && (
              <>
                <p className="break-all font-mono text-xs text-dim" data-testid="verify-hash">SHA-256 do PDF final: {r.hash}</p>
                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-line-2 px-3 py-3 text-sm text-dim hover:border-cyan">
                  <FileUp className="size-4" /> Confira se o seu PDF é o original: selecione o arquivo (ele não sai do seu aparelho)
                  <input type="file" accept="application/pdf" className="hidden" onChange={(e) => check(e.target.files?.[0])} data-testid="verify-file" />
                </label>
                {match && (match.ok ? (
                  <p className="flex items-center gap-2 text-sm text-emerald" data-testid="verify-match-ok"><CheckCircle2 className="size-4" /> {match.name} é idêntico ao documento assinado registrado.</p>
                ) : (
                  <p className="flex items-center gap-2 text-sm text-red-300" data-testid="verify-match-fail"><ShieldAlert className="size-4" /> {match.name} NÃO corresponde ao documento registrado: ele foi alterado ou é outro arquivo.</p>
                ))}
              </>
            )}
          </Panel>
        )}
      </div>
    </main>
  );
}
