'use client';

import type { ReactNode } from 'react';
import { RichText } from '@/components/ui/RichText';
import { SiteLink } from '@/components/ui/SiteLink';
import { useRole } from '@/context/RoleContext';
import { LINKS, stopsFor } from '@/data/portfolioData';

interface StopCardProps {
  index: number;
  /** The card can mention what the 3D scene shows */
  scene: boolean;
  /** At the last stop: send a lantern up */
  onLight?: () => void;
  /** Previous and next stop */
  children?: ReactNode;
}

const pill = 'inline-flex min-h-10 items-center rounded-full px-4 text-sm font-semibold';

/** What he did at one stop. The frame around it belongs to whoever shows it. */
export function StopCard({ index, scene, onLight, children }: StopCardProps) {
  const { role, cv } = useRole();
  const stops = stopsFor(role);
  const stop = stops[index];

  return (
    <>
      <p className="flex items-center gap-2 text-sm text-muted">
        <i aria-hidden className="size-2.5 rounded-full" style={{ background: stop.c }} />
        Stop {index + 1} of {stops.length} · {stop.kind}
      </p>
      <h3 className="mt-1.5 text-2xl leading-tight font-semibold tracking-tight">{stop.name}</h3>
      <p className="mt-1 text-sm text-muted">
        {stop.role} · {stop.when}
      </p>
      <p className="mt-3 text-[0.95rem] text-muted [@media(max-height:800px)]:md:hidden">
        “{stop.q}”
      </p>
      <p className="mt-2 text-[0.95rem] leading-relaxed text-pretty">
        <RichText html={stop.did} />
      </p>
      {stop.stats && (
        <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
          {stop.stats.map(([value, label]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="text-xl font-semibold tracking-tight">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {scene && stop.viz && (
        <p className="mt-3 text-sm text-muted [@media(max-height:800px)]:md:hidden">{stop.viz}</p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {stop.proof ? (
          <SiteLink href={stop.proof[0]} className={`${pill} bg-cta text-white hover:bg-cta-hover`}>
            {stop.proof[1]}
            <span className="sr-only"> for {stop.name}</span>
          </SiteLink>
        ) : (
          <>
            <SiteLink href={LINKS.book} className={`${pill} bg-cta text-white hover:bg-cta-hover`}>
              Book 15 min
            </SiteLink>
            {onLight && (
              <button
                type="button"
                onClick={onLight}
                className={`${pill} cursor-pointer gap-1.5 border border-line hover:bg-fg/6`}
              >
                <span aria-hidden>🏮</span> Leave a light
              </button>
            )}
            <a href={cv.href} download className={`${pill} border border-line hover:bg-fg/6`}>
              {cv.shortLabel}
            </a>
          </>
        )}
        {children}
      </div>
    </>
  );
}
