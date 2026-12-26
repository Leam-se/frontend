import { BRAND } from "@/constants/products";

/** Empty editor: the large xesma logo, centred and clean, until a module (tab) is opened. */
export default function EmptyEditor() {
  return (
    <div className="grid h-full min-h-[60vh] place-items-center" data-testid="empty-editor">
      <div className="flex flex-col items-center gap-5 text-center">
        <img src={BRAND.logo} alt="xesma" className="pointer-events-none size-40 select-none object-contain mix-blend-screen drop-shadow-[0_0_35px_rgba(34,211,238,0.35)] sm:size-56" fetchPriority="high" data-testid="empty-editor-logo" />
        <p className="text-sm text-dim">Abra um módulo no painel ao lado para começar.</p>
      </div>
    </div>
  );
}
