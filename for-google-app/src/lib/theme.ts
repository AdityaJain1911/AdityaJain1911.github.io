import { useSyncExternalStore } from 'react';

// Light by default; `.dark` on <html> is the single source of truth.
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const isDark = () => document.documentElement.classList.contains('dark');

export const useIsDark = () => useSyncExternalStore(subscribe, isDark, () => false);

export function toggleTheme() {
  const dark = document.documentElement.classList.toggle('dark');
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', dark ? '#202124' : '#FFFFFF');
  listeners.forEach((listener) => listener());
}
