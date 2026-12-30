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
import { RichText } from '@/components/ui/RichText';
import { RoleToggle } from '@/components/ui/RoleToggle';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useRole } from '@/context/RoleContext';
import { HERO, LETTERS, LETTER_COLORS, LINKS } from '@/data/portfolioData';
import type { Action } from '@/data/portfolioData';
import { useCanvasSlot } from '@/lib/canvasSlot';
import { quickUrl } from '@/lib/links';
import { gsap, ScrollTrigger } from '@/lib/gsap';
import { useDriveMode, webglFailed } from '@/lib/sceneFlags';
import { scrollToTarget } from '@/lib/scroll';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { GlBoundary } from '@/components/ui/GlBoundary';
import { Projects } from './Projects';

const HeroCanvas = dynamic(() => import('@/components/hero/HeroCanvas'), { ssr: false });

const action =
  'inline-flex min-h-11 items-center rounded-lg bg-surface px-3.5 whitespace-nowrap hover:bg-fg/10';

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

  const jumpToPane = useCallback((index: number, seconds?: number, stroll?: boolean) => {
    const st = scroll.current;
    if (!st) return;
    const top = st.start + ((st.end - st.start) * timeOfPane(index)) / HERO_SCREENS;
    scrollToTarget(top, seconds, stroll);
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
      {/* the first thing the Tab key finds */}
      <a
        href={quickUrl(role)}
        className="fixed top-3 left-3 z-60 -translate-y-24 rounded-full bg-[#202124] px-5 py-3 text-sm font-semibold text-white focus:translate-y-0"
      >
        Skip the 3D tour: open the quick view
      </a>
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
              <a
                href={LINKS.book}
                target="_blank"
                rel="noopener"
                className="hidden min-h-11 items-center rounded-full px-4 whitespace-nowrap hover:bg-fg/8 md:inline-flex"
              >
                Book 15 min
              </a>
              <ThemeToggle />
              {/* stays put through the whole 3D story, as the way out of it */}
              <a
                href={quickUrl(role)}
                className="inline-flex min-h-11 items-center rounded-full bg-cta px-5 whitespace-nowrap text-white hover:bg-cta-hover"
              >
                Quick view
              </a>
            </div>
          </header>

          <div
            data-ui
            className="pointer-events-none relative flex flex-1 flex-col items-center justify-center px-5 pb-[4svh] text-center *:pointer-events-auto short:pb-0"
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
              className="mt-[1svh] flex text-[clamp(4.5rem,min(27vw,30svh),14rem)] max-md:tiny:text-[clamp(4.5rem,23vw,14rem)] md:[@media(max-height:719px)]:text-[clamp(4.5rem,25svh,14rem)] leading-[1.2] font-bold select-none"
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
              <p className="mt-2 text-xs text-muted sm:mt-3 sm:text-sm short:hidden">
                <i>Fig. 1:</i> “{WORD}”, set in {beads.toLocaleString('en-IN')} beads.
              </p>
            )}

            <Reveal
              key={role}
              delay={0.15}
              className="mt-[1svh] max-w-md text-base font-medium text-balance sm:text-lg md:max-w-none"
            >
              {HERO.caption} <b>{copy.lookingFor}</b>.
            </Reveal>

            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => run(copy.outcome.action)}
              className="mt-1 max-w-md cursor-pointer rounded-2xl px-3 py-2 text-[0.95rem] leading-snug text-balance text-muted hover:bg-fg/6 md:max-w-none"
            >
              <RichText html={copy.outcome.text} className="[&_b]:text-fg" />{' '}
              <span aria-hidden className="text-link">
                →
              </span>
            </button>

            <div className="mt-[2.5svh] flex w-full justify-center">
              <HeroSearch animate={!reduced} onAction={run} />
            </div>

            <div className="mt-4 flex flex-wrap justify-center gap-2 text-[0.8125rem] font-semibold sm:text-sm">
              <a href={LINKS.book} target="_blank" rel="noopener" className={`${action} md:hidden`}>
                Book 15 min
              </a>
              <a href={quickUrl(role)} className={`${action} max-md:hidden`}>
                Quick view
              </a>
              <a href={cv.href} download className={action}>
                {cv.shortLabel}
              </a>
              <a href={LINKS.email} className={action}>
                Email
              </a>
              <button
                type="button"
                onClick={feelingCurious}
                className={`${action} cursor-pointer max-md:hidden`}
              >
                I&apos;m Feeling Curious
              </button>
            </div>

            <div className="mt-[2.5svh] flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-sm text-muted">
              <span className="[@media(max-height:600px)]:sr-only">{HERO.offeredIn}</span>
              <RoleToggle compact={small} />
            </div>
          </div>

          {/* a row of its own, so it never covers anything; with no room for one, just the arrow in
              the corner. It leaves with the first scroll. */}
          <div
            data-ui
            className="pointer-events-none flex shrink-0 justify-center pb-4 sm:pb-5 tiny:absolute tiny:right-3 tiny:bottom-1 tiny:pb-0"
          >
            <button
              type="button"
              // slow enough to watch the name wind into the spiral
              onClick={() => (flat ? scrollToTarget('#dive') : jumpToPane(0, 3.6, true))}
              className="pointer-events-auto inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line bg-bg py-2 pr-4 pl-5 text-sm font-semibold hover:bg-surface tiny:px-3"
            >
              <span className="tiny:sr-only">Scroll to see his work</span>
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                className="scroll-hint size-5 fill-none stroke-link stroke-[2.5]"
              >
                <path d="M12 5v14m-6-6 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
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
              <PaneCaptions active={scene.pane} onJump={(index) => jumpToPane(index)} />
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
