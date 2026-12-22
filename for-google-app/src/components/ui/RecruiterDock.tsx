'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useRole } from '@/context/RoleContext';
import { LINKS } from '@/data/portfolioData';
import { ScrollTrigger } from '@/lib/gsap';
import { cinema, nightfall, useDriveMode } from '@/lib/sceneFlags';
import { RoleToggle } from './RoleToggle';

/**
 * Floating actions for a recruiter. Hidden on #doodle, which has its own. The pinned drive
 * keeps a row free for it; the stop viewer can't, so there it steps aside.
 */
export function RecruiterDock() {
  const { cv } = useRole();
  const [pastHero, setPastHero] = useState(false);
  const [overStops, setOverStops] = useState(false);
  const drive = useDriveMode();
  const dreaming = cinema.use();
  const night = nightfall.use();

  useEffect(() => {
    // onEnter/onLeaveBack rather than isActive: isActive turns false at the very
    // bottom of the page, which would hide the dock there.
    const trigger = ScrollTrigger.create({
      trigger: '#doodle',
      start: 'bottom top',
      onEnter: () => setPastHero(true),
      onLeaveBack: () => setPastHero(false),
    });
    return () => trigger.kill();
  }, []);

  useEffect(() => {
    if (drive) return;
    const trigger = ScrollTrigger.create({
      trigger: '#maps',
      start: 'top bottom',
      end: 'bottom bottom',
      onToggle: ({ isActive }) => setOverStops(isActive),
    });
    return () => {
      trigger.kill();
      setOverStops(false);
    };
  }, [drive]);

  return (
    <AnimatePresence>
      {pastHero && !overStops && !dreaming && (
        <motion.aside
          aria-label="Book a call or get the CV"
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 32 }}
          transition={{ type: 'spring', stiffness: 360, damping: 34 }}
          className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex justify-center px-3"
        >
          <div
            className={`glass pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-[2rem] p-2 text-fg ${
              night ? 'dark' : ''
            }`}
          >
            <RoleToggle compact />
            <div className="flex items-center gap-2">
              <a
                href={cv.href}
                download
                className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm font-semibold whitespace-nowrap hover:bg-fg/6"
              >
                {cv.shortLabel}
              </a>
              <a
                href={LINKS.book}
                target="_blank"
                rel="noopener"
                className="inline-flex min-h-11 items-center rounded-full bg-cta px-5 text-sm font-semibold whitespace-nowrap text-white hover:bg-cta-hover"
              >
                Book 15 min
              </a>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
