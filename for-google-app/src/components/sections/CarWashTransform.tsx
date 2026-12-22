'use client';

import dynamic from 'next/dynamic';
import { useLayoutEffect, useRef, useState } from 'react';
import { WashHeader } from '@/components/wash/WashHeader';
import { WashPainter } from '@/components/wash/WashPainter';
import { WashSlider } from '@/components/wash/WashSlider';
import { TALL_SCREEN } from '@/components/wash/sequences';
import type { SequenceId, SequencesReady } from '@/components/wash/sequences';
import { WASH_SCREENS, createWashTimeline } from '@/components/wash/timeline';
import { useRole } from '@/context/RoleContext';
import { WASH } from '@/data/portfolioData';
import { gsap, ScrollTrigger } from '@/lib/gsap';
import { useMediaQuery } from '@/lib/useMediaQuery';

const WashCanvas = dynamic(() => import('@/components/wash/WashCanvas'), { ssr: false });

interface CarWashTransformProps {
  /** The footage found at build time. Without it, the scene is drawn. */
  sequences: SequencesReady;
}

/**
 * #carwash, the start of #history: scrolling draws a beam of light across a desk of raw survey papers and leaves a
 * dashboard behind it. A 2D canvas on purpose, so it never competes with #maps for WebGL.
 */
export function CarWashTransform({ sequences }: CarWashTransformProps) {
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  // where the slider's own box turns from upright to wide
  const small = useMediaQuery('(max-width: 639px)');
  if (!reduced) return <PinnedWash sequences={sequences} />;
  const id: SequenceId = small ? 'mobile' : 'desktop';
  return <WashSlider footage={sequences[id] ? id : null} />;
}

/** Room for the dashboard's own title, and for the dock, which is two rows tall on a phone */
const insets = (width: number) =>
  width < 768 ? { top: 20, bottom: 152 } : { top: 56, bottom: 104 };

function PinnedWash({ sequences }: CarWashTransformProps) {
  const { role } = useRole();
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [footage, setFootage] = useState<SequenceId | null>(null);
  const [painter] = useState(() => new WashPainter());

  useLayoutEffect(() => {
    const [sectionEl, stageEl] = [section.current, stage.current];
    if (!sectionEl || !stageEl) return;
    const find = gsap.utils.selector(stageEl);
    const mm = gsap.matchMedia();
    mm.add({ tall: TALL_SCREEN, any: 'all' }, ({ conditions }) => {
      const id: SequenceId = conditions?.tall ? 'mobile' : 'desktop';
      setFootage(sequences[id] ? id : null);
      ScrollTrigger.create({
        trigger: sectionEl,
        pin: stageEl,
        start: 'top top',
        end: () => `+=${window.innerHeight * WASH_SCREENS}`,
        scrub: 0.8,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        // measured after #maps, whose pin pushes this section down but may be created later
        refreshPriority: -1,
        animation: createWashTimeline({
          bars: find('[data-wash-bar]'),
          onProgress: painter.move,
          onStage: setActive,
        }),
      });
    });
    return () => mm.revert();
  }, [painter, sequences]);

  return (
    <section
      ref={section}
      id="carwash"
      tabIndex={-1}
      aria-labelledby="carwash-title"
      className="outline-none"
    >
      <div ref={stage} className="flex h-svh flex-col overflow-hidden bg-surface text-fg">
        <WashHeader stages={WASH.stages[role]} active={active} />
        <div className="relative min-h-0 flex-1">
          <WashCanvas painter={painter} insets={insets} footage={footage} />
        </div>
      </div>
    </section>
  );
}
