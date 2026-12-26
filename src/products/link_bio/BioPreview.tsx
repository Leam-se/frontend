import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { Copy, Globe, Instagram, Linkedin, Facebook, Youtube, MessageCircle, Send, AtSign, Music2, Pin, ShoppingBag } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { fieldCls } from "@/components/common/ui";
import { uid } from "@/hooks/useLocalStore";
import { youtubeId } from "@/lib/media";
import { formatMoney } from "@/shared/currency";
import { pixPayload } from "./pix";
import { safeUrl } from "@/lib/safeUrl";
import type { BioPage, CatalogItem } from "./store";

const ICONS: Record<string, typeof Globe> = {
  instagram: Instagram, whatsapp: MessageCircle, tiktok: Music2, youtube: Youtube, facebook: Facebook,
  linkedin: Linkedin, x: AtSign, telegram: Send, pinterest: Pin, site: Globe,
};

/** Public-page actions. Without them (owner's editor preview) nothing is recorded as a metric. */
export interface BioActions {
  click: (blockId: string) => void;
  lead: (l: { name: string; email: string; phone: string }) => Promise<void>;
  order: (o: { item_id: string; buyer: string; txid: string }) => Promise<void>;
}

export function BioPreview({ page, pro, actions, publicMode = false }: { page: BioPage; pro: boolean; actions?: BioActions; publicMode?: boolean }) {
  const t = page.theme;
  const [buy, setBuy] = useState<CatalogItem | null>(null);
  const bg = t.gradient ? `linear-gradient(160deg, ${t.bg1}, ${t.bg2})` : t.bg1;
  const btn = { background: t.button, color: t.buttonText };

  const click = (blockId: string, url: string) => {
    actions?.click(blockId);
    const safe = safeUrl(url);
    if (safe) window.open(safe, "_blank", "noopener");
  };

  return (
    <div className={publicMode
      ? "mx-auto min-h-dvh w-full max-w-none bg-black"
      : "mx-auto w-full max-w-[390px] shrink-0 rounded-[2.4rem] border-[6px] border-[#2A313B] bg-black p-1.5 shadow-[0_20px_60px_rgba(0,0,0,0.6)]"} data-testid="bio-preview">
      <div className={publicMode
        ? "min-h-dvh w-full px-5 pb-12 pt-10 sm:px-8"
        : "scroll-thin h-[580px] overflow-y-auto rounded-[1.9rem] px-5 pb-8 pt-10"} style={{ background: bg, color: t.text }}>
        <div className="flex flex-col items-center text-center">
          <div className="grid size-20 place-items-center overflow-hidden rounded-full border-2 text-2xl font-bold" style={{ borderColor: t.button }}>
            {page.avatar ? <img src={page.avatar} alt={`Foto de ${page.title}`} className="size-full object-cover" /> : page.title.slice(0, 1)}
          </div>
          <p className="mt-3 text-lg font-bold" data-testid="bio-preview-title">{page.title}</p>
          <p className="mt-1 text-xs opacity-80">{page.bio}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {page.socials.map((s) => {
              const I = ICONS[s.network] ?? Globe;
              return (
                <a key={s.id} href={safeUrl(s.url)} target="_blank" rel="noopener noreferrer" aria-label={s.network} className="grid size-8 place-items-center rounded-full transition-transform hover:scale-110" style={btn} title={s.network}>
                  <I className="size-4" />
                </a>
              );
            })}
          </div>
        </div>
        <div className="mt-5 space-y-2.5">
          {page.blocks.map((b) => {
            if (b.type === "youtube") {
              const id = youtubeId(b.url);
              return id ? (
                <iframe key={b.id} className="aspect-video w-full rounded-xl" src={`https://www.youtube.com/embed/${id}`} title={b.title} allowFullScreen />
              ) : null;
            }
            if (b.type === "image_button")
              return (
                <button key={b.id} onClick={() => click(b.id, b.url)} className="relative block w-full overflow-hidden rounded-xl transition-transform hover:scale-[1.02]" data-testid={`bio-preview-block-${b.id}`}>
                  {b.image ? <img src={b.image} alt="" className="h-28 w-full object-cover" /> : <div className="h-28 w-full" style={btn} />}
                  <span className="absolute inset-x-0 bottom-0 bg-black/55 px-3 py-1.5 text-left text-sm font-semibold text-white">{b.title}</span>
                </button>
              );
            if (b.type === "form") return <LeadForm key={b.id} title={b.title} btn={btn} onSubmit={(l) => (actions ? actions.lead(l).then(() => { toast.success("Obrigado! Seus dados foram enviados."); }).catch(() => toast.error("Não foi possível enviar")) : toast.info("Pré-visualização: teste o formulário pela página pública"))} />;
            return (
              <button key={b.id} onClick={() => click(b.id, b.url)} className="w-full rounded-xl px-4 py-3 text-sm font-semibold transition-transform hover:scale-[1.02]" style={btn} data-testid={`bio-preview-block-${b.id}`}>
                {b.title}
              </button>
            );
          })}
        </div>
        {pro && page.catalog.length > 0 && (
          <div className="mt-6">
            <p className="mb-2 flex items-center gap-1.5 text-sm font-bold"><ShoppingBag className="size-4" /> Catálogo</p>
            <div className="grid grid-cols-2 gap-2">
              {page.catalog.map((c) => (
                <div key={c.id} className="overflow-hidden rounded-xl bg-black/25">
                  {c.image ? <img src={c.image} alt="" className="h-24 w-full object-cover" /> : <div className="h-24 bg-black/30" />}
                  <div className="p-2">
                    <p className="truncate text-xs font-semibold">{c.title}</p>
                    <p className="text-xs opacity-80">{formatMoney(c.price_cents, "BRL")}</p>
                    <button onClick={() => setBuy(c)} className="mt-1.5 w-full rounded-lg py-1 text-xs font-bold" style={btn} data-testid={`bio-preview-buy-${c.id}`}>
                      Comprar via PIX
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        <p className="mt-8 text-center text-[10px] opacity-60">{page.domain || `xesma.com/${page.slug}`}</p>
      </div>
      <PixCheckout item={buy} page={page} onClose={() => setBuy(null)} actions={actions} />
    </div>
  );
}

function LeadForm({ title, btn, onSubmit }: { title: string; btn: React.CSSProperties; onSubmit: (l: { name: string; email: string; phone: string }) => void }) {
  const [v, setV] = useState({ name: "", email: "", phone: "" });
  const [sent, setSent] = useState(false);
  if (sent) return <p className="rounded-xl bg-black/25 p-3 text-center text-sm">Obrigado! Recebemos seus dados. ✅</p>;
  return (
    <form
      className="space-y-2 rounded-xl bg-black/25 p-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(v);
        setSent(true);
      }}
      data-testid="bio-preview-lead-form"
    >
      <p className="text-sm font-semibold">{title}</p>
      <input required placeholder="Nome" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} className="w-full rounded-lg bg-white/90 px-2.5 py-1.5 text-xs text-black" data-testid="bio-lead-name" />
      <input required type="email" placeholder="E-mail" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} className="w-full rounded-lg bg-white/90 px-2.5 py-1.5 text-xs text-black" data-testid="bio-lead-email" />
      <input placeholder="WhatsApp" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} className="w-full rounded-lg bg-white/90 px-2.5 py-1.5 text-xs text-black" data-testid="bio-lead-phone" />
      <button className="w-full rounded-lg py-1.5 text-xs font-bold" style={btn} data-testid="bio-lead-submit">Enviar</button>
    </form>
  );
}

function PixCheckout({ item, page, onClose, actions }: { item: CatalogItem | null; page: BioPage; onClose: () => void; actions?: BioActions }) {
  const [buyer, setBuyer] = useState("");
  const [txid] = useState(() => `XES${uid().toUpperCase()}`);
  const payload = item && page.pixKey ? pixPayload({ key: page.pixKey, name: page.pixName || page.title, city: page.pixCity || "SAO PAULO", amountCents: item.price_cents, txid }) : "";
  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm" data-testid="pix-checkout-dialog">
        <DialogHeader>
          <DialogTitle>Pagamento via PIX</DialogTitle>
        </DialogHeader>
        {item && (
          <div className="space-y-3">
            <p className="text-sm text-dim">{item.title} · <span className="font-semibold text-white">{formatMoney(item.price_cents, "BRL")}</span></p>
            {!page.pixKey ? (
              <p className="rounded-lg border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-200">Configure sua chave PIX em "Links & Catálogo" para receber pagamentos.</p>
            ) : (
              <>
                <div className="mx-auto w-fit rounded-xl bg-white p-3"><QRCodeSVG value={payload} size={180} data-testid="pix-qr" /></div>
                <div className="flex gap-2">
                  <input readOnly value={payload} className={`${fieldCls} font-mono text-xs`} data-testid="pix-copy-paste" />
                  <Button variant="outline" size="icon" onClick={() => { navigator.clipboard?.writeText(payload); toast.success("Código PIX copiado"); }} data-testid="pix-copy-button" aria-label="Copiar"><Copy className="size-4" /></Button>
                </div>
                <input placeholder="Seu nome" value={buyer} onChange={(e) => setBuyer(e.target.value)} className={fieldCls} data-testid="pix-buyer-name" />
                <Button
                  className="w-full"
                  onClick={async () => {
                    if (!actions) {
                      toast.info("Pré-visualização: pedidos são registrados pela página pública");
                      return onClose();
                    }
                    try {
                      await actions.order({ item_id: item.id, buyer, txid });
                      toast.success("Pedido registrado! O vendedor confirmará o recebimento do PIX.");
                      onClose();
                    } catch {
                      toast.error("Não foi possível registrar o pedido");
                    }
                  }}
                  data-testid="pix-confirm-button"
                >
                  Já paguei
                </Button>
                <p className="text-[11px] text-dim">Checkout simulado: o QR usa sua chave PIX real, mas a confirmação do recebimento é manual.</p>
              </>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
