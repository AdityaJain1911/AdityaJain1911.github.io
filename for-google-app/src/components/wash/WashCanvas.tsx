'use client';

import { useCallback, useRef } from 'react';
import type { Shot } from './renderer';
import { useWashRenderer } from './useWashRenderer';
import type { WashRendererOptions } from './useWashRenderer';
import { WashResults } from './WashResults';
import type { WashResultsHandle } from './WashResults';

/** The picture. Loaded apart from the page, because everything that draws it comes along. */
export default function WashCanvas(options: Omit<WashRendererOptions, 'canvas' | 'onShot'>) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const results = useRef<WashResultsHandle>(null);
  const onShot = useCallback((shot: Shot | null) => results.current?.follow(shot), []);
  useWashRenderer({ ...options, canvas, onShot });
  return (
    <>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
      {options.footage && (
        <WashResults key={options.footage} ref={results} footage={options.footage} />
      )}
    </>
  );
}
