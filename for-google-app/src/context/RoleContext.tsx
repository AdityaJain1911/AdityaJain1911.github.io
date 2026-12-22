'use client';

import { createContext, use, useCallback, useMemo, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { CV, DEFAULT_ROLE, ROLE_COPY } from '@/data/portfolioData';
import type { Cv, Role, RoleCopy } from '@/data/portfolioData';

// The URL is the single source of truth. Shared links (for/google/fo/ redirects to
// ?mode=fo) already use this parameter, so it has to keep working.
const PARAM = 'mode';
const CHIEF_OF_STAFF = 'fo';

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('popstate', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('popstate', listener);
  };
}

const readRole = (): Role =>
  new URLSearchParams(window.location.search).get(PARAM) === CHIEF_OF_STAFF
    ? 'chief-of-staff'
    : 'people-ops';

const serverRole = (): Role => DEFAULT_ROLE;

function writeRole(role: Role) {
  const url = new URL(window.location.href);
  if (role === 'chief-of-staff') url.searchParams.set(PARAM, CHIEF_OF_STAFF);
  else url.searchParams.delete(PARAM);
  window.history.replaceState(null, '', url);
  listeners.forEach((listener) => listener());
}

interface RoleContextValue {
  role: Role;
  setRole: (role: Role) => void;
  /** Copy for the active role */
  copy: RoleCopy;
  /** The CV for the active role */
  cv: Cv;
}

const RoleContext = createContext<RoleContextValue | null>(null);

export function RoleProvider({ children }: { children: ReactNode }) {
  const role = useSyncExternalStore(subscribe, readRole, serverRole);
  const setRole = useCallback((next: Role) => writeRole(next), []);
  const value = useMemo(
    () => ({ role, setRole, copy: ROLE_COPY[role], cv: CV[role] }),
    [role, setRole],
  );
  return <RoleContext value={value}>{children}</RoleContext>;
}

export function useRole(): RoleContextValue {
  const value = use(RoleContext);
  if (!value) throw new Error('useRole must be used inside <RoleProvider>');
  return value;
}
