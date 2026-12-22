'use client';

import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { STOPS } from '@/data/portfolioData';
import { soundOn, toggleSound, watchTab } from './sound';

interface DriveHudProps {
  /** The stop the car is at, or was last at */
  current: number;
  onStop: (index: number) => void;
  auto: boolean;
  onAuto: () => void;
  onSkip: () => void;
  /** Overview and Postcard need the 3D scene */
  scene?: {
    overview: boolean;
    onOverview: () => void;
    onPostcard: () => void;
    /** Sound and the horn, left out when nothing may move */
    onHonk?: () => void;
  };
}

const icon = {
  play: <path d="M8 5.5v13l10.5-6.500Z" />,
  pause: <path d="M8 5.500v13M16 5.500v13" />,
  overview: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  postcard: (
    <>
      <path d="M4 8h3l2-2.500h6L17 8h3v11H4Z" />
      <circle cx="12" cy="13" r="3.2" />
    </>
  ),
  soundOn: (
    <path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500ZM15.500 9a4 4 0 0 1 0 6M18 6.500a7.500 7.500 0 0 1 0 11" />
  ),
  soundOff: <path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500ZM16 9.500l5 5M21 9.500l-5 5" />,
  skip: <path d="M5 5.500v13l9-6.500ZM18.5 5.500v13" />,
};

/** One bar for the whole drive. Labels fold away on narrow screens; names stay for readers. */
export function DriveHud({ current, onStop, auto, onAuto, onSkip, scene }: DriveHudProps) {
  const sound = soundOn.use();
  useEffect(watchTab, []);
  return (
    <div
      role="toolbar"
      aria-label="Drive controls"
      className="glass flex w-fit max-w-full items-center rounded-full p-1 text-fg"
    >
      <StopsMenu current={current} onStop={onStop} />
      <span aria-hidden className="mx-1 h-6 w-px bg-line" />
      <HudButton label={auto ? 'Stop' : 'Auto-drive'} onClick={onAuto} pressed={auto}>
        {auto ? icon.pause : icon.play}
      </HudButton>
      {scene && (
        <>
          <HudButton label="Overview" onClick={scene.onOverview} pressed={scene.overview}>
            {icon.overview}
          </HudButton>
          <HudButton label="Postcard" onClick={scene.onPostcard}>
            {icon.postcard}
          </HudButton>
          {scene.onHonk && (
            <>
              <HudButton label="Sound" onClick={toggleSound} pressed={sound}>
                {sound ? icon.soundOn : icon.soundOff}
              </HudButton>
              <HudButton label="Honk" onClick={scene.onHonk} emoji="📣" />
            </>
          )}
        </>
      )}
      <HudButton label="Skip the drive" onClick={onSkip}>
        {icon.skip}
      </HudButton>
      {/* a phone has no room for it here; the one at the top of the page does the same */}
      <span className="contents max-sm:hidden">
        <ThemeToggle />
      </span>
    </div>
  );
}

function HudButton({ label, onClick, pressed, emoji, children }: HudButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      // any press on the page stops the auto-drive; these buttons decide for themselves
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      aria-pressed={pressed}
      title={label}
      className="inline-flex h-11 min-w-9 cursor-pointer items-center justify-center gap-2 rounded-full px-2 sm:min-w-10 sm:px-2.5 text-sm font-semibold whitespace-nowrap hover:bg-fg/8 aria-pressed:bg-cta aria-pressed:text-white lg:px-3.5"
    >
      {emoji ? (
        <span aria-hidden className="text-base leading-none">
          {emoji}
        </span>
      ) : (
        <svg
          viewBox="0 0 24 24"
          className="size-5 shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          {children}
        </svg>
      )}
      <span className="sr-only lg:not-sr-only">{label}</span>
    </button>
  );
}
interface HudButtonProps {
  label: string;
  onClick: () => void;
  pressed?: boolean;
  /** Instead of a drawn icon */
  emoji?: string;
  children?: ReactNode;
}

function StopsMenu({ current, onStop }: Pick<DriveHudProps, 'current' | 'onStop'>) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  return (
    <div
      ref={root}
      className="relative"
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !open) return;
        setOpen(false);
        button.current?.focus();
      }}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full pr-3 pl-4 text-sm font-semibold whitespace-nowrap hover:bg-fg/8"
      >
        <span className="max-sm:sr-only">Stops</span>
        <span className="font-normal text-muted tabular-nums">
          {current + 1}/{STOPS.length}
        </span>
        <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" aria-hidden>
          <path d="m2.5 4.5 3.5 3.5 3.5-3.5" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </button>
      {open && (
        <ol className="absolute top-full left-0 z-20 mt-3 w-68 rounded-3xl border border-line bg-bg p-2 shadow-xl dark:bg-raised">
          {STOPS.map((stop, i) => (
            <li key={stop.key}>
              <button
                type="button"
                aria-current={i === current ? 'step' : undefined}
                onClick={() => {
                  setOpen(false);
                  onStop(i);
                }}
                className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-2xl px-3 text-left text-sm hover:bg-fg/6 aria-[current]:bg-fg/8 aria-[current]:font-semibold"
              >
                <i aria-hidden className="size-2.5 rounded-full" style={{ background: stop.c }} />
                {stop.name}
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
