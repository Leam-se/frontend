import { createContext, useContext, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiGet, apiPost, ApiError } from "@/lib/api";
import { PRODUCTS, type ProductId } from "@/constants/products";
import type { CheckoutOut, Interval, OkOut, PlanOut, Subscription, SubscriptionsOut } from "./types";

export type ProductStatus = "active" | "available" | "soon";

interface SubscriptionCtx {
  subs: Subscription[];
  history: SubscriptionsOut["history"];
  plans: PlanOut[];
  loaded: boolean;
  testModeEnabled: boolean;
  testModeLoading: boolean;
  testModeError: boolean;
  statusOf: (id: ProductId) => ProductStatus;
  planOf: (id: ProductId) => string | null;
  subOf: (id: ProductId) => Subscription | undefined;
  activateTest: (product: ProductId, plan_id: string, interval: Interval) => Promise<void>;
  checkout: (lookup_key: string) => Promise<void>;
  cancel: (product: ProductId) => Promise<void>;
  busy: boolean;
}

const Ctx = createContext<SubscriptionCtx | null>(null);

export function errorMessage(e: unknown, fallback = "Algo deu errado") {
  if (e instanceof ApiError) {
    const d = (e.body as { detail?: unknown } | null)?.detail;
    if (typeof d === "string") return d;
    if (Array.isArray(d)) {
      const messages = d.flatMap((item) => {
        if (typeof item !== "object" || item === null) return [];
        const issue = item as { loc?: unknown; msg?: unknown };
        if (typeof issue.msg !== "string") return [];
        const path = Array.isArray(issue.loc)
          ? issue.loc.filter((part) => part !== "body").join(".")
          : "";
        return [path ? `${path}: ${issue.msg}` : issue.msg];
      });
      if (messages.length) return messages.join("; ");
    }
    return `${fallback} (HTTP ${e.status})`;
  }
  return fallback;
}

export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const subsQ = useQuery({ queryKey: ["subscriptions"], queryFn: () => apiGet<SubscriptionsOut>("/subscriptions") });
  const testModeQ = useQuery({ queryKey: ["subscription-test-mode"], queryFn: () => apiGet<{ enabled: boolean }>("/subscriptions/test-mode") });
  const plansQ = useQuery({ queryKey: ["plans"], queryFn: () => apiGet<PlanOut[]>("/payments/plans"), staleTime: 600_000 });
  const subs = subsQ.isError ? [] : (subsQ.data?.items ?? []);

  const subOf = (id: ProductId) => subs.find((s) => s.product === id && s.status === "active");
  const statusOf = (id: ProductId): ProductStatus => {
    if (!PRODUCTS[id].ready) return "soon";
    if (id === "link_bio" || PRODUCTS[id].usageBased || PRODUCTS[id].included || subOf(id)) return "active";
    return "available";
  };
  const planOf = (id: ProductId) => subOf(id)?.plan_id ?? (id === "link_bio" ? "free" : null);

  const activateM = useMutation({
    mutationFn: (b: { product: ProductId; plan_id: string; interval: Interval }) => apiPost<OkOut>("/subscriptions/activate", b),
    onSuccess: (r) => {
      toast.success(r.message);
      qc.invalidateQueries({ queryKey: ["subscriptions"] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const cancelM = useMutation({
    mutationFn: (product: ProductId) => apiPost<OkOut>("/subscriptions/cancel", { product }),
    onSuccess: (r) => {
      toast.success(r.message);
      qc.invalidateQueries({ queryKey: ["subscriptions"] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const checkoutM = useMutation({
    mutationFn: (lookup_key: string) =>
      apiPost<CheckoutOut>("/payments/checkout", { lookup_key, origin_url: window.location.origin }),
    onSuccess: (r) => {
      window.location.href = r.checkout_url;
    },
    onError: (e) => toast.error(errorMessage(e, "Não foi possível abrir o checkout")),
  });

  const value: SubscriptionCtx = {
    subs,
    history: subsQ.data?.history ?? [],
    plans: plansQ.data ?? [],
    loaded: subsQ.isSuccess,
    testModeEnabled: testModeQ.data?.enabled ?? false,
    testModeLoading: testModeQ.isPending,
    testModeError: testModeQ.isError,
    statusOf,
    planOf,
    subOf,
    activateTest: async (product, plan_id, interval) => {
      await activateM.mutateAsync({ product, plan_id, interval });
    },
    checkout: async (k) => {
      await checkoutM.mutateAsync(k);
    },
    cancel: async (p) => {
      await cancelM.mutateAsync(p);
    },
    busy: activateM.isPending || checkoutM.isPending || cancelM.isPending,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSubscriptions() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useSubscriptions outside SubscriptionProvider");
  return c;
}
