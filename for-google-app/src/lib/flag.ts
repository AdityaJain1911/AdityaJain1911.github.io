import { useSyncExternalStore } from 'react';

/** A yes/no that code outside React sets and components read. */
export function createFlag() {
  const listeners = new Set<() => void>();
  let value = false;
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  };

  return {
    get: () => value,
    set(next: boolean) {
      if (next === value) return;
      value = next;
      listeners.forEach((listener) => listener());
    },
    use: () =>
      useSyncExternalStore(
        subscribe,
        () => value,
        () => false,
      ),
  };
}
