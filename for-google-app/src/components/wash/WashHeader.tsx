import { RichText } from '@/components/ui/RichText';
import { SiteLink } from '@/components/ui/SiteLink';
import { WASH } from '@/data/portfolioData';
import type { WashStage } from '@/data/portfolioData';
import { STAGE_COLORS } from './WashCard';

interface WashHeaderProps {
  stages: readonly WashStage[];
  active: number;
}

/** The bar above the picture: the title, the three stages, and what the current one does. */
export function WashHeader({ stages, active }: WashHeaderProps) {
  return (
    <header className="relative z-10 shrink-0 border-b border-line bg-bg px-4 pt-3 pb-3 md:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h2 id="carwash-title" className="text-base font-semibold tracking-tight sm:text-xl">
          {WASH.title}
        </h2>
        <p className="text-xs text-muted">{WASH.note}</p>
      </div>

      <div className="mt-2 grid grid-cols-3 gap-2 md:gap-4" aria-hidden>
        {stages.map((stage, i) => (
          <div
            key={stage.id}
            data-wash-stage={active === i ? 'active' : ''}
            className={`text-xs whitespace-nowrap transition-colors duration-300 sm:text-sm ${
              active === i ? 'font-semibold text-fg' : 'text-muted'
            }`}
          >
            {stage.name}
            <span className="mt-1 block h-1 overflow-hidden rounded-full bg-fg/12">
              <span
                data-wash-bar
                className="block h-full origin-left scale-x-0"
                style={{ background: STAGE_COLORS[i] }}
              />
            </span>
          </div>
        ))}
      </div>

      {/* stacked in one cell, so the bar keeps its height when the caption changes */}
      <div className="mt-2 grid text-sm">
        {stages.map((stage, i) => (
          <p
            key={stage.id}
            className={`col-start-1 row-start-1 flex flex-wrap gap-x-4 transition-[opacity,visibility] duration-300 ${
              active === i ? 'visible opacity-100' : 'invisible opacity-0'
            }`}
          >
            <span aria-hidden>{stage.title}</span>
            {stage.proof?.map(([href, label]) => (
              <SiteLink key={href} href={href} className="text-link">
                {label} →
              </SiteLink>
            ))}
          </p>
        ))}
      </div>

      {/* the picture is a canvas, so its story is also here as text */}
      <ol className="sr-only">
        {stages.map(({ id, name, title, body, points }) => (
          <li key={id}>
            {name}: {title}. {body ? <RichText html={body} /> : points?.join('. ')}
          </li>
        ))}
      </ol>
    </header>
  );
}
