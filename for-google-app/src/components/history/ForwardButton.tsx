'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useRole } from '@/context/RoleContext';
import { referralFor } from '@/data/portfolioData';

/** Copies a referral that is ready to paste into a chat or an email. */
export function ForwardButton({ className }: { className: string }) {
  const { role } = useRole();
  const [copied, setCopied] = useState(false);
  /** The browser refused the clipboard: show the text, selected, instead */
  const [manual, setManual] = useState(false);
  const timer = useRef(0);
  const text = referralFor(role);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setManual(false);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setManual(true);
    }
  };

  return (
    <>
      <button type="button" onClick={copy} className={className}>
        Forward to a colleague
      </button>
      {manual && (
        <label className="mt-2 block basis-full text-xs text-muted">
          Your browser blocked copying. Copy it from here:
          <textarea
            readOnly
            autoFocus
            value={text}
            rows={9}
            onFocus={(e) => e.currentTarget.select()}
            className="mt-1.5 w-full rounded-xl border border-line bg-surface p-3 text-sm text-fg"
          />
        </label>
      )}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-40 z-50 flex justify-center px-4 sm:bottom-28"
      >
        <AnimatePresence>
          {copied && (
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="rounded-full bg-[#202124] px-5 py-3 text-sm text-white shadow-xl dark:bg-[#e8eaed] dark:text-[#202124]"
            >
              <b>Copied!</b> Paste it into a chat or an email.
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
