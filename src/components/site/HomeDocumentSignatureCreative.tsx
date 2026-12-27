import { ArrowUpRight, Check, Clock3, FileSignature, FileText, PenLine, Plus } from "lucide-react";
import { Link } from "react-router-dom";

const COLUMNS = [
  { title: "Rascunho", count: "02", color: "bg-slate-400", card: "Contrato de prestação", meta: "Editado há 12 min" },
  { title: "Aguardando assinatura", count: "03", color: "bg-amber-400", card: "Acordo de confidencialidade", meta: "Enviado para Mariana" },
  { title: "Assinado", count: "08", color: "bg-emerald-400", card: "Recibo de serviço", meta: "Concluído hoje" },
  { title: "Expirado", count: "01", color: "bg-rose-400", card: "Proposta comercial", meta: "Encerrou em 24/12" },
] as const;

export function HomeDocumentSignatureCreative() {
  return (
    <section
      className="relative isolate w-full overflow-hidden border-y border-white/10 bg-[#070A0D] px-4 py-20 sm:px-6 sm:py-28 lg:px-8"
      aria-labelledby="home-document-signature-title"
    >
      <div aria-hidden className="pointer-events-none absolute -left-40 top-1/3 size-[30rem] rounded-full bg-[#2DD4BF]/[0.08] blur-[120px]" />
      <div className="relative mx-auto grid w-full max-w-7xl items-center gap-12 lg:grid-cols-[0.82fr_1.18fr] lg:gap-16">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[#2DD4BF]/25 bg-[#2DD4BF]/[0.08] px-3 py-1.5 text-xs text-[#71E2D2]">
            <FileSignature className="size-3.5" /> Assinatura de Documentos
          </div>
          <h2 id="home-document-signature-title" className="mt-6 max-w-xl text-3xl font-extralight leading-tight tracking-tight sm:text-5xl">
            Documentos organizados do envio à assinatura.
          </h2>
          <p className="mt-5 max-w-xl text-base font-light leading-relaxed text-[#9A9A9A]">
            Crie ou envie um documento, adicione os signatários e acompanhe cada etapa em um painel próprio.
          </p>

          <ul className="mt-8 space-y-4 text-sm text-[#C4CDD1]">
            <li className="flex items-center gap-3"><FileText className="size-4 text-[#2DD4BF]" /> Envie PDFs e organize seus documentos</li>
            <li className="flex items-center gap-3"><PenLine className="size-4 text-[#2DD4BF]" /> Colete assinaturas desenhadas ou digitadas</li>
            <li className="flex items-center gap-3"><Clock3 className="size-4 text-[#2DD4BF]" /> Acompanhe rascunhos, pendências e conclusões</li>
          </ul>

          <Link
            to="/recursos#assinatura_docs"
            className="mt-9 inline-flex items-center gap-2 rounded-full bg-[#2DD4BF] px-6 py-3 text-sm font-medium text-[#06201C] transition-colors hover:bg-[#78E8DA]"
          >
            Conhecer o módulo <ArrowUpRight className="size-4" />
          </Link>
        </div>

        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0D1318] shadow-[0_30px_100px_rgba(45,212,191,0.1)]">
          <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3 sm:px-5">
            <span className="size-2.5 rounded-full bg-[#F87171]" />
            <span className="size-2.5 rounded-full bg-[#FBBF24]" />
            <span className="size-2.5 rounded-full bg-[#34D399]" />
            <span className="ml-2 truncate text-xs text-[#8A969D]">Xesma · Assinatura de Documentos</span>
            <span className="ml-auto hidden items-center gap-1.5 rounded-lg bg-[#0BBF8A] px-3 py-2 text-xs font-medium text-[#04150F] sm:inline-flex">
              <Plus className="size-3.5" /> Novo documento
            </span>
          </div>

          <div className="border-b border-white/[0.06] bg-[#10161B] px-4 py-4 sm:px-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-lg font-medium text-white sm:text-xl">Seus documentos</p>
                <p className="mt-1 text-xs text-[#7E8A91]">Acompanhe cada documento até a conclusão.</p>
              </div>
              <span className="shrink-0 rounded-full border border-white/10 px-3 py-1.5 text-[10px] text-[#9BA6AC] sm:text-xs">Este mês · 14</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 p-3 sm:grid-cols-4 sm:gap-3 sm:p-5">
            {COLUMNS.map((column) => (
              <div key={column.title} className="min-h-32 rounded-xl border border-white/[0.08] bg-[#11171C] p-2.5 sm:min-h-40 sm:p-3">
                <div className="flex items-start justify-between gap-1">
                  <p className="flex items-center gap-1.5 text-[10px] font-medium leading-tight text-[#D5DADD] sm:text-xs">
                    <span className={`size-1.5 shrink-0 rounded-full ${column.color}`} />
                    {column.title}
                  </p>
                  <span className="rounded-full bg-white/[0.06] px-1.5 py-0.5 text-[9px] text-[#A7B0B5]">{column.count}</span>
                </div>
                <div className="mt-3 rounded-lg border border-white/[0.07] bg-[#171E24] p-2 sm:mt-4 sm:p-2.5">
                  <div className="flex size-6 items-center justify-center rounded-md bg-[#2DD4BF]/10 text-[#55D9C9]">
                    <FileText className="size-3.5" />
                  </div>
                  <p className="mt-2 line-clamp-2 text-[10px] font-medium leading-snug text-[#E2E7E9] sm:text-xs">{column.card}</p>
                  <p className="mt-1.5 line-clamp-1 text-[9px] text-[#7E8A91]">{column.meta}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mx-3 mb-3 flex flex-col gap-3 rounded-xl border border-[#2DD4BF]/15 bg-gradient-to-r from-[#2DD4BF]/[0.09] to-transparent p-3 sm:mx-5 sm:mb-5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
            <div className="flex items-center gap-3">
              <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#2DD4BF]/10 text-[#70E2D3]">
                <PenLine className="size-4" />
              </div>
              <div>
                <p className="text-xs font-medium text-white sm:text-sm">Fluxo simples para cada signatário</p>
                <p className="mt-1 text-[10px] text-[#929EA4] sm:text-xs">Envie, acompanhe e conclua em um só lugar.</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[10px] text-[#71E2D2] sm:text-xs">
              <Check className="size-3.5" /> Status atualizado
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
