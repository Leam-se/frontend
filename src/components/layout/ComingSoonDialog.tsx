import { useState } from "react";
import { Clock, Hammer } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiPost } from "@/lib/api";
import { PRODUCTS, type ProductId } from "@/constants/products";
import { errorMessage } from "@/shared/SubscriptionContext";
import type { OkOut } from "@/shared/types";

export function ComingSoonDialog({ product, onClose, defaultEmail }: { product: ProductId | null; onClose: () => void; defaultEmail?: string }) {
  const [email, setEmail] = useState(defaultEmail ?? "");
  const [sending, setSending] = useState(false);
  const p = product ? PRODUCTS[product] : null;

  const join = async () => {
    if (!product) return;
    setSending(true);
    try {
      const r = await apiPost<OkOut>("/waitlist", { product, email });
      toast.success(`${r.message}: ${p?.name}`);
      onClose();
    } catch (e) {
      toast.error(errorMessage(e, "Informe um e-mail válido"));
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={!!product} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="border-line bg-elevated sm:max-w-md" data-testid="coming-soon-dialog">
        {p && (
          <>
            <div className="relative -mx-6 -mt-6 mb-2 overflow-hidden rounded-t-xl border-b border-line bg-gradient-to-br from-cyan/25 via-panel to-emerald/15 px-6 py-8">
              <div className="flex size-14 items-center justify-center rounded-2xl border border-line-2 bg-page/70" style={{ color: p.color }}>
                <p.icon className="size-7" />
              </div>
              <span className="absolute right-14 top-5 inline-flex items-center gap-1.5 rounded-full border border-line-2 bg-page/60 px-2.5 py-1 text-xs text-dim">
                <Hammer className="size-3" /> Em desenvolvimento
              </span>
            </div>
            <DialogHeader>
              <DialogTitle className="font-heading text-xl text-white" data-testid="coming-soon-title">
                {p.name} — Em breve
              </DialogTitle>
              <DialogDescription className="text-dim">
                Estamos finalizando este módulo. {p.pitch} Entre na lista de espera e avisaremos você primeiro.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                data-testid="waitlist-email-input"
              />
              <Button onClick={join} disabled={sending || !email} data-testid="waitlist-join-button">
                <Clock className="size-4" /> Entrar na lista
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
