'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { SIGNAL_LOST } from '@/data/portfolioData';
import { useTakeover } from '@/lib/takeover';

const EASE = [0.3, 0, 0.1, 1] as const;

/** The signal goes: shutters close over the map. See lib/takeover.ts for the timing. */
export function TakeoverScreen() {
  const kind = useTakeover();
  return (
    <div role="status" data-takeover={kind ?? undefined} className="pointer-events-none">
      <AnimatePresence>
        {kind === 'lost' && (
          <motion.div
            key="lost"
            className="fixed inset-0 z-[70] grid place-items-center"
            exit={{ opacity: 0, transition: { duration: 0.32, ease: 'easeOut' } }}
          >
            {(['top', 'bottom'] as const).map((side) => (
              <motion.div
                key={side}
                aria-hidden
                className="absolute inset-x-0 h-[50.1%] bg-[#04060d]"
                style={{ [side]: 0, originY: side === 'top' ? 0 : 1 }}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ duration: 0.36, ease: EASE }}
              />
            ))}
            <motion.p
              className="relative flex items-center gap-3 px-6 text-lg text-white sm:text-xl"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.22, delay: 0.08 }}
            >
              <span aria-hidden>📶</span>
              <span>
                <b>{SIGNAL_LOST[0]}</b> <span className="text-white/75">{SIGNAL_LOST[1]}</span>
              </span>
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
