import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { fieldCls } from "@/components/common/ui";
import { cn } from "@/lib/utils";

/** Draw or type a signature; both produce a transparent PNG data URL that gets embedded in the PDF. */
export function SignaturePad({ open, name, onCancel, onDone }: { open: boolean; name: string; onCancel: () => void; onDone: (png: string) => void }) {
  const [mode, setMode] = useState<"draw" | "type">("draw");
  const [typed, setTyped] = useState(name);
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [hasInk, setHasInk] = useState(false);

  useEffect(() => {
    setTyped(name);
    setHasInk(false);
  }, [name, open]);

  const ctx = () => canvas.current?.getContext("2d") ?? null;
  const pos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * e.currentTarget.width, y: ((e.clientY - r.top) / r.height) * e.currentTarget.height };
  };

  const typedPng = () => {
    const c = document.createElement("canvas");
    c.width = 900;
    c.height = 240;
    const g = c.getContext("2d")!;
    g.fillStyle = "#0B1F4D";
    g.font = "italic 110px 'Brush Script MT', 'Segoe Script', 'Lucida Handwriting', cursive";
    g.textBaseline = "middle";
    g.fillText(typed.trim(), 30, 125, 840);
    return c.toDataURL("image/png");
  };

  const confirm = () => {
    if (mode === "draw" && (!canvas.current || !hasInk)) return;
    onDone(mode === "draw" ? canvas.current!.toDataURL("image/png") : typedPng());
  };
  const ok = mode === "draw" ? hasInk : typed.trim().length >= 2;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onCancel()}>
      <DialogContent className="border-line bg-panel sm:max-w-lg" data-testid="signature-dialog">
        <DialogHeader><DialogTitle className="text-white">Assinatura de {name}</DialogTitle></DialogHeader>
        <div className="flex gap-2">
          {(["draw", "type"] as const).map((m) => (
            <button key={m} onClick={() => { setMode(m); setHasInk(false); }} className={cn("rounded-md border px-3 py-1.5 text-sm", mode === m ? "border-cyan text-white" : "border-line-2 text-dim")} data-testid={`signature-mode-${m}`}>
              {m === "draw" ? "Desenhar" : "Digitar"}
            </button>
          ))}
        </div>
        {mode === "draw" ? (
          <div>
            <canvas
              ref={canvas}
              width={900}
              height={260}
              className="h-40 w-full touch-none rounded-lg border border-line-2 bg-white"
              onPointerDown={(e) => {
                drawing.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                const g = ctx()!, p = pos(e);
                g.lineWidth = 5;
                g.lineCap = "round";
                g.strokeStyle = "#0B1F4D";
                g.beginPath();
                g.moveTo(p.x, p.y);
              }}
              onPointerMove={(e) => {
                if (!drawing.current) return;
                const g = ctx()!, p = pos(e);
                g.lineTo(p.x, p.y);
                g.stroke();
                setHasInk(true);
              }}
              onPointerUp={() => (drawing.current = false)}
              data-testid="signature-canvas"
            />
            <button className="mt-1 text-xs text-dim hover:text-white" onClick={() => { ctx()?.clearRect(0, 0, 900, 260); setHasInk(false); }} data-testid="signature-clear">Limpar</button>
          </div>
        ) : (
          <div className="space-y-2">
            <input className={fieldCls} value={typed} onChange={(e) => setTyped(e.target.value)} data-testid="signature-typed-input" />
            <p className="rounded-lg bg-white px-4 py-3 text-4xl text-[#0B1F4D]" style={{ fontFamily: "'Brush Script MT', 'Segoe Script', cursive", fontStyle: "italic" }}>{typed || " "}</p>
          </div>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onCancel}>Cancelar</Button>
          <Button disabled={!ok} onClick={confirm} data-testid="signature-next">Posicionar no documento</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
