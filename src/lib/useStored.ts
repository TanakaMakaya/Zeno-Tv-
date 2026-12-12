import { useCallback, useMemo, useSyncExternalStore } from "react";

// A small list kept in localStorage and shared by every component that reads it.
const listeners = new Set<() => void>();
const memory = new Map<string, string>(); // used when the browser blocks storage

function read(key: string) {
  try {
    return localStorage.getItem(key) ?? memory.get(key) ?? "[]";
  } catch {
    return memory.get(key) ?? "[]";
  }
}

function parse<T>(raw: string): T[] {
  try {
    const value = JSON.parse(raw);
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useStored<T>(key: string) {
  const raw = useSyncExternalStore(subscribe, () => read(key), () => "[]");
  const list = useMemo(() => parse<T>(raw), [raw]);
  const update = useCallback(
    (change: (current: T[]) => T[]) => {
      const next = JSON.stringify(change(parse<T>(read(key))));
      memory.set(key, next);
      try {
        localStorage.setItem(key, next);
      } catch {}
      listeners.forEach((l) => l());
    },
    [key],
  );
  return [list, update] as const;
}
