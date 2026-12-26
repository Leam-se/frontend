import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiDelete, apiGet, apiPut, ApiError } from "@/lib/api";
import { errorMessage } from "@/shared/SubscriptionContext";
import { useBioStore, type BioLead, type BioOrder, type BioPage } from "./store";

export interface BioState { pages: BioPage[]; leads: BioLead[]; orders: BioOrder[] }

/** Content without server-owned metrics — what we compare to decide whether to save. */
const contentKey = (p: BioPage) => JSON.stringify({ ...p, views: 0, blocks: p.blocks.map((b) => ({ ...b, clicks: 0 })) });

const MIGRATED_KEY = "xesma:bio-migrated";

export const publicUrl = (slug: string) => `${window.location.origin}/p/${slug}`;

/**
 * Keeps the Link na Bio editor (local cache) in sync with the server, which owns the pages,
 * visitor metrics, leads and orders. First run migrates pages created before server storage.
 */
export function useBioSync() {
  const [store, setStore] = useBioStore();
  const qc = useQueryClient();
  const synced = useRef<Map<string, string> | null>(null);
  const [initTick, setInitTick] = useState(0);
  const q = useQuery({ queryKey: ["bio-state"], queryFn: () => apiGet<BioState>("/bio/state"), refetchInterval: 30_000 });

  // Server → local (metrics, leads, orders; pages on first load)
  useEffect(() => {
    if (!q.data) return;
    const server = q.data;
    if (synced.current === null) {
      synced.current = new Map(server.pages.map((p) => [p.id, contentKey(p)]));
      // One-time migration per browser: pages created before server storage are kept and uploaded.
      const migrate = localStorage.getItem(MIGRATED_KEY) !== "1";
      localStorage.setItem(MIGRATED_KEY, "1");
      setStore((s) => {
        const ids = new Set(server.pages.map((p) => p.id));
        const localOnly = migrate ? s.pages.filter((p) => !ids.has(p.id)) : [];
        const pages = [...server.pages, ...localOnly];
        if (pages.length === 0) return { ...s, leads: server.leads, orders: server.orders };
        return { ...s, pages, leads: server.leads, orders: server.orders,
          activeId: pages.some((p) => p.id === s.activeId) ? s.activeId : pages[0].id };
      });
      setInitTick((n) => n + 1); // run the save pass once even if pages didn't change
      return;
    }
    const byId = new Map(server.pages.map((p) => [p.id, p]));
    setStore((s) => ({
      ...s, leads: server.leads, orders: server.orders,
      pages: s.pages.map((p) => {
        const sp = byId.get(p.id);
        if (!sp) return p;
        const clicks = new Map(sp.blocks.map((b) => [b.id, b.clicks]));
        return { ...p, views: sp.views, slug: sp.slug, blocks: p.blocks.map((b) => ({ ...b, clicks: clicks.get(b.id) ?? 0 })) };
      }),
    }));
  }, [q.data, setStore]);

  // Local → server (debounced save of changed pages, delete removed ones)
  const pagesRef = useRef(store.pages);
  pagesRef.current = store.pages;
  const flush = useRef<() => Promise<void>>(async () => undefined);
  flush.current = async () => {
    const map = synced.current;
    if (!map) return;
    const pages = pagesRef.current;
    let changed = false;
    for (const p of pages) {
      const key = contentKey(p);
      if (map.get(p.id) === key) continue;
      changed = true;
      map.set(p.id, key); // mark first so an unmount flush never double-saves
      try {
        const saved = await apiPut<BioPage>(`/bio/pages/${p.id}`, { ...p } as never);
        map.set(p.id, contentKey({ ...p, slug: saved.slug }));
        if (saved.slug !== p.slug) setStore((s) => ({ ...s, pages: s.pages.map((x) => (x.id === p.id ? { ...x, slug: saved.slug } : x)) }));
      } catch (e) {
        toast.error(e instanceof ApiError ? errorMessage(e) : "Não foi possível salvar a página");
      }
    }
    for (const id of [...map.keys()]) {
      if (!pages.some((p) => p.id === id)) {
        changed = true;
        map.delete(id);
        await apiDelete(`/bio/pages/${id}`).catch(() => undefined);
      }
    }
    if (changed) qc.invalidateQueries({ queryKey: ["bio-state"] });
  };

  useEffect(() => {
    const t = setTimeout(() => void flush.current(), 900);
    return () => clearTimeout(t);
  }, [store.pages, initTick]);

  // Leaving the editor (tab switch/close) saves pending edits instead of dropping them.
  useEffect(() => () => void flush.current(), []);

  return { loading: q.isLoading, error: q.error };
}
