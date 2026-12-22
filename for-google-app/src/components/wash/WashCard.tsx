import { RichText } from '@/components/ui/RichText';
import { SiteLink } from '@/components/ui/SiteLink';
import type { WashStage } from '@/data/portfolioData';

/** One colour a stage, shared by the card and the progress bar */
export const STAGE_COLORS = ['var(--google-red)', 'var(--google-blue)', 'var(--google-green)'];

/** What happens at one stage. The frame around it belongs to whoever shows it. */
export function WashCard({ stage, index }: { stage: WashStage; index: number }) {
  return (
    <>
      <p className="flex items-center gap-2 text-sm text-muted">
        <i
          aria-hidden
          className="size-2.5 rounded-full"
          style={{ background: STAGE_COLORS[index] }}
        />
        {stage.name}
      </p>
      <h3 className="mt-1.5 text-lg leading-tight font-semibold tracking-tight sm:text-2xl">
        {stage.title}
      </h3>
      {stage.body && (
        <p className="mt-2 text-sm leading-relaxed text-pretty sm:text-[0.95rem]">
          <RichText html={stage.body} />
        </p>
      )}
      {stage.points && (
        <ul className="mt-3 space-y-1.5 text-sm sm:text-[0.95rem]">
          {stage.points.map((point) => (
            <li key={point} className="flex gap-2.5">
              <svg
                viewBox="0 0 16 16"
                className="mt-0.5 size-4 shrink-0 text-link"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="m3 8.500 3.200 3.200L13 5" />
              </svg>
              {point}
            </li>
          ))}
        </ul>
      )}
      {stage.stats && (
        <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2 sm:mt-4">
          {stage.stats.map(([value, label]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="text-lg font-semibold tracking-tight sm:text-xl">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {stage.proof && (
        <div className="mt-3 flex flex-wrap gap-2 sm:mt-4">
          {stage.proof.map(([href, label], i) => (
            <SiteLink
              key={href}
              href={href}
              className={`inline-flex min-h-10 items-center rounded-full px-4 text-sm font-semibold ${
                i ? 'border border-line hover:bg-fg/6' : 'bg-cta text-white hover:bg-cta-hover'
              }`}
            >
              {label}
            </SiteLink>
          ))}
        </div>
      )}
    </>
  );
}
