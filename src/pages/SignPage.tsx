import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, FileSignature, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/common/ui";
import { apiGet, apiPost, ApiError } from "@/lib/api";
import { errorMessage } from "@/shared/SubscriptionContext";
import { BRAND } from "@/constants/products";
import { PdfPages } from "@/products/assinatura_docs/PdfPages";
import { SignaturePad } from "@/products/assinatura_docs/SignaturePad";
import type { Placement, PublicSignView } from "@/products/assinatura_docs/api";

/** A signer's personal link (/assinar/:token): no login, signs only their own part of the document. */
export default function SignPage() {
  const { token = "" } = useParams();
  const qc = useQueryClient();
  const base = `/public/sign/${token}`;
  const q = useQuery({ queryKey: ["public-sign", token], queryFn: () => apiGet<PublicSignView>(base), retry: false });
  const [padOpen, setPadOpen] = useState(false);
  const [png, setPng] = useState<string | null>(null);
  const [placement, setPlacement] = useState<Placement | null>(null);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<PublicSignView | null>(null);

  const confirm = async () => {
    if (!png || !placement) return;
    setBusy(true);
    try {
      const r = await apiPost<PublicSignView>(base, { image: png, placement, agree } as never);
      setDone(r);
      qc.removeQueries({ queryKey: ["public-sign", token] });
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const shell = (children: React.ReactNode) => (
    <main className="min-h-dvh bg-black px-4 py-8 text-white">
      <div className="mx-auto max-w-3xl space-y-4">
        <Link to="/" className="font-heading text-lg tracking-wide text-cyan" data-testid="sign-brand">{BRAND.name}</Link>
        {children}
      </div>
    </main>
  );

  if (done) {
    return shell(
      <Panel className="space-y-3 text-center" data-testid="sign-done">
        <CheckCircle2 className="mx-auto size-10 text-emerald" />
        <h1 className="font-heading text-2xl">Assinatura registrada</h1>
        <p className="text-sm text-dim">
          Obrigado, {done.me.name}. Sua assinatura foi incorporada ao documento <strong className="text-white">{done.title}</strong>.
          {done.completed ? " Todos assinaram: o documento foi concluído." : " Os demais signatários ainda vão assinar."}
        </p>
        <p className="text-xs text-dim">Protocolo {done.protocol}</p>
        <Link to={`/verificar/${done.protocol}`} data-testid="sign-done-verify" className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line px-3 text-sm font-medium text-white hover:bg-white/5"><ShieldCheck className="size-4" /> Verificar documento</Link>
      </Panel>,
    );
  }

  if (q.isLoading) return shell(<div className="h-96 animate-pulse rounded-xl bg-panel" data-testid="sign-loading" />);
  if (q.error || !q.data) {
    const msg = q.error instanceof ApiError ? errorMessage(q.error) : "Link de assinatura inválido";
    return shell(
      <Panel className="text-center" data-testid="sign-invalid">
        <h1 className="font-heading text-xl">Link indisponível</h1>
        <p className="mt-2 text-sm text-dim">{msg}. Se você já assinou, este link não funciona mais. Peça um novo convite a quem enviou o documento.</p>
      </Panel>,
    );
  }

  const d = q.data;
  const blocked = d.stage !== "aguardando" || d.me.signed;
  return shell(
    <>
      <Panel className="space-y-2" data-testid="sign-header">
        <div className="flex items-center gap-2 text-xs text-dim"><FileSignature className="size-4 text-[#2DD4BF]" /> Assinatura eletrônica · Protocolo {d.protocol}</div>
        <h1 className="font-heading text-2xl" data-testid="sign-title">{d.title}</h1>
        <p className="text-sm text-dim">Você está assinando como <strong className="text-white" data-testid="sign-me">{d.me.name}</strong> ({d.me.email}).
          {d.expires_at && ` Válido até ${new Date(d.expires_at).toLocaleDateString()}.`}</p>
        <ul className="flex flex-wrap gap-2 text-xs">
          {d.signers.map((s, i) => (
            <li key={i} className={s.signed ? "rounded bg-emerald/15 px-2 py-0.5 text-emerald" : "rounded bg-line px-2 py-0.5 text-dim"}>{s.name}{s.signed ? " ✓" : ""}</li>
          ))}
        </ul>
      </Panel>
      {blocked && (
        <Panel className="text-sm text-amber-200" data-testid="sign-blocked">
          {d.stage === "expirado" ? "Este documento expirou e não pode mais ser assinado." : d.me.signed ? "Você já assinou este documento." : "Este documento não está aguardando assinatura."}
        </Panel>
      )}
      <PdfPages base={base} version={d.signers.filter((s) => s.signed).length.toString()} signature={png ?? undefined} onPlace={setPlacement} />
      {!blocked && (png ? (
        <Panel className="space-y-3">
          <label className="flex items-start gap-2 text-sm text-[#CCCCCC]">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1" data-testid="sign-agree" />
            Eu, {d.me.name}, li e concordo com o conteúdo deste documento e reconheço esta assinatura eletrônica como minha.
          </label>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={() => { setPng(null); setAgree(false); }} data-testid="sign-redo">Refazer</Button>
            <Button disabled={!agree || busy} onClick={confirm} data-testid="sign-confirm">{busy ? "Incorporando…" : "Confirmar assinatura"}</Button>
          </div>
        </Panel>
      ) : (
        <div className="flex justify-end">
          <Button onClick={() => setPadOpen(true)} data-testid="sign-start"><FileSignature className="size-4" /> Assinar</Button>
        </div>
      ))}
      <SignaturePad open={padOpen} name={d.me.name} onCancel={() => setPadOpen(false)} onDone={(p) => { setPng(p); setPadOpen(false); }} />
    </>,
  );
}
