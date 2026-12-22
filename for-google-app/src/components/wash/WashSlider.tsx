'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import type { PointerEvent } from 'react';
import { useRole } from '@/context/RoleContext';
import { WASH } from '@/data/portfolioData';
import { WashCard } from './WashCard';
import { WashPainter } from './WashPainter';
import type { SequenceId } from './sequences';

const WashCanvas = dynamic(() => import('./WashCanvas'), { ssr: false });

const START = 50;
const insets = () => ({ top: 64, bottom: 24 });

/** Reduced motion: nothing is pinned or played. The visitor drags the line themselves. */
export function WashSlider({ footage }: { footage: SequenceId | null }) {
  const { role } = useRole();
  const [value, setValue] = useState(START);
  const [painter] = useState(() => new WashPainter(START / 100));
  const [raw, , polished] = WASH.stages[role];

  const move = (next: number) => {
    const percent = Math.min(100, Math.max(0, next));
    setValue(percent);
    painter.move(percent / 100);
  };

  // a range input alone can't be dragged from anywhere on every phone
  const onPointer = (e: PointerEvent<HTMLDivElement>) => {
    if (e.type === 'pointerdown') {
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
    } else if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
      return;
    }
    const { left, width } = e.currentTarget.getBoundingClientRect();
    move(((e.clientX - left) / width) * 100);
  };

  return (
    <section
      id="carwash"
      tabIndex={-1}
      aria-labelledby="carwash-title"
      className="border-t border-line outline-none"
    >
      <div className="mx-auto max-w-5xl px-5 py-20 sm:px-8 sm:py-28">
        <h2 id="carwash-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {WASH.title}
        </h2>
        <p className="mt-3 text-muted">Drag the line to compare. {WASH.note}</p>

        <div
          onPointerDown={onPointer}
          onPointerMove={onPointer}
          className="relative mt-8 aspect-4/5 cursor-ew-resize touch-pan-y overflow-hidden rounded-3xl border border-line select-none sm:aspect-16/10"
        >
          <WashCanvas painter={painter} insets={insets} footage={footage} still />
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(value)}
            onChange={(e) => move(Number(e.target.value))}
            aria-label={`Compare ${raw.name} with ${polished.name}`}
            aria-valuetext={`${Math.round(value)}% polished`}
            className="peer pointer-events-none absolute inset-0 size-full opacity-0"
          />
          <Tag side="left" shown={value > 24}>
            {polished.name}
          </Tag>
          <Tag side="right" shown={value < 76}>
            {raw.name}
          </Tag>
          <div
            aria-hidden
            style={{ left: `${value}%` }}
            className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-cta outline-link peer-focus-visible:[&>span]:outline-3 peer-focus-visible:[&>span]:outline-offset-3"
          >
            <span className="absolute top-1/2 left-1/2 grid size-12 -translate-1/2 place-items-center rounded-full bg-cta text-white shadow-lg">
              <svg
                viewBox="0 0 24 24"
                className="size-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m9 7-5 5 5 5M15 7l5 5-5 5" />
              </svg>
            </span>
          </div>
        </div>

        <ol className="mt-10 grid gap-10 md:grid-cols-3 md:gap-8">
          {WASH.stages[role].map((stage, i) => (
            <li key={stage.id}>
              <WashCard stage={stage} index={i} />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Tag({ side, shown, children }: TagProps) {
  return (
    <span
      aria-hidden
      className={`glass pointer-events-none absolute top-4 rounded-full px-3 py-1.5 text-sm font-semibold ${
        side === 'left' ? 'left-4' : 'right-4'
      } ${shown ? '' : 'invisible'}`}
    >
      {children}
    </span>
  );
}
interface TagProps {
  side: 'left' | 'right';
  shown: boolean;
  children: string;
}
