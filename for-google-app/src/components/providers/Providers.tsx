'use client';

import type { ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';
import { RoleProvider } from '@/context/RoleContext';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <RoleProvider>{children}</RoleProvider>
    </MotionConfig>
  );
}
