'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { lockScroll } from '@/lib/scroll';

interface DialogProps {
  labelledBy: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * A native modal <dialog>, so the browser handles focus, Esc and the inert page behind it.
 * Render it inside <AnimatePresence> to get the exit animation.
 */
export function Dialog({ labelledBy, onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  // layout effect: the cleanup has to run while the dialog is still in the document,
  // so that close() can hand focus back to whatever opened it
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  useEffect(() => lockScroll(), []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // a second quick Esc closes a dialog whatever onCancel says
      onClose={(e) => !e.currentTarget.open && onClose()}
      data-lenis-prevent
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-transparent text-fg backdrop:bg-transparent"
    >
      <motion.div
        aria-hidden
        className="fixed inset-0 bg-black/45"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
      />
      <div
        className="relative flex min-h-full items-end justify-center p-3 sm:items-center sm:p-6"
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <motion.div
          className="w-full max-w-lg rounded-3xl bg-bg p-6 shadow-2xl sm:p-8 dark:ring-1 dark:ring-line"
          initial={{ opacity: 0, y: 40, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.98, transition: { duration: 0.16 } }}
          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
        >
          {children}
        </motion.div>
      </div>
    </dialog>
  );
}
