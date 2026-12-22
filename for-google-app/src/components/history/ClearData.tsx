'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Dialog } from '@/components/ui/Dialog';
import { LINKS, QUESTION_COUNT } from '@/data/portfolioData';

const pill =
  'inline-flex min-h-11 cursor-pointer items-center rounded-full px-5 text-sm font-semibold';
const primary = `${pill} bg-cta text-white hover:bg-cta-hover`;
const plain = `${pill} border border-line hover:bg-fg/6`;

/** "Clear browsing data", which turns out not to work on curiosity. */
export function ClearData() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="min-h-11 cursor-pointer text-link"
      >
        Clear browsing data
      </button>
      <AnimatePresence>
        {open && <ClearDialog key="clear" onClose={() => setOpen(false)} />}
      </AnimatePresence>
    </>
  );
}

function ClearDialog({ onClose }: { onClose: () => void }) {
  const titleId = useId();
  const title = useRef<HTMLHeadingElement>(null);
  const [tried, setTried] = useState(false);

  // the button that was pressed is gone, so hand its focus to the new text
  useEffect(() => {
    if (tried) title.current?.focus();
  }, [tried]);

  return (
    <Dialog labelledBy={titleId} onClose={onClose}>
      <h3
        id={titleId}
        ref={title}
        tabIndex={-1}
        className="text-xl font-semibold tracking-tight outline-none"
      >
        {tried ? 'Couldn’t clear “Curiosity”' : 'Clear browsing data'}
      </h3>
      {tried ? (
        <>
          <p className="mt-3 text-pretty">
            It’s still in use. Aditya asks a lot of questions; every entry in this history started
            with one.
          </p>
          <p className="mt-2">Ask him one back?</p>
        </>
      ) : (
        <>
          <p className="mt-1 text-sm text-muted">Time range: All time</p>
          <div className="mt-4 space-y-1">
            {[`Questions he’s asked (${QUESTION_COUNT})`, 'Curiosity'].map((label) => (
              <label key={label} className="flex min-h-11 cursor-pointer items-center gap-3">
                <input type="checkbox" defaultChecked className="size-5 accent-cta" />
                {label}
              </label>
            ))}
          </div>
        </>
      )}
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onClose} className={plain}>
          {tried ? 'Close' : 'Cancel'}
        </button>
        {tried ? (
          <a href={LINKS.book} target="_blank" rel="noopener" className={primary}>
            Book 15 min
          </a>
        ) : (
          <button type="button" onClick={() => setTried(true)} className={primary}>
            Clear data
          </button>
        )}
      </div>
    </Dialog>
  );
}
