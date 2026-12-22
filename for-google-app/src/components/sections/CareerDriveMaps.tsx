'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { DreamSkit, useDream } from '@/components/maps/DreamSkit';
import { DriveHud } from '@/components/maps/DriveHud';
import { MapArt, MapPlate } from '@/components/maps/MapArt';
import { SignalLost, SignalLostStrip } from '@/components/maps/SignalLost';
import { StopCard } from '@/components/maps/StopCard';
import { STOP_COUNT, driveState } from '@/components/maps/driveState';
import type { ModelFile } from '@/components/maps/models';
import { STOP_POINTS } from '@/components/maps/mapLayout';
import { savePostcard } from '@/components/maps/postcard';
import { horn } from '@/components/maps/sound';
import { DRIVE_SCREENS, createDriveTimeline, timeOfStop } from '@/components/maps/timeline';
import { useRole } from '@/context/RoleContext';
import { STOPS, stopsFor } from '@/data/portfolioData';
import { useCanvasSlot } from '@/lib/canvasSlot';
import { gsap, ScrollTrigger } from '@/lib/gsap';
import { nightfall, portalOpen, useDriveMode, webglFailed } from '@/lib/sceneFlags';
import { autoScroll, isTravelling, scrollToTarget } from '@/lib/scroll';
import { takeOver } from '@/lib/takeover';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { visited } from '@/lib/visited';
import { GlBoundary } from '@/components/ui/GlBoundary';

const loadCanvas = () => import('@/components/maps/DriveCanvas');
const DriveCanvas = dynamic(loadCanvas, { ssr: false });

/** A whole auto-drive, about eight seconds a card */
const AUTO_SECONDS = 70;
const TITLE = 'Drive his career · 7 stops';
const LAST = STOP_COUNT - 1;
/** The page still counts as opening, so a link to a section is honoured again after the pin */
const ARRIVING_MS = 6000;
/** Any shorter and the car was only passing through, for example on the way to a link */
const AT_STOP_MS = 350;

/** The car hops and says so; it can be heard once the sound is on */
const honk = () => {
  driveState.honkedAt = performance.now();
  horn();
};

interface CareerDriveMapsProps {
  /** The .glb files present at build time */
  models: readonly ModelFile[];
}

/**
 * #maps: his career as a drive. Wide screens pin it and scroll drives the car; phones,
 * short screens and reduced motion get the same stops as a viewer to step through.
 */
export function CareerDriveMaps({ models }: CareerDriveMapsProps) {
  return useDriveMode() ? <PinnedDrive models={models} /> : <StopViewer models={models} />;
}

/** The section is on screen: outside it, the scene pauses. */
function useOnScreen(ref: RefObject<Element | null>): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => setOn(entry.isIntersecting));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref]);
  return on;
}

/** The page font, once it is ready to be painted into textures. */
function useFontFamily(): string | null {
  const [family, setFamily] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    const resolved = getComputedStyle(document.body).fontFamily;
    const use = () => live && setFamily(resolved);
    document.fonts.load(`700 40px ${resolved}`).then(use, use);
    return () => {
      live = false;
    };
  }, []);
  return family;
}

/* ---------- wide screens: pinned, driven by scrolling ---------- */

function PinnedDrive({ models }: CareerDriveMapsProps) {
  const { role } = useRole();
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const trigger = useRef<ScrollTrigger | null>(null);
  const stopAuto = useRef<(() => void) | null>(null);

  /** The scroll has reached the map, and it sits exactly over the hero's open portal */
  const [entered, setEntered] = useState(false);
  /** Reached before the portal had caught up with the scroll: fade in instead of cutting */
  const [early, setEarly] = useState(false);
  const [ready, setReady] = useState(false);
  /** The camera has left its place straight above the map */
  const [moving, setMoving] = useState(false);
  const [active, setActive] = useState(-1);
  const [last, setLast] = useState(0);
  const [auto, setAuto] = useState(false);
  const [overview, setOverview] = useState(false);
  const [lost, setLost] = useState(false);
  /** The page moves on by itself only the first time: whoever comes back may stay */
  const movedOn = useRef(false);
  const onPlayed = useCallback(() => {
    if (movedOn.current || document.hidden || !trigger.current?.isActive) return;
    movedOn.current = true;
    takeOver('lost');
  }, []);
  const { playing: dreaming, arrive, end: endDream, stay, light } = useDream(onPlayed);

  const family = useFontFamily();
  const opened = portalOpen.use();
  const night = nightfall.use();
  const onScreen = useOnScreen(stage);
  // the hero keeps the page's only WebGL context until its portal has fully opened
  const ownsCanvas = useCanvasSlot('maps', 1, section, entered && opened);
  const showCanvas = ownsCanvas && family !== null;

  useLayoutEffect(() => {
    const [sectionEl, stageEl] = [section.current, stage.current];
    if (!sectionEl || !stageEl) return;
    const mm = gsap.matchMedia();
    mm.add('(min-width: 768px)', () => {
      let wasOut = false;
      const timeline = createDriveTimeline((index, out) => {
        setActive(index);
        setLost(out);
        arrive(index === LAST);
        nightfall.set(index === LAST && !out);
        if (out) endDream();
        // scrolled on past the last stop, by hand
        const st = trigger.current;
        if (out && !wasOut && st?.isActive && st.direction > 0 && !isTravelling()) {
          movedOn.current = true;
          takeOver('lost');
        }
        wasOut = out;
        setMoving(driveState.dive > 0.01);
        if (index >= 0) setLast(index);
        else if (driveState.dive < 0.5) setLast(0);
      });
      trigger.current = ScrollTrigger.create({
        trigger: sectionEl,
        pin: stageEl,
        start: 'top top',
        end: () => `+=${window.innerHeight * DRIVE_SCREENS}`,
        scrub: 1,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        animation: timeline,
      });
      // one pixel early, so a link to #maps, which stops exactly at the top, arrives too
      ScrollTrigger.create({
        trigger: sectionEl,
        start: 'top 1px',
        onEnter: () => {
          setEarly(!portalOpen.get());
          setEntered(true);
        },
        onLeaveBack: () => setEntered(false),
      });
      return () => {
        trigger.current = null;
        nightfall.set(false);
      };
    });
    // this section replaced the viewer, so everything below it has moved
    ScrollTrigger.refresh();
    if (performance.now() < ARRIVING_MS && window.location.hash) {
      document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
    }
    return () => mm.revert();
  }, [arrive, endDream]);

  // the hero has loaded the 3D library by now; fetch the rest while the page is idle
  useEffect(() => {
    const timer = window.setTimeout(loadCanvas, 3000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    driveState.overview = overview ? 1 : 0;
    return () => {
      driveState.overview = 0;
    };
  }, [overview]);

  useEffect(() => () => stopAuto.current?.(), []);

  useEffect(() => {
    if (active < 0) return;
    const timer = window.setTimeout(() => {
      if (trigger.current?.isActive) visited.add(active);
    }, AT_STOP_MS);
    return () => window.clearTimeout(timer);
  }, [active]);

  const goTo = useCallback((index: number) => {
    const st = trigger.current;
    setOverview(false);
    if (st) scrollToTarget(st.start + ((st.end - st.start) * timeOfStop(index)) / DRIVE_SCREENS);
  }, []);

  const toggleAuto = () => {
    if (stopAuto.current) return stopAuto.current();
    const st = trigger.current;
    if (!st) return;
    setOverview(false);
    setAuto(true);
    // from the last stop, start over
    const end = st.start + ((st.end - st.start) * timeOfStop(LAST)) / DRIVE_SCREENS;
    const from = window.scrollY > end - 20 ? st.start : window.scrollY;
    if (from === st.start) window.scrollTo(0, from);
    const seconds = Math.max(1, (AUTO_SECONDS * (end - from)) / (end - st.start));
    stopAuto.current = autoScroll(end, seconds, () => {
      stopAuto.current = null;
      setAuto(false);
    });
  };

  const skip = () => {
    stopAuto.current?.();
    takeOver('lost');
  };

  const shown = overview || dreaming || lost ? -1 : active;
  const quiet = dreaming || lost;

  return (
    // pulled up over the hero's last screen, where its open portal shows this same map
    <section
      ref={section}
      id="maps"
      aria-labelledby="maps-title"
      className="pointer-events-none relative z-10 -mt-[100svh]"
    >
      <div
        ref={stage}
        className={`relative h-svh overflow-hidden bg-map-land text-fg ${
          entered ? 'pointer-events-auto visible opacity-100' : 'invisible opacity-0'
        } ${early && entered ? 'transition-opacity duration-300' : ''}`}
      >
        <h2 id="maps-title" className="sr-only">
          {TITLE}
        </h2>

        {showCanvas && (
          <div className="absolute inset-0">
            <GlBoundary>
              <DriveCanvas
                family={family}
                models={models}
                aside={0.15}
                lite={false}
                still={false}
                // out of coverage, the picture freezes
                running={(onScreen && !lost) || !ready}
                onReady={setReady}
              />
            </GlBoundary>
          </div>
        )}
        {/* the portal's last frame, held until the 3D map is drawn under it and starts to move */}
        <div
          aria-hidden
          className={`pointer-events-none absolute inset-0 bg-map-land transition-opacity duration-300 ${
            showCanvas && ready && moving ? 'opacity-0' : 'opacity-100 duration-0'
          }`}
        >
          <MapArt className="absolute inset-0 size-full" />
          {/* the cards have started: from here a slow connection sees only the map, no title */}
          <MapPlate
            className={`-translate-1/2 scale-130 transition-opacity duration-300 ${moving ? 'opacity-0' : ''}`}
          />
        </div>

        <SignalLost on={lost} />
        <DreamSkit playing={dreaming} onSkip={skip} words="left" />

        {/* three rows that never share space: the bar, the card, and room for the dock */}
        <div
          inert={quiet}
          // on the way back it waits for the film's words to leave
          className={`pointer-events-none absolute inset-0 grid grid-rows-[auto_minmax(0,1fr)_5.5rem] gap-3 px-5 pt-4 text-fg transition-opacity duration-700 *:pointer-events-auto ${
            quiet ? 'opacity-0' : 'delay-500'
          } ${night ? 'dark' : ''}`}
        >
          <div className="relative z-10 justify-self-end">
            <DriveHud
              current={last}
              onStop={goTo}
              auto={auto}
              onAuto={toggleAuto}
              onSkip={skip}
              scene={{
                overview,
                onOverview: () => {
                  stopAuto.current?.();
                  setOverview((o) => !o);
                },
                onPostcard: () => void savePostcard(stopsFor(role)[last]),
                onHonk: honk,
              }}
            />
          </div>
          <div className="pointer-events-none! flex min-h-0 items-end">
            <AnimatePresence mode="wait">
              {shown >= 0 && (
                <motion.article
                  key={shown}
                  aria-label={`Stop ${shown + 1}: ${STOPS[shown].name}`}
                  data-stop-card={shown}
                  // reading it, or about to press something: the page waits
                  onPointerMove={stay}
                  onFocus={stay}
                  initial={{ opacity: 0, x: -28 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20, transition: { duration: 0.16 } }}
                  transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                  className="glass pointer-events-auto max-h-full w-[min(24rem,42vw)] overflow-y-auto rounded-3xl p-6 [@media(max-height:800px)]:w-[min(29rem,max(48vw,26rem))] [@media(max-height:800px)]:p-5"
                >
                  <StopCard index={shown} scene onLight={shown === LAST ? light : undefined}>
                    {shown + 1 < STOP_COUNT && (
                      <button
                        type="button"
                        onClick={() => goTo(shown + 1)}
                        className="inline-flex min-h-10 cursor-pointer items-center rounded-full px-3 text-sm font-semibold text-link hover:bg-fg/6"
                      >
                        Next stop →<span className="sr-only"> {STOPS[shown + 1].name}</span>
                      </button>
                    )}
                  </StopCard>
                </motion.article>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- phones, short screens, reduced motion: step through ---------- */

/** The part of the flat map around one stop, a little lower so its name fits under it */
function around(index: number): string {
  const [x, y] = STOP_POINTS[index];
  return `${x - 420} ${y - 220} 840 520`;
}

const STEP_SECONDS = 7;

function StopViewer({ models }: CareerDriveMapsProps) {
  const { role } = useRole();
  const section = useRef<HTMLElement>(null);
  const picture = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [current, setCurrent] = useState(0);
  const [auto, setAuto] = useState(false);
  const [overview, setOverview] = useState(false);
  const [ready, setReady] = useState(false);
  const movedOn = useRef(false);
  /** Where the page was when the film started, or -1 */
  const watchingFrom = useRef(-1);
  const onPlayed = useCallback(() => {
    // someone who has scrolled since is reading, so leave them to it
    const still = Math.abs(window.scrollY - watchingFrom.current) < 60;
    if (movedOn.current || document.hidden || !still) return;
    movedOn.current = true;
    takeOver('lost');
  }, []);
  const { playing: dreaming, arrive, stay, light } = useDream(onPlayed);

  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const failed = webglFailed.use();
  const phone = useMediaQuery('(max-width: 767px)');
  const family = useFontFamily();
  const onScreen = useOnScreen(picture);
  const ownsCanvas = useCanvasSlot('maps', 1, section, !failed);
  const showCanvas = !failed && ownsCanvas && family !== null;

  const goTo = useCallback(
    (index: number) => {
      const track = list.current;
      const card = track?.children[index] as HTMLElement | undefined;
      if (!track || !card) return;
      setOverview(false);
      track.scrollTo({
        left: card.offsetLeft - (track.clientWidth - card.clientWidth) / 2,
        behavior: reduced ? 'auto' : 'smooth',
      });
    },
    [reduced],
  );

  // the card nearest the middle is the current stop, however it got there
  useEffect(() => {
    const track = list.current;
    if (!track) return;
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const index = [...track.children].indexOf(entry.target);
          setCurrent(index);
          if (index === LAST) watchingFrom.current = window.scrollY;
          arrive(index === LAST, reduced || failed);
        }),
      { root: track, rootMargin: '0px -49% 0px -49%' },
    );
    [...track.children].forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [arrive, reduced, failed]);

  useEffect(() => {
    if (!onScreen) return;
    const timer = window.setTimeout(() => visited.add(current), AT_STOP_MS);
    return () => window.clearTimeout(timer);
  }, [current, onScreen]);

  // and the car drives there
  useEffect(() => {
    const tween = gsap.to(driveState, {
      dive: 1,
      stop: current,
      duration: reduced ? 0 : 1.6,
      ease: 'sine.inOut',
    });
    return () => void tween.kill();
  }, [current, reduced]);

  useEffect(() => {
    driveState.overview = overview ? 1 : 0;
    return () => {
      driveState.overview = 0;
    };
  }, [overview]);

  useEffect(() => {
    if (!auto) return;
    const timer = window.setTimeout(() => {
      if (current + 1 < STOP_COUNT) goTo(current + 1);
      else setAuto(false);
    }, STEP_SECONDS * 1000);
    return () => window.clearTimeout(timer);
  }, [auto, current, goTo]);

  return (
    <section
      ref={section}
      id="maps"
      aria-labelledby="maps-title"
      // continues the hero portal's map surface, then settles into the page
      className="bg-linear-to-b from-map-land to-bg to-[40rem]"
    >
      <div className="mx-auto max-w-5xl pt-14 sm:pt-20">
        <h2
          id="maps-title"
          className="px-5 text-3xl font-semibold tracking-tight sm:px-8 sm:text-4xl"
        >
          {TITLE}
        </h2>
        <div className="relative z-10 mt-6 px-5 sm:px-8">
          <DriveHud
            current={current}
            onStop={goTo}
            auto={auto}
            onAuto={() => {
              if (!auto && current === STOP_COUNT - 1) goTo(0);
              setOverview(false);
              setAuto((a) => !a);
            }}
            onSkip={() => takeOver('lost')}
            scene={
              failed
                ? undefined
                : {
                    overview,
                    onOverview: () => setOverview((o) => !o),
                    onPostcard: () => void savePostcard(stopsFor(role)[current]),
                    onHonk: reduced ? undefined : honk,
                  }
            }
          />
        </div>
        <div className="mt-4 px-5 sm:px-8">
          <div
            ref={picture}
            className="relative h-[42svh] max-h-120 min-h-60 overflow-hidden rounded-3xl bg-map-land"
          >
            {showCanvas && (
              <GlBoundary>
                <DriveCanvas
                  family={family}
                  models={models}
                  aside={0}
                  lite={phone}
                  still={reduced}
                  running={onScreen || !ready}
                  onReady={setReady}
                />
              </GlBoundary>
            )}
            <MapArt
              viewBox={around(current)}
              active={current}
              className={`pointer-events-none absolute inset-0 size-full transition-opacity duration-500 ${
                showCanvas && ready ? 'opacity-0' : ''
              }`}
            />
            <DreamSkit playing={dreaming} onSkip={() => takeOver('lost')} words="top" />
          </div>
        </div>
        <ol
          ref={list}
          tabIndex={0}
          aria-label="Career stops"
          className="relative mt-4 flex snap-x snap-mandatory items-start gap-3 overflow-x-auto px-5 pb-4 [scrollbar-width:none] sm:[mask-image:linear-gradient(90deg,transparent,#000_7%,#000_93%,transparent)] sm:px-[max(10%,calc(50%-15rem))]"
        >
          {STOPS.map((stop, i) => (
            <li
              key={stop.key}
              data-stop-card={i}
              onFocus={i === LAST ? stay : undefined}
              className="w-full shrink-0 snap-center rounded-3xl border border-line bg-bg p-5 sm:w-[min(30rem,80%)] sm:p-6"
            >
              <StopCard
                index={i}
                scene={!failed}
                onLight={i === LAST && !failed ? light : undefined}
              />
            </li>
          ))}
        </ol>
        <div className="flex items-center justify-between gap-4 px-5 sm:px-8">
          <Step label="Previous stop" disabled={current === 0} onClick={() => goTo(current - 1)}>
            ←
          </Step>
          <p aria-live="polite" className="text-sm text-muted">
            {current + 1} of {STOP_COUNT} · <b className="text-fg">{STOPS[current].name}</b>
          </p>
          <Step
            label="Next stop"
            disabled={current === STOP_COUNT - 1}
            onClick={() => goTo(current + 1)}
          >
            →
          </Step>
        </div>
      </div>
      <SignalLostStrip />
    </section>
  );
}

function Step({ label, disabled, onClick, children }: StepProps) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-12 cursor-pointer place-items-center rounded-full border border-line bg-bg text-lg hover:bg-fg/6 disabled:cursor-default disabled:opacity-35"
    >
      {children}
    </button>
  );
}
interface StepProps {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: string;
}
