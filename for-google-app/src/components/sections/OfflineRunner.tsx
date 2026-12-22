'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { GameState, RunnerGame } from '@/components/runner/game';
import { SiteLink } from '@/components/ui/SiteLink';
import { PROBLEMS, SIGNAL_BACK } from '@/data/portfolioData';
import type { Problem } from '@/data/portfolioData';
import { CONNECTED, reconnect, takeOver, useTakeover } from '@/lib/takeover';
import { useMediaQuery } from '@/lib/useMediaQuery';

const RunnerCanvas = dynamic(() => import('@/components/runner/RunnerCanvas'), { ssr: false });

const TOTAL = PROBLEMS.length;
const LOAD = CONNECTED.load / 1000;
/** The sheet arrives a moment before the page jumps behind it */
const WIPE = (CONNECTED.jump - CONNECTED.load) / 1000 - 0.03;
const button =
  'inline-flex min-h-11 cursor-pointer items-center rounded-full px-5 text-sm font-semibold whitespace-nowrap';
const primary = `${button} bg-cta text-white hover:bg-cta-hover`;
const GREEN = 'bg-[#e6f4ea] text-[#137333] dark:bg-[#1e3a2a] dark:text-[#81c995]';
const plain = `${button} border border-line hover:bg-fg/6`;

/**
 * #offline: the road ran out, so the page does what a browser does without a signal. Every
 * problem he jumps in the game opens how he solved it; the auto-run opens all of them. Then
 * the signal is back, and this same view loads #history like a page.
 */
export function OfflineRunner() {
  const game = useRef<RunnerGame | null>(null);
  const [state, setState] = useState<GameState>('ready');
  const [hit, setHit] = useState<Problem | null>(null);
  const [crashed, setCrashed] = useState(false);
  const [auto, setAuto] = useState(false);
  const [unlocked, setUnlocked] = useState<readonly string[]>([]);
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const connecting = useTakeover() === 'connected';
  const view = useRef<HTMLDivElement>(null);
  /** Where the game is on the screen, as a clip-path: the reload starts from there */
  const [from, setFrom] = useState('inset(0px)');
  const stay = useRef<(() => void) | null>(null);
  useEffect(() => () => stay.current?.(), []);

  const measure = useCallback(() => {
    const box = view.current?.getBoundingClientRect();
    if (!box) return;
    const edges = [
      box.top,
      window.innerWidth - box.right,
      window.innerHeight - box.bottom,
      box.left,
    ].map((edge) => `${Math.max(0, Math.round(edge))}px`);
    setFrom(`inset(${edges.join(' ')} round 16px)`);
  }, []);

  const onState = useCallback(
    (next: GameState, problem: Problem | null) => {
      setState(next);
      setHit(problem);
      setAuto(game.current?.auto ?? false);
      if (next === 'over') setCrashed(true);
      if (next === 'done') {
        measure();
        stay.current = reconnect();
      }
    },
    [measure],
  );
  const onUnlock = useCallback(({ id }: Problem) => setUnlocked((list) => [...list, id]), []);

  /** A plain link, still, for a new tab or a page whose script never came */
  const toHistory = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    // the smooth scrolling listens for links as well
    e.stopPropagation();
    game.current?.pause();
    measure();
    takeOver('connected');
  };

  const all = unlocked.length === TOTAL;
  const online = all || connecting;
  // with reduced motion the run itself is what to avoid, so the answers simply open
  const autoRun = () => (reduced ? game.current?.finish() : game.current?.autoRun());
  const latest = PROBLEMS.find(({ id }) => id === unlocked[unlocked.length - 1]);

  return (
    <section
      id="offline"
      tabIndex={-1}
      aria-labelledby="offline-title"
      className="border-b border-line bg-bg outline-none"
    >
      <div className="mx-auto max-w-5xl px-5 pt-14 pb-20 sm:px-8">
        <p
          className={`flex gap-2.5 rounded-xl px-4 py-3 text-sm transition-colors duration-300 ${
            online ? GREEN : 'bg-surface text-muted'
          }`}
        >
          <span aria-hidden>📶</span>
          {/* both in one cell, so nothing below moves when the signal comes back */}
          <span className="grid *:col-start-1 *:row-start-1">
            <span className={online ? 'invisible' : ''}>
              <b className="text-fg">No signal.</b> The road to that stop isn’t built yet. Until it
              is, Aditya’s still online.
            </span>
            <span className={online ? '' : 'invisible'}>
              <b>Signal’s back.</b> Aditya’s still online.
            </span>
          </span>
        </p>

        <div
          ref={view}
          role="application"
          tabIndex={0}
          aria-label="Runner game: press Space or tap to jump"
          onPointerDown={(e) => {
            if ((e.target as Element).closest('button, a')) return;
            game.current?.input();
          }}
          className="relative mt-4 h-60 cursor-pointer touch-manipulation overflow-hidden rounded-2xl border border-line bg-bg select-none"
        >
          <motion.div
            className="absolute inset-0"
            initial={false}
            animate={connecting ? { opacity: 0, scale: 0.92 } : { opacity: 1, scale: 1 }}
            transition={
              connecting
                ? { duration: 0.45, delay: LOAD - 0.45, ease: 'easeIn' }
                : { duration: 0.25 }
            }
          >
            <RunnerCanvas gameRef={game} onState={onState} onUnlock={onUnlock} />
          </motion.div>
          <AnimatePresence>
            {state === 'running' && latest && (
              <motion.p
                key={latest.id}
                role="status"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.1 } }}
                className="absolute top-2.5 left-3 max-w-[60%] truncate rounded-full bg-[#202124] px-3 py-1.5 text-xs text-white"
              >
                Unlocked: {latest.t}
              </motion.p>
            )}
          </AnimatePresence>
          {state !== 'running' && !connecting && (
            <Overlay key={state} late={state === 'over' || state === 'done'}>
              {all ? (
                <>
                  <b>All 9 problems cleared. The internet’s back.</b>
                  <a href="#history" onClick={toHistory} className={primary}>
                    See his history
                  </a>
                </>
              ) : state === 'over' && hit ? (
                <>
                  <b>You hit “{hit.p}”.</b>
                  <p className="max-w-md text-sm text-pretty text-muted">
                    Aditya cleared it: {hit.d}
                  </p>
                  <button type="button" onClick={() => game.current?.start()} className={primary}>
                    Run again
                  </button>
                </>
              ) : state === 'paused' ? (
                <>
                  <b>Paused</b>
                  <p className="text-sm text-muted">Tap or press Space to keep running.</p>
                </>
              ) : (
                <>
                  <b>
                    <span className="hidden pointer-fine:inline">Press Space or click to run</span>
                    <span className="pointer-fine:hidden">Tap to run</span>
                  </b>
                  <p className="text-sm text-muted">
                    Each problem you jump unlocks how Aditya solved it.
                  </p>
                </>
              )}
            </Overlay>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <Status online={online} loading={connecting} />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={autoRun}
              disabled={all || (state === 'running' && auto)}
              className={`${primary} disabled:cursor-default disabled:opacity-45 disabled:hover:bg-cta`}
            >
              Auto-Run 9 Solutions (5s)
            </button>
            <a href="#history" onClick={toHistory} className={plain}>
              Skip to his history
            </a>
          </div>
        </div>

        <h3 className="mt-8 font-semibold">
          Unlocked so far{' '}
          <span className="font-normal text-muted tabular-nums">
            {unlocked.length} of {TOTAL}
          </span>
        </h3>
        <ul className="mt-3 grid grid-cols-2 gap-2.5 md:grid-cols-3">
          {PROBLEMS.map((problem) => (
            <SolutionCard
              key={problem.id}
              problem={problem}
              open={unlocked.includes(problem.id)}
              hint={!crashed}
            />
          ))}
        </ul>
      </div>
      <Reload on={connecting} from={from} />
    </section>
  );
}

/** What the browser says about the connection: the error page's title, flipped to green */
function Status({ online, loading }: { online: boolean; loading: boolean }) {
  return (
    // a fixed share of the row and room for two lines, so the longer title moves nothing
    <div role="status" className="min-h-23 min-w-72 flex-1">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={online ? 'online' : 'offline'}
          style={{ transformPerspective: 700 }}
          initial={{ rotateX: 80, opacity: 0 }}
          animate={{ rotateX: 0, opacity: 1, transition: { duration: 0.18, ease: 'easeOut' } }}
          exit={{ rotateX: -80, opacity: 0, transition: { duration: 0.1, ease: 'easeIn' } }}
        >
          <h2
            id="offline-title"
            className={`text-2xl font-semibold tracking-tight ${
              online ? 'text-[#137333] dark:text-[#81c995]' : ''
            }`}
          >
            {online ? (
              <>
                <span aria-hidden>✓</span> {SIGNAL_BACK[0]}
                {loading && ` · ${SIGNAL_BACK[1]}`}
              </>
            ) : (
              'No internet'
            )}
          </h2>
          <p className="mt-1 text-muted">Lucky for you, Aditya’s still online.</p>
          {!online && <p className="mt-2 font-mono text-xs text-muted">ERR_INTERVIEW_NOT_BOOKED</p>}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/**
 * The browser loading #history: a bar along the top of the window, then a blank sheet that
 * grows out of the game until it covers the page, under the dock. lib/takeover.ts jumps then.
 */
function Reload({ on, from }: { on: boolean; from: string }) {
  return (
    <AnimatePresence>
      {on && (
        <motion.div
          key="reload"
          aria-hidden
          data-reload
          className="pointer-events-none fixed inset-0 z-40"
          exit={{ opacity: 0, transition: { duration: 0.28, ease: 'easeOut' } }}
        >
          <motion.div
            className="absolute inset-0 bg-bg"
            initial={{ clipPath: from, opacity: 0 }}
            animate={{ clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1 }}
            transition={{
              clipPath: { duration: WIPE, delay: LOAD, ease: [0.4, 0, 0.2, 1] },
              opacity: { duration: 0.05, delay: LOAD - 0.05 },
            }}
          />
          <motion.div
            className="absolute inset-x-0 top-0 h-[3px] origin-left bg-google-blue"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: LOAD, ease: [0.3, 0.1, 0.4, 1] }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Overlay({ late, children }: { late: boolean; children: ReactNode }) {
  return (
    <motion.div
      aria-live="polite"
      // after a crash or the last jump, let that land first
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.3, delay: late ? 0.4 : 0 } }}
      className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-bg/85 p-4 text-center"
    >
      {children}
    </motion.div>
  );
}

function SolutionCard({ problem, open, hint }: SolutionCardProps) {
  if (!open) {
    return (
      <li className="min-h-26 rounded-xl border border-dashed border-line p-3 text-sm text-muted">
        <span className="sr-only">Locked: </span>
        {problem.p}
        {hint && <span className="mt-1 block text-xs">Jump it in the game to unlock</span>}
      </li>
    );
  }
  return (
    <motion.li
      data-unlocked
      initial={{ rotateX: -80, opacity: 0.3 }}
      animate={{ rotateX: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 320, damping: 26 }}
      style={{ transformPerspective: 700 }}
      className="min-h-26 rounded-xl border border-line bg-bg p-3 text-sm shadow-sm dark:bg-surface"
    >
      <s className="block text-xs text-muted">{problem.p}</s>
      <b className="mt-0.5 block">{problem.t}</b>
      <span className="text-[0.8125rem] text-pretty">{problem.d}</span>{' '}
      <SiteLink href={problem.href} className="text-[0.8125rem] whitespace-nowrap text-link">
        {problem.l} →<span className="sr-only"> {problem.t}</span>
      </SiteLink>
    </motion.li>
  );
}
interface SolutionCardProps {
  problem: Problem;
  open: boolean;
  hint: boolean;
}
