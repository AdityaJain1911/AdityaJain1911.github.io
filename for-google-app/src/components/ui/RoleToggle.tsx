'use client';

import { useId } from 'react';
import { motion } from 'framer-motion';
import { useRole } from '@/context/RoleContext';
import { ROLES, ROLE_COPY } from '@/data/portfolioData';

/** `compact` swaps the full role names for short ones. */
export function RoleToggle({ compact = false }: { compact?: boolean }) {
  const { role, setRole } = useRole();
  const pillId = useId();

  return (
    <div
      role="group"
      aria-label="Which role this page pitches"
      className="inline-flex rounded-full bg-fg/8 p-1"
    >
      {ROLES.map((r) => {
        const active = r === role;
        const { name, shortName } = ROLE_COPY[r];
        return (
          <button
            key={r}
            type="button"
            aria-pressed={active}
            onClick={() => setRole(r)}
            className={`relative min-h-9 cursor-pointer rounded-full px-3 text-xs font-semibold whitespace-nowrap sm:px-4 sm:text-sm ${
              active ? 'text-fg' : 'text-muted hover:text-fg'
            }`}
          >
            {active && (
              <motion.span
                layoutId={pillId}
                className="absolute inset-0 rounded-full bg-raised shadow-sm"
                transition={{ type: 'spring', stiffness: 480, damping: 38 }}
              />
            )}
            <span className="relative">{compact ? shortName : name}</span>
          </button>
        );
      })}
    </div>
  );
}
