'use client';

import type { ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';
import { RoleProvider } from '@/context/RoleContext';
import { SmoothScrollProvider } from './SmoothScrollProvider';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <RoleProvider>
        <SmoothScrollProvider>{children}</SmoothScrollProvider>
      </RoleProvider>
    </MotionConfig>
  );
}
