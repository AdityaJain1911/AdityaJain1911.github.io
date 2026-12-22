'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent, ReactNode } from 'react';
import { motion } from 'framer-motion';
import { HeroCards } from '@/components/hero/HeroCards';
import type { HeroCard } from '@/components/hero/HeroCards';
import { HeroSearch } from '@/components/hero/HeroSearch';
import { MapsPortal } from '@/components/hero/MapsPortal';
import { PaneCaptions } from '@/components/hero/PaneCaptions';
import { heroState } from '@/components/hero/heroState';
import { HERO_SCREENS, createHeroTimeline, timeOfPane } from '@/components/hero/timeline';
import { WORD, fontMetrics } from '@/components/hero/wordmark';
import { RoleToggle } from '@/components/ui/RoleToggle';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useRole } from '@/context/RoleContext';
import { HERO, LETTERS, LETTER_COLORS, LINKS, heroNumbersFor } from '@/data/portfolioData';
import type { Action } from '@/data/portfolioData';
import { useCanvasSlot } from '@/lib/canvasSlot';
import { gsap, ScrollTrigger } from '@/lib/gsap';
import { useDriveMode, webglFailed } from '@/lib/sceneFlags';
import { scrollToTarget } from '@/lib/scroll';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { GlBoundary } from '@/components/ui/GlBoundary';
import { Projects } from './Projects';

const HeroCanvas = dynamic(() => import('@/components/hero/HeroCanvas'), { ssr: false });

/** Scroll-driven facts that React renders. Everything smoother lives in heroState. */
interface Scene {
  /** The glass pane in front, or -1 */
  pane: number;
  /** The stage is dark, so what sits on it needs light text */
  deep: boolean;
  /** The map portal hides the stage completely */
  covered: boolean;
}

export function DoodleHero() {
  const { role, copy, cv } = useRole();
  const track = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLDivElement>(null);
  const scroll = useRef<ScrollTrigger | null>(null);
  const seen = useRef(new Set<number>());

  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const small = useMediaQuery('(max-width: 767px)');
  const failed = webglFailed.use();
  const drive = useDriveMode();
  /** No 3D and no pinning: the same content as a plain page */
  const flat = reduced || failed;

  const beads = small ? 500 : 1200;

  const [family, setFamily] = useState<string | null>(null);
  const [card, setCard] = useState<HeroCard | null>(null);
  const [scene, setScene] = useState<Scene>({ pane: -1, deep: false, covered: false });
  const ownsCanvas = useCanvasSlot('doodle', 0, track, !flat);
  const onLost = useCallback(() => webglFailed.set(true), []);

  // the beads copy the DOM word, so its font has to be ready first
  useEffect(() => {
    if (flat || !word.current) return;
    let live = true;
    const resolved = getComputedStyle(word.current).fontFamily;
    const use = () => live && setFamily(resolved);
    document.fonts.load(`700 100px ${resolved}`, WORD).then(use, use);
    return () => {
      live = false;
    };
  }, [flat]);

  // tell the scene where the word sits; layout offsets ignore the scroll timeline's transforms
  useEffect(() => {
    const box = word.current;
    const root = stage.current;
    if (!family || !box || !root) return;
    const metrics = fontMetrics(family);
    const measure = () => {
      let left = 0;
      let top = 0;
      for (let el: HTMLElement | null = box; el && el !== root;) {
        left += el.offsetLeft;
        top += el.offsetTop;
        el = el.offsetParent as HTMLElement | null;
      }
      const fontSize = parseFloat(getComputedStyle(box).fontSize);
      const gap = box.offsetHeight - (metrics.ascent + metrics.descent) * fontSize;
      heroState.word = { left, baseline: top + gap / 2 + metrics.ascent * fontSize, fontSize };
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    // a neighbour changing height moves the word without resizing it
    for (const sibling of box.parentElement!.children) observer.observe(sibling);
    return () => observer.disconnect();
  }, [family]);

  useEffect(() => {
    if (flat || !track.current || !stage.current) return;
    const trackEl = track.current;
    const mm = gsap.matchMedia(stage.current);
    mm.add({ small: '(max-width: 767px)', wide: '(min-width: 768px)' }, ({ conditions }) => {
      const timeline = createHeroTimeline(conditions?.small ? 24 : 56, (next) =>
        setScene((was) =>
          was.pane === next.pane && was.deep === next.deep && was.covered === next.covered
            ? was
            : next,
        ),
      );
      scroll.current = ScrollTrigger.create({
        trigger: trackEl,
        start: 'top top',
        end: 'bottom bottom',
        // loose enough that one flick of a trackpad doesn't skip the spiral
        scrub: 1.4,
        animation: timeline,
      });
      return () => {
        scroll.current = null;
      };
    });
    return () => mm.revert();
  }, [flat]);

  const openLetter = useCallback((letter: number) => {
    seen.current.add(letter);
    setCard({ kind: 'letter', letter });
  }, []);

  const goTo = (target: string | number) => {
    setCard(null);
    // let the dialog release the page before moving it
    requestAnimationFrame(() => scrollToTarget(target));
  };

  const run = (action: Action) => {
    if ('letter' in action) openLetter(action.letter);
    else if ('stop' in action) setCard({ kind: 'stop', ...action });
    else if ('overview' in action) setCard({ kind: 'overview' });
    else goTo('drive' in action ? '#maps' : '#offline');
  };

  const feelingCurious = () => {
    const all = LETTERS.map((_, i) => i);
    const unseen = all.filter((i) => !seen.current.has(i));
    const pool = unseen.length ? unseen : all;
    openLetter(pool[Math.floor(Math.random() * pool.length)]);
  };

  const jumpToPane = useCallback((index: number) => {
    const st = scroll.current;
    if (st) scrollToTarget(st.start + ((st.end - st.start) * timeOfPane(index)) / HERO_SCREENS);
  }, []);

  // a pane is a shortcut: the front one opens its case, any other comes round to the front
  const onPane = useCallback(
    (index: number) => {
      if (Math.round(heroState.c) === index) {
        stage.current?.querySelector<HTMLElement>(`[data-pane-link="${index}"]`)?.click();
      } else {
        jumpToPane(index);
      }
    },
    [jumpToPane],
  );

  // the stage fills the viewport from its top left corner, so client coordinates are its own
  const onPointerMove = (e: PointerEvent) => {
    heroState.pointer = { x: e.clientX, y: e.clientY };
  };
  const clearPointer = () => {
    heroState.pointer = null;
  };

  return (
    <>
      <section
        ref={track}
        id="doodle"
        aria-labelledby="doodle-title"
        // the story's length, plus the screen it plays on
        style={{ '--screens': HERO_SCREENS + 1 } as CSSProperties}
        className={flat ? undefined : 'motion-safe:h-[calc(var(--screens)*100svh)]'}
      >
        <div
          ref={stage}
          onPointerMove={onPointerMove}
          onPointerLeave={clearPointer}
          onPointerCancel={clearPointer}
          onPointerUp={(e) => e.pointerType !== 'mouse' && clearPointer()}
          className={`relative isolate flex min-h-svh flex-col bg-bg ${
            flat ? '' : 'overflow-hidden motion-safe:sticky motion-safe:top-0 motion-safe:h-svh'
          }`}
        >
          {!flat && family && ownsCanvas && (
            <div className="absolute inset-0 -z-10">
              <GlBoundary>
                <HeroCanvas
                  // the bead count is fixed per scene, so crossing 768px starts a new one
                  key={small ? 'small' : 'wide'}
                  count={beads}
                  family={family}
                  running={!scene.covered}
                  onLost={onLost}
                  onPane={onPane}
                />
              </GlBoundary>
            </div>
          )}

          <header
            // over the glass, a shade behind it keeps the text readable
            className={`relative z-20 flex items-center justify-between gap-4 py-3 pr-3 pl-5 text-fg before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:-z-10 before:h-32 before:bg-linear-to-b before:from-[#070a16]/90 before:via-[#070a16]/60 before:to-transparent before:transition-opacity before:duration-300 sm:pr-5 ${
              scene.deep ? 'dark' : 'before:opacity-0'
            }`}
          >
            <p
              className={`max-w-44 text-xs leading-snug sm:max-w-none ${
                scene.deep ? 'text-[#c9d1e4]' : 'text-muted'
              }`}
            >
              {HERO.disclaimer}
            </p>
            <div className="flex shrink-0 items-center gap-1 text-sm font-semibold sm:gap-2">
              <a
                href={cv.href}
                download
                className="hidden min-h-11 items-center rounded-full px-4 hover:bg-fg/8 md:inline-flex"
              >
                {cv.shortLabel}
              </a>
              <ThemeToggle />
              <a
                href={LINKS.book}
                target="_blank"
                rel="noopener"
                className="inline-flex min-h-11 items-center rounded-full bg-cta px-5 whitespace-nowrap text-white hover:bg-cta-hover"
              >
                Book 15 min
              </a>
            </div>
          </header>

          <div
            data-ui
            className="pointer-events-none relative flex flex-1 flex-col items-center justify-center px-5 pb-[4svh] text-center *:pointer-events-auto"
          >
            <h1 id="doodle-title" className="sr-only">
              {HERO.title}
            </h1>
            <Reveal className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {HERO.greeting}
            </Reveal>

            <div
              ref={word}
              role="group"
              aria-label="Aditya. Each letter opens a piece of his work."
              className="mt-[1svh] flex text-[clamp(4.5rem,min(27vw,30svh),14rem)] leading-[1.2] font-bold select-none"
            >
              {LETTERS.map((letter, i) => (
                <button
                  key={letter.tip}
                  type="button"
                  aria-label={`${letter.tip}: ${letter.sub}`}
                  aria-haspopup="dialog"
                  onClick={() => openLetter(i)}
                  onPointerEnter={() => (heroState.letter = i)}
                  onPointerLeave={() => (heroState.letter = -1)}
                  onFocus={() => (heroState.letter = i)}
                  onBlur={() => (heroState.letter = -1)}
                  className="group relative block cursor-pointer rounded-xl"
                >
                  {/* the beads draw the letter; the text holds its place, and shows without 3D */}
                  <span
                    aria-hidden
                    style={{ color: LETTER_COLORS[i] }}
                    className={flat ? '' : 'motion-safe:opacity-0'}
                  >
                    {WORD[i]}
                  </span>
                  <span
                    aria-hidden
                    className="pointer-events-none absolute bottom-[88%] left-1/2 z-10 hidden -translate-x-1/2 rounded-xl bg-[#202124] px-3 py-2 text-left text-sm leading-tight font-semibold whitespace-nowrap text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 sm:block"
                  >
                    {letter.tip}
                    <span className="mt-0.5 block text-xs font-normal text-white/75">
                      {letter.sub}
                    </span>
                  </span>
                </button>
              ))}
            </div>

            {!flat && (
              <p className="mt-2 text-xs text-muted sm:mt-3 sm:text-sm">
                <i>Fig. 1:</i> “{WORD}”, set in {beads.toLocaleString('en-IN')} beads.
              </p>
            )}

            <Reveal
              key={role}
              delay={0.15}
              className="mt-[1svh] max-w-md text-base font-medium text-balance sm:text-lg md:max-w-none"
            >
              {HERO.caption} {copy.lookingFor}.
            </Reveal>

            <ul className="mt-3 flex max-w-md flex-wrap justify-center text-sm text-muted md:max-w-none [@media(max-height:680px)]:hidden">
              {heroNumbersFor(role).map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => run(n.action)}
                    className="min-h-9 cursor-pointer rounded-full px-3 hover:bg-fg/6 hover:text-fg"
                  >
                    <b className="text-fg">{n.value}</b> {n.label}
                  </button>
                </li>
              ))}
            </ul>

            <div className="mt-[2.5svh] flex w-full justify-center">
              <HeroSearch animate={!reduced} onAction={run} />
            </div>

            <div className="mt-4 flex flex-wrap justify-center gap-2 text-[0.8125rem] font-semibold sm:text-sm">
              <button
                type="button"
                onClick={() => setCard({ kind: 'overview' })}
                className="min-h-11 cursor-pointer rounded-lg bg-surface px-3 hover:bg-fg/10"
              >
                The 30-second answer
              </button>
              <button
                type="button"
                onClick={feelingCurious}
                className="min-h-11 cursor-pointer rounded-lg bg-surface px-3 hover:bg-fg/10"
              >
                I&apos;m Feeling Curious
              </button>
            </div>

            <div className="mt-[2.5svh] flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-sm text-muted">
              <span className="[@media(max-height:600px)]:sr-only">{HERO.offeredIn}</span>
              <RoleToggle compact={small} />
            </div>
          </div>

          {!flat && (
            <>
              <div
                data-title
                className="invisible absolute inset-x-0 bottom-[14vh] px-6 text-center text-white"
              >
                <h2 className="text-3xl font-semibold tracking-tight sm:text-5xl">
                  Six projects, one thread
                </h2>
                <p className="mt-3 text-[#c9d1e4]">
                  Two builds, three team cases and one 24-hour win.
                </p>
              </div>
              <PaneCaptions active={scene.pane} onJump={jumpToPane} />
              <MapsPortal melt={!drive} />
            </>
          )}
        </div>
      </section>

      {/* without the glass panes, the six projects are a list */}
      {flat && <Projects />}

      <HeroCards
        card={card}
        onOpen={openLetter}
        onClose={() => setCard(null)}
        onMap={() => goTo('#maps')}
      />
    </>
  );
}

/** Text that rises out from behind an edge. */
function Reveal({ children, className, delay = 0 }: RevealProps) {
  return (
    <p className={`overflow-hidden pb-1 ${className ?? ''}`}>
      <motion.span
        className="block"
        initial={{ y: '100%' }}
        animate={{ y: '0%' }}
        transition={{ duration: 0.7, delay, ease: [0.2, 0.8, 0.2, 1] }}
      >
        {children}
      </motion.span>
    </p>
  );
}
interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}
