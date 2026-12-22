'use client';

import { useRef } from 'react';
import { useWashRenderer } from './useWashRenderer';
import type { WashRendererOptions } from './useWashRenderer';

/** The picture. Loaded apart from the page, because everything that draws it comes along. */
export default function WashCanvas(options: Omit<WashRendererOptions, 'canvas'>) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useWashRenderer({ ...options, canvas });
  return <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />;
}
