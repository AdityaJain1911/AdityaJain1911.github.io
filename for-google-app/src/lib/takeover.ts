import { useSyncExternalStore } from 'react';
import { holdGestures, isSmooth, jumpTo, scrollToTarget } from './scroll';

/** The two moments when the page moves the visitor on: the signal goes, or it comes back. */
export type Takeover = 'lost' | 'connected';

const TARGETS: Readonly<Record<Takeover, string>> = { lost: '#offline', connected: '#history' };

/** Signal lost: the shutters close, the page jumps behind them, and they fade. About a second. */
const LOST = { jump: 520, open: 680, hold: [1000, 2000] } as const;
/**
 * Connected: #offline loads like a page, then its blank sheet covers the screen and the page
 * jumps behind it. See OfflineRunner.tsx for what it looks like.
 */
export const CONNECTED = { load: 800, jump: 1080, open: 1180 } as const;

const listeners = new Set<() => void>();
let current: Takeover | null = null;

function set(next: Takeover | null) {
  current = next;
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
export const useTakeover = () =>
  useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );

/** Tab and screen readers carry on from where the page has gone */
const focusOn = (target: string) =>
  document.querySelector<HTMLElement>(target)?.focus({ preventScroll: true });

/** Moves the visitor on. With reduced motion it only goes there. */
export function takeOver(kind: Takeover) {
  if (current) return;
  if (!isSmooth()) {
    scrollToTarget(TARGETS[kind]);
    focusOn(TARGETS[kind]);
    return;
  }
  set(kind);
  if (kind === 'lost') {
    // the tail of a trackpad flick would carry the page past the game
    holdGestures(...LOST.hold);
    leave(kind, LOST.jump, LOST.open);
  } else {
    leave(kind, CONNECTED.jump, CONNECTED.open);
  }
}

/** Jumps once the page is covered, then uncovers it. Returns a way to call off the jump. */
function leave(kind: Takeover, jump: number, open: number): () => void {
  let gone = false;
  const jumping = window.setTimeout(() => {
    gone = true;
    jumpTo(TARGETS[kind]);
    focusOn(TARGETS[kind]);
  }, jump);
  const opening = window.setTimeout(() => set(null), open);
  return () => {
    if (gone) return;
    window.clearTimeout(jumping);
    window.clearTimeout(opening);
    set(null);
  };
}

/**
 * The signal is back without anyone asking to leave: the same, unless the visitor scrolls or
 * tabs away before the jump. With reduced motion the page never moves by itself. Returns a way
 * to call it off.
 */
export function reconnect(): () => void {
  if (current || !isSmooth()) return () => {};
  set('connected');
  const callOff = leave('connected', CONNECTED.jump, CONNECTED.open);
  const busy = ['wheel', 'touchmove', 'focusin'] as const;
  const stopWatching = () => {
    window.clearTimeout(watching);
    busy.forEach((type) => window.removeEventListener(type, cancel));
  };
  function cancel() {
    stopWatching();
    callOff();
  }
  // from the jump on there is nothing left to call off
  const watching = window.setTimeout(stopWatching, CONNECTED.jump);
  busy.forEach((type) => window.addEventListener(type, cancel, { passive: true }));
  return cancel;
}
