import { useCallback, useSyncExternalStore } from "react";

// Tiny persisted store: localStorage + in-memory cache + subscribers, shared across components.
let namespace = "anon";
export function setStoreNamespace(ns: string) {
  namespace = ns;
}

const cache = new Map<string, unknown>();
const listeners = new Map<string, Set<() => void>>();

function read<T>(full: string, init: () => T): T {
  if (!cache.has(full)) {
    let value: T;
    try {
      const raw = localStorage.getItem(full);
      value = raw ? (JSON.parse(raw) as T) : init();
    } catch {
      value = init();
    }
    cache.set(full, value);
  }
  return cache.get(full) as T;
}

export function useLocalStore<T>(key: string, init: () => T, global = false) {
  const full = global ? `xesma:${key}` : `xesma:${namespace}:${key}`;
  const subscribe = useCallback(
    (cb: () => void) => {
      const set = listeners.get(full) ?? new Set();
      set.add(cb);
      listeners.set(full, set);
      return () => set.delete(cb);
    },
    [full],
  );
  const value = useSyncExternalStore(subscribe, () => read(full, init));
  const setValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      const prev = read(full, init);
      const v = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
      cache.set(full, v);
      try {
        localStorage.setItem(full, JSON.stringify(v));
      } catch {
        /* quota exceeded: keep in memory */
      }
      listeners.get(full)?.forEach((l) => l());
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [full],
  );
  return [value, setValue] as const;
}

export const uid = () => Math.random().toString(36).slice(2, 10);
