import { useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface KanbanColumn { id: string; title: string; color: string }
export interface KanbanItem { id: string; column: string }

/** Generic board: HTML5 drag & drop on desktop, arrow buttons for touch devices. */
export function Kanban<T extends KanbanItem>({
  columns, items, onMove, renderCard, testId = "kanban",
}: {
  columns: KanbanColumn[];
  items: T[];
  onMove: (id: string, to: string) => void;
  renderCard: (item: T) => ReactNode;
  testId?: string;
}) {
  const [over, setOver] = useState<string | null>(null);
  const idx = (c: string) => columns.findIndex((x) => x.id === c);
  return (
    <div className="scroll-thin -mx-4 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0" data-testid={testId}>
      <div className="flex min-w-max gap-3 lg:grid lg:min-w-0" style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}>
        {columns.map((col) => {
          const colItems = items.filter((i) => i.column === col.id);
          return (
            <div
              key={col.id}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(col.id);
              }}
              onDragLeave={() => setOver((o) => (o === col.id ? null : o))}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/plain");
                if (id) onMove(id, col.id);
                setOver(null);
              }}
              className={cn(
                "flex w-[78vw] max-w-[290px] shrink-0 flex-col rounded-xl border border-line bg-alt p-2.5 transition-[border-color,background-color] duration-200 sm:w-[270px] lg:w-auto lg:max-w-none",
                over === col.id && "border-cyan/70 bg-cyan/5",
              )}
              data-testid={`${testId}-column-${col.id}`}
            >
              <div className="mb-2.5 flex items-center justify-between px-1.5 pt-1">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <span className="size-2 rounded-full" style={{ background: col.color }} />
                  {col.title}
                </div>
                <span className="rounded-md bg-line px-1.5 text-xs text-dim">{colItems.length}</span>
              </div>
              <div className="flex min-h-24 flex-1 flex-col gap-2">
                {colItems.map((item) => {
                  const i = idx(item.column);
                  return (
                    <div
                      key={item.id}
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData("text/plain", item.id)}
                      className="group cursor-grab rounded-lg border border-line bg-panel p-3 transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-emerald/40 hover:shadow-[0_6px_18px_rgba(0,0,0,0.35)] active:cursor-grabbing"
                      data-testid={`${testId}-card-${item.id}`}
                    >
                      {renderCard(item)}
                      <div className="mt-2 flex justify-end gap-1">
                        <button
                          disabled={i <= 0}
                          onClick={() => onMove(item.id, columns[i - 1].id)}
                          className="rounded-md border border-line p-1 text-dim transition-colors hover:border-cyan hover:text-white disabled:opacity-30"
                          aria-label="Mover para etapa anterior"
                          data-testid={`${testId}-move-left-${item.id}`}
                        >
                          <ArrowLeft className="size-3.5" />
                        </button>
                        <button
                          disabled={i >= columns.length - 1}
                          onClick={() => onMove(item.id, columns[i + 1].id)}
                          className="rounded-md border border-line p-1 text-dim transition-colors hover:border-cyan hover:text-white disabled:opacity-30"
                          aria-label="Mover para próxima etapa"
                          data-testid={`${testId}-move-right-${item.id}`}
                        >
                          <ArrowRight className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
                {colItems.length === 0 && <p className="px-2 py-6 text-center text-xs text-[#6E7681]">Arraste cards para cá</p>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
