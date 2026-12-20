import { BRAND } from "@/constants/products";

/** Empty editor like VS Code: only a faint watermark until a file (tab) is opened. */
export default function EmptyEditor() {
  return (
    <div className="grid h-full place-items-center" data-testid="empty-editor">
      <img src={BRAND.logo} alt="" aria-hidden className="pointer-events-none size-44 select-none opacity-[0.06] grayscale" />
    </div>
  );
}
