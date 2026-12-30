import type Lenis from 'lenis';
import type { ScrollToOptions } from 'lenis';

// The page's one Lenis instance, or null when native scrolling is in charge
// (reduced motion). SmoothScrollProvider owns it.
let lenis: Lenis | null = null;
let travelling = false;

export const setLenis = (instance: Lenis | null) => {
  lenis = instance;
  travelling = false;
  // a gesture takes over from whatever the page was doing
  instance?.on('virtual-scroll', () => (travelling = false));
};

/** Smooth scrolling is on. It is off with reduced motion. */
export const isSmooth = () => lenis !== null;

/** The page is on its way to a link or a button's target, rather than being scrolled by hand */
export const isTravelling = () => travelling;
/** For every scroll the page makes itself */
export const TRAVEL: ScrollToOptions = {
  onStart: () => (travelling = true),
  onComplete: () => (travelling = false),
};

/** Starts and stops gently, with an even pace between, for a trip worth watching */
const strolling = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;

/** Scrolls to a selector or a page offset in px. */
export function scrollToTarget(target: string | number, seconds = 1.4, stroll = false) {
  if (lenis) {
    lenis.scrollTo(target, {
      ...TRAVEL,
      duration: seconds,
      ...(stroll && { easing: strolling }),
    });
  } else if (typeof target === 'number') {
    window.scrollTo({ top: target });
  } else {
    document.querySelector(target)?.scrollIntoView();
  }
}

/** Is there at once, whatever is holding the scroll. */
export function jumpTo(target: string) {
  lenis?.scrollTo(target, { immediate: true, force: true });
}

/**
 * Ignores wheels and fingers for a moment, then until the tail of a trackpad flick has died
 * down, but never past `most`.
 */
export function holdGestures(least: number, most: number) {
  const held = lenis;
  if (!held) return;
  const QUIET_MS = 120;
  held.lock();
  let timer = window.setTimeout(release, least);
  const latest = performance.now() + most;
  const onWheel = () => {
    const now = performance.now();
    const left = Math.max(QUIET_MS, latest - most + least - now);
    window.clearTimeout(timer);
    timer = window.setTimeout(release, Math.min(left, latest - now));
  };
  window.addEventListener('wheel', onWheel, { passive: true });
  function release() {
    window.removeEventListener('wheel', onWheel);
    held?.unlock();
  }
}

/**
 * Scrolls to a page offset at a steady pace, until it arrives or the visitor takes over.
 * Returns a way to stop it.
 */
export function autoScroll(top: number, seconds: number, onEnd: () => void): () => void {
  const takeOver = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
  let ended = false;
  const end = () => {
    if (ended) return;
    ended = true;
    takeOver.forEach((type) => window.removeEventListener(type, end));
    lenis?.scrollTo(window.scrollY, { immediate: true });
    onEnd();
  };
  takeOver.forEach((type) => window.addEventListener(type, end, { passive: true }));
  lenis?.scrollTo(top, { duration: seconds, easing: (t) => t, onComplete: end });
  return end;
}

/** Holds the page still, for example behind a dialog. Returns the release. */
export function lockScroll(): () => void {
  const root = document.documentElement;
  const before = root.style.overflow;
  root.style.overflow = 'hidden';
  lenis?.stop();
  return () => {
    root.style.overflow = before;
    lenis?.start();
  };
}
