import { useEffect, useSyncExternalStore } from 'react';
import type { RefObject } from 'react';

/**
 * The page may hold one live WebGL context. Every 3D scene asks for it here and only
 * the owner may mount its <Canvas>, so two neighbours inside the 400px margin can
 * never both be mounted. Between two owners there is a short gap with none.
 */
export interface Scene {
  id: string;
  /** Position on the page: higher is further down */
  order: number;
  /** On screen */
  visible: boolean;
  /** On screen or within 400px of it */
  near: boolean;
}

/**
 * A visible scene beats a nearby one. When two are visible, the lower one wins: the
 * upper scene has already been covered by its handoff into the next.
 */
export function pickOwner(scenes: readonly Scene[]): string | null {
  const lowest = (list: readonly Scene[]) =>
    list.reduce<Scene | null>((best, s) => (!best || s.order > best.order ? s : best), null);
  return (
    (lowest(scenes.filter((s) => s.visible)) ?? lowest(scenes.filter((s) => s.near)))?.id ?? null
  );
}

const scenes = new Map<string, Scene>();
const listeners = new Set<() => void>();
let wanted: string | null = null;
let owner: string | null = null;
let handover = 0;

/** Time for the last owner's <Canvas> to unmount and give its WebGL context back */
const RELEASE_MS = 250;

function setOwner(next: string | null) {
  owner = next;
  listeners.forEach((listener) => listener());
}

function update() {
  const next = pickOwner([...scenes.values()]);
  if (next === wanted) return;
  wanted = next;
  if (handover) return;
  if (owner === null) return setOwner(next);
  setOwner(null);
  handover = window.setTimeout(() => {
    handover = 0;
    setOwner(wanted);
  }, RELEASE_MS);
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** True while this scene may mount its <Canvas>. */
export function useCanvasSlot(
  id: string,
  order: number,
  ref: RefObject<Element | null>,
  enabled = true,
): boolean {
  useEffect(() => {
    const element = ref.current;
    if (!element || !enabled) return;

    const scene: Scene = { id, order, visible: false, near: false };
    scenes.set(id, scene);
    const watch = (key: 'visible' | 'near', rootMargin: string) => {
      const observer = new IntersectionObserver(
        ([entry]) => {
          scene[key] = entry.isIntersecting;
          update();
        },
        { rootMargin },
      );
      observer.observe(element);
      return observer;
    };
    const observers = [watch('visible', '0px'), watch('near', '400px')];

    return () => {
      observers.forEach((observer) => observer.disconnect());
      scenes.delete(id);
      update();
    };
  }, [id, order, ref, enabled]);

  return useSyncExternalStore(
    subscribe,
    () => owner === id,
    () => false,
  );
}
