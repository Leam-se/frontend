import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiBlob, apiGet } from "@/lib/api";
import type { Placement } from "./api";

/** Real rendered PDF pages from the server (`base` = /docs/{id} or /public/sign/{token}); when `signature` is set, the user drags it to its exact position. */
export function PdfPages({ base, version, signature, onPlace }: { base: string; version: string; signature?: string; onPlace?: (p: Placement) => void }) {
  const [page, setPage] = useState(0);
  const pages = useQuery({ queryKey: ["doc-pages", base, version], queryFn: () => apiGet<{ count: number }>(`${base}/pages`) });
  const img = useQuery({
    queryKey: ["doc-page", base, version, page],
    queryFn: async () => URL.createObjectURL(await apiBlob(`${base}/page/${page}`)),
    staleTime: Infinity,
  });
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0.55, y: 0.78, w: 0.32, h: 0.09 });
  const drag = useRef<{ dx: number; dy: number } | null>(null);
  const count = pages.data?.count ?? 1;

  useEffect(() => {
    if (signature && onPlace) onPlace({ page, ...pos });
  }, [signature, page, pos, onPlace]);

  const move = (clientX: number, clientY: number) => {
    const r = box.current!.getBoundingClientRect();
    const x = Math.min(Math.max((clientX - r.left) / r.width - (drag.current?.dx ?? pos.w / 2), 0), 1 - pos.w);
    const y = Math.min(Math.max((clientY - r.top) / r.height - (drag.current?.dy ?? pos.h / 2), 0), 1 - pos.h);
    setPos((p) => ({ ...p, x, y }));
  };

  return (
    <div className="space-y-2" data-testid="pdf-pages">
      <div className="flex items-center justify-between text-xs text-dim">
        <span>Página {page + 1} de {count}{signature && " · arraste a assinatura ou toque onde ela deve ficar"}</span>
        <div className="flex gap-1">
          <Button size="icon" variant="outline" className="size-7" disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="Página anterior" data-testid="pdf-prev"><ChevronLeft className="size-4" /></Button>
          <Button size="icon" variant="outline" className="size-7" disabled={page >= count - 1} onClick={() => setPage(page + 1)} aria-label="Próxima página" data-testid="pdf-next"><ChevronRight className="size-4" /></Button>
        </div>
      </div>
      <div
        ref={box}
        className="relative mx-auto w-full max-w-[640px] select-none overflow-hidden rounded-md bg-white shadow-xl"
        onPointerDown={(e) => signature && !drag.current && move(e.clientX, e.clientY)}
        data-testid="pdf-page-surface"
      >
        {img.data ? <img src={img.data} alt={`Página ${page + 1} do documento`} className="block w-full" draggable={false} /> : <div className="aspect-[1/1.414] animate-pulse bg-[#EEE]" />}
        {signature && (
          <div
            className="absolute cursor-move border-2 border-dashed border-cyan bg-cyan/10"
            style={{ left: `${pos.x * 100}%`, top: `${pos.y * 100}%`, width: `${pos.w * 100}%`, height: `${pos.h * 100}%`, touchAction: "none" }}
            onPointerDown={(e) => {
              e.stopPropagation();
              const r = box.current!.getBoundingClientRect();
              drag.current = { dx: (e.clientX - r.left) / r.width - pos.x, dy: (e.clientY - r.top) / r.height - pos.y };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => drag.current && move(e.clientX, e.clientY)}
            onPointerUp={() => (drag.current = null)}
            data-testid="signature-placement"
          >
            <img src={signature} alt="Sua assinatura" className="size-full object-contain" draggable={false} />
          </div>
        )}
      </div>
    </div>
  );
}
