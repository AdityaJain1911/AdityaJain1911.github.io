import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { useRole } from '@/context/RoleContext';
import { useIsDark } from '@/lib/theme';
import { WashRenderer } from './renderer';
import type { Insets, Shot } from './renderer';
import type { SequenceId } from './sequences';
import type { WashPainter } from './WashPainter';

export interface WashRendererOptions {
  canvas: RefObject<HTMLCanvasElement | null>;
  painter: WashPainter;
  /** Must be stable: defined outside the component */
  insets: (width: number, height: number) => Insets;
  /** Footage to play, or null for the drawn scene */
  footage: SequenceId | null;
  still?: boolean;
  /** Must be stable */
  onShot?: (shot: Shot | null) => void;
}

/**
 * Starts a renderer on a canvas a screen and a half before it is seen, so its first
 * frames are there in time. Sized to its parent, and in step with the painter, the theme and the role.
 */
export function useWashRenderer(options: WashRendererOptions) {
  const { canvas, painter, insets, footage, still = false, onShot } = options;
  const { role } = useRole();
  const dark = useIsDark();
  const renderer = useRef<WashRenderer | null>(null);
  // the renderer starts later than React does, so it reads what is current then
  const latest = useRef({ dark, role, footage });

  useEffect(() => {
    latest.current = { dark, role, footage };
    const current = renderer.current;
    if (!current) return;
    const family = getComputedStyle(document.body).fontFamily;
    current.setLook({ dark, role, family });
  }, [dark, role, footage]);

  useEffect(() => {
    renderer.current?.play(footage);
  }, [footage]);

  useEffect(() => {
    const element = canvas.current;
    const frame = element?.parentElement;
    if (!element || !frame) return;
    let live = true;
    let resizer: ResizeObserver | null = null;
    let disconnect: (() => void) | null = null;

    const start = async () => {
      const family = getComputedStyle(document.body).fontFamily;
      // canvas text falls back silently when a weight has not been loaded yet
      await Promise.allSettled(
        [500, 600, 700].map((weight) => document.fonts.load(`${weight} 16px ${family}`)),
      );
      if (!live) return;
      const { footage: wanted, ...look } = latest.current;
      const created = new WashRenderer(element, {
        look: { ...look, family },
        insets,
        still,
        onShot,
      });
      renderer.current = created;
      disconnect = painter.connect((progress) => created.draw(progress));
      resizer = new ResizeObserver(([entry]) =>
        created.resize(Math.round(entry.contentRect.width), Math.round(entry.contentRect.height)),
      );
      resizer.observe(frame);
      if (wanted) created.play(wanted);
    };

    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        void start();
      },
      { rootMargin: '150% 0px' },
    );
    near.observe(frame);

    return () => {
      live = false;
      near.disconnect();
      resizer?.disconnect();
      disconnect?.();
      renderer.current?.dispose();
      renderer.current = null;
    };
  }, [canvas, painter, insets, still, onShot]);
}
