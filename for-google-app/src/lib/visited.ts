import { useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();
const NONE: readonly number[] = [];
let stops = NONE;

/** The stops of #maps the visitor has been at, for as long as the page is open. */
export const visited = {
  add(stop: number) {
    if (stops.includes(stop)) return;
    stops = [...stops, stop];
    listeners.forEach((listener) => listener());
  },
  use: () =>
    useSyncExternalStore(
      (listener) => {
        listeners.add(listener);
        return () => void listeners.delete(listener);
      },
      () => stops,
      () => NONE,
    ),
};
