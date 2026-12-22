import { useSyncExternalStore } from "react";

// A choice remembered for this browser tab (sessionStorage). The server and the first paint use
// `initial`; a saved value that is no longer an option is ignored.

const listeners = new Set<() => void>();
const memory = new Map<string, string>(); // also covers browsers that block storage

function read(key: string) {
  if (memory.has(key)) return memory.get(key)!;
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

export function useSessionChoice<T extends string>(key: string, options: readonly { value: T }[], initial: T) {
  const value = useSyncExternalStore(
    subscribe,
    () => options.find((o) => o.value === read(key))?.value ?? initial,
    () => initial,
  );
  const set = (v: T) => {
    memory.set(key, v);
    try {
      sessionStorage.setItem(key, v);
    } catch {
      // Storage is blocked: the choice still holds until the page closes.
    }
    listeners.forEach((fn) => fn());
  };
  return [value, set] as const;
}
