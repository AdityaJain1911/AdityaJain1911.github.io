'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { DREAM } from '@/data/portfolioData';
import { cinema } from '@/lib/sceneFlags';
import { driveState } from './driveState';
import { FINALE } from './finale';
import { leaveLight } from './lanterns';

const CARD_MS = FINALE.card * 1000;
const HOLD_MS = (FINALE.end - FINALE.card) * 1000;

/**
 * The arrival at the last stop. It plays each time the car pulls up there: the captions, then
 * the card over the finished picture. `onPlayed` runs once that picture has held for a while,
 * unless the visitor left, or `stay` was called because they are busy with the card.
 */
export function useDream(onPlayed: () => void) {
  /** The captions' part, before the card */
  const [playing, setPlaying] = useState(false);
  const there = useRef(false);
  const card = useRef(0);
  const hold = useRef(0);

  const film = useCallback((on: boolean) => {
    window.clearTimeout(card.current);
    cinema.set(on);
    setPlaying(on);
  }, []);
  const stay = useCallback(() => window.clearTimeout(hold.current), []);

  /** Safe to call on every frame: only a change does anything */
  const arrive = useCallback(
    (atLast: boolean, still = false) => {
      if (atLast === there.current) return;
      there.current = atLast;
      driveState.dream = atLast ? 1 : 0;
      if (atLast) driveState.dreamAt = performance.now();
      stay();
      film(atLast && !still);
      if (!atLast || still) return;
      card.current = window.setTimeout(() => {
        film(false);
        hold.current = window.setTimeout(onPlayed, HOLD_MS);
      }, CARD_MS);
    },
    [film, stay, onPlayed],
  );
  const end = useCallback(() => {
    stay();
    film(false);
  }, [film, stay]);
  /** A lantern, and one firework for it */
  const light = useCallback(() => {
    leaveLight();
    driveState.cheers++;
    // they will want to watch it rise
    stay();
  }, [stay]);

  useEffect(
    () => () => {
      window.clearTimeout(card.current);
      window.clearTimeout(hold.current);
      there.current = false;
      driveState.dream = 0;
      cinema.set(false);
    },
    [],
  );

  return { playing, arrive, end, stay, light };
}

const EASE = [0.2, 0.8, 0.2, 1] as const;
const GLOW: CSSProperties = { textShadow: '0 1px 12px rgb(4 6 13 / 0.9), 0 2px 28px #4285f4' };

interface DreamSkitProps {
  playing: boolean;
  onSkip: () => void;
  /** Where the words go so that they stay off the building */
  words: 'left' | 'top';
}

/** Fills its parent, whatever its size: the whole stage, or the small picture on a phone. */
export function DreamSkit({ playing, onSkip, words }: DreamSkitProps) {
  const left = words === 'left';
  return (
    <div
      aria-live="polite"
      className="pointer-events-none absolute inset-0 z-20 text-white"
      style={{ containerType: 'size' }}
    >
      <AnimatePresence>
        {playing && (
          <motion.div
            key="skit"
            className="absolute inset-0 overflow-hidden"
            exit={{ opacity: 0, transition: { duration: 0.5 } }}
          >
            <div
              data-captions
              className={
                left
                  ? 'absolute top-1/2 left-[max(1.25rem,4cqw)] w-[min(27rem,38cqw)] -translate-y-1/2'
                  : 'absolute inset-x-0 top-0 px-4 pt-4 text-center'
              }
            >
              {DREAM.lines.map((text, i) => (
                <motion.p
                  key={text}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.9, delay: FINALE.lines[i], ease: EASE },
                  }}
                  style={GLOW}
                  className={`leading-tight font-semibold tracking-tight text-balance ${
                    left ? 'mb-4 text-[clamp(1.6rem,3.2cqw,2.9rem)]' : 'mb-1 text-lg'
                  }`}
                >
                  {text}
                </motion.p>
              ))}
            </div>
            <motion.button
              type="button"
              onClick={onSkip}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: 0.8, delay: 1 } }}
              className={`pointer-events-auto absolute right-4 min-h-10 cursor-pointer rounded-full border border-white/30 bg-[#04060d]/45 px-4 text-sm font-semibold hover:bg-white/22 ${
                left ? 'top-4' : 'bottom-3'
              }`}
            >
              Skip <span aria-hidden>›</span>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
