'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { LAYER_COLORS, LayerBadge } from '@/components/exploded/LayerBadge';
import { STACK_QUERY } from '@/components/exploded/geometry';
import { Metrics } from '@/components/exploded/Metrics';
import { ResultHeader } from '@/components/exploded/ResultHeader';
import type { ResultHeaderProps } from '@/components/exploded/ResultHeader';
import { Accordion } from '@/components/ui/Accordion';
import { useRole } from '@/context/RoleContext';
import { EXPLODED } from '@/data/portfolioData';
import type { ResultId } from '@/data/portfolioData';
import { useMediaQuery } from '@/lib/useMediaQuery';

const LayerStack = dynamic(() => import('@/components/exploded/LayerStack'), {
  ssr: false,
  // as tall as the pinned stage, so nothing below it moves when it arrives
  loading: () => <div id="exploded" className="h-[300svh] bg-surface" />,
});

/**
 * #exploded: three results, each a stack of four layers from the problem to the outcome.
 * Scrolling takes the stack apart; phones and reduced motion get the layers as an accordion.
 */
export function ExplodedCaseStudy() {
  const { role } = useRole();
  const stacked = useMediaQuery(STACK_QUERY);
  // until the visitor picks one, the pitch decides
  const [picked, setPicked] = useState<ResultId | null>(null);
  const id = picked ?? EXPLODED.first[role];
  const result = EXPLODED.results.find((r) => r.id === id) ?? EXPLODED.results[0];

  const View = stacked ? LayerStack : LayerList;
  return <View result={result} onPick={setPicked} />;
}

function LayerList({ result, onPick }: ResultHeaderProps) {
  return (
    <section id="exploded" aria-labelledby="exploded-title" className="border-t border-line">
      <div className="mx-auto max-w-3xl pt-10 pb-6">
        <ResultHeader result={result} onPick={onPick} />
        <Accordion
          key={result.id}
          level="h3"
          open="problem"
          className="mx-5 border-t-0 md:mx-6"
          items={EXPLODED.layers.map(({ id }, i) => ({
            id,
            heading: (
              <span className="flex flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:gap-3">
                <LayerBadge index={i} />
                <span className="font-semibold">{result.layers[id].title}</span>
              </span>
            ),
            panel: (
              <>
                <p className="mb-3 text-pretty text-muted">{result.layers[id].body}</p>
                <Metrics metrics={result.layers[id].metrics} color={LAYER_COLORS[i]} />
              </>
            ),
          }))}
        />
      </div>
    </section>
  );
}
