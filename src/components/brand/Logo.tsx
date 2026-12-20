import { BRAND } from "@/constants/products";
import { cn } from "@/lib/utils";

export function Logo({ size = 32, withText = true, className }: { size?: number; withText?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)} data-testid="brand-logo">
      <img src={BRAND.logo} alt="xesma" width={size} height={size} className="rounded-md bg-white/95 p-0.5" style={{ width: size, height: size }} />
      {withText && (
        <span className="font-heading text-lg font-semibold tracking-tight text-white">
          xesma<span className="text-dim">.com</span>
        </span>
      )}
    </span>
  );
}
