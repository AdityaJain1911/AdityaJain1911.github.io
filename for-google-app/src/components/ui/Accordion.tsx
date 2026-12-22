'use client';

import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

export interface AccordionItem {
  id: string;
  heading: ReactNode;
  panel: ReactNode;
}

interface AccordionProps {
  items: readonly AccordionItem[];
  /** The item that starts open */
  open?: string;
  className?: string;
  /** The heading level that fits the page around it */
  level?: 'h3' | 'h4';
}

/** One panel open at a time. */
export function Accordion({
  items,
  open: first,
  className = '',
  level: Heading = 'h4',
}: AccordionProps) {
  const [open, setOpen] = useState(first);
  const base = useId();
  const still = useReducedMotion();

  return (
    <div className={`divide-y divide-line border-y border-line ${className}`}>
      {items.map(({ id, heading, panel }) => {
        const isOpen = id === open;
        const panelId = `${base}-${id}`;
        return (
          <div key={id}>
            <Heading>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={isOpen ? panelId : undefined}
                onClick={() => setOpen(isOpen ? undefined : id)}
                className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-4 py-3 text-left hover:text-link"
              >
                {heading}
                <svg
                  viewBox="0 0 12 12"
                  className={`size-3.5 shrink-0 text-muted transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path d="m2 4 4 4 4-4" />
                </svg>
              </button>
            </Heading>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={panelId}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: still ? 0 : 0.28, ease: [0.2, 0, 0, 1] }}
                  className="overflow-hidden"
                >
                  <div className="pb-4">{panel}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
