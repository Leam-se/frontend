import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Crown } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

export function PageHeader({ title, subtitle, actions, icon }: { title: string; subtitle?: string; actions?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-start gap-3">
        {icon}
        <div>
          <h1 className="font-heading text-2xl font-semibold text-white sm:text-3xl" data-testid="page-title">{title}</h1>
          {subtitle && <p className="mt-1 max-w-2xl text-sm text-dim">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ children, className, ...rest }: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("rounded-xl border border-line bg-panel p-4 sm:p-5", className)} {...rest}>
      {children}
    </div>
  );
}

export function StatCard({ label, value, hint, color = "#10B981", testId }: { label: string; value: ReactNode; hint?: string; color?: string; testId?: string }) {
  return (
    <div className="group relative overflow-hidden rounded-xl border border-line bg-panel p-4 transition-[border-color,box-shadow] duration-300 hover:border-emerald/40 hover:shadow-[0_0_18px_rgba(16,185,129,0.12)]" data-testid={testId}>
      <span className="absolute inset-x-0 top-0 h-0.5" style={{ background: color }} />
      <p className="text-xs uppercase tracking-wider text-dim">{label}</p>
      <p className="mt-2 font-heading text-2xl font-semibold text-white">{value}</p>
      {hint && <p className="mt-1 text-xs text-dim">{hint}</p>}
    </div>
  );
}

export function ProBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/40 bg-amber-400/10 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-amber-300">
      <Crown className="size-3" /> PRO
    </span>
  );
}

/** Wraps a paid feature: shows content when unlocked, otherwise a PRO lock with upgrade link. */
export function ProGate({ unlocked, product, children, label }: { unlocked: boolean; product: string; children: ReactNode; label: string }) {
  if (unlocked) return <>{children}</>;
  return (
    <div className="relative overflow-hidden rounded-xl border border-dashed border-amber-400/30 bg-amber-400/[0.03] p-5" data-testid={`pro-gate-${label.toLowerCase().replace(/\s+/g, "-")}`}>
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <ProBadge />
            <span className="font-medium text-white">{label}</span>
          </div>
          <p className="mt-1 text-sm text-dim">Recurso disponível no plano pago.</p>
        </div>
        <Link to={`/app/${product}/assinatura`} className={buttonVariants({ size: "sm" })} data-testid="pro-gate-upgrade">
          Fazer upgrade
        </Link>
      </div>
    </div>
  );
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-line-2 px-6 py-10 text-center">
      <p className="font-medium text-white">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-dim">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export const fieldCls =
  "h-10 w-full rounded-lg border border-line-2 bg-page px-3 text-sm text-white placeholder:text-[#6E7681] transition-colors focus:border-cyan focus:outline-none";
