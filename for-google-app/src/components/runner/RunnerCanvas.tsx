'use client';

import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { PROBLEMS } from '@/data/portfolioData';
import type { Problem } from '@/data/portfolioData';
import { useIsDark } from '@/lib/theme';
import { RunnerGame } from './game';
import type { GameState } from './game';

interface RunnerCanvasProps {
  /** Filled while the game exists, so the buttons around it can play it */
  gameRef: RefObject<RunnerGame | null>;
  /** Both must be stable: a new one would start a new game */
  onState: (state: GameState, hit: Problem | null) => void;
  onUnlock: (problem: Problem) => void;
}

/** The game itself. Loaded apart from the page, which works without it. */
export default function RunnerCanvas({ gameRef, onState, onUnlock }: RunnerCanvasProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const dark = useIsDark();

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const runner = new RunnerGame(element, {
      problems: PROBLEMS,
      calm: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      onState,
      onUnlock,
    });
    gameRef.current = runner;

    let onScreen = false;
    const watcher = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        if (!onScreen) runner.pause();
      },
      { threshold: 0.25 },
    );
    watcher.observe(element);
    const resizer = new ResizeObserver(([entry]) =>
      runner.resize(entry.contentRect.width, entry.contentRect.height),
    );
    resizer.observe(element);

    const onKey = (e: KeyboardEvent) => {
      if (!onScreen || e.repeat || (e.code !== 'Space' && e.code !== 'ArrowUp')) return;
      if ((e.target as Element).closest('button, a, input, summary, dialog')) return;
      e.preventDefault();
      runner.input();
    };
    const onHide = () => {
      if (document.hidden) runner.pause();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onHide);
      watcher.disconnect();
      resizer.disconnect();
      runner.dispose();
      gameRef.current = null;
    };
  }, [gameRef, onState, onUnlock]);

  useEffect(() => gameRef.current?.setDark(dark), [gameRef, dark]);

  return <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />;
}
