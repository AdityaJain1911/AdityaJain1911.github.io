import { SiteLink } from '@/components/ui/SiteLink';
import { useRole } from '@/context/RoleContext';
import { EXPLODED } from '@/data/portfolioData';
import type { Result, ResultId } from '@/data/portfolioData';

export interface ResultHeaderProps {
  result: Result;
  onPick: (id: ResultId) => void;
}

/** The title, the project switcher, and what the filled-in numbers mean. */
export function ResultHeader({ result, onPick }: ResultHeaderProps) {
  const { copy } = useRole();
  return (
    <header className="shrink-0 border-b border-line bg-bg px-5 py-4 md:px-6 md:py-3">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2 id="exploded-title" className="text-2xl font-semibold tracking-tight md:text-xl">
          {EXPLODED.title}
        </h2>
        <div role="group" aria-label="Project" className="flex flex-wrap gap-1.5">
          {EXPLODED.results.map(({ id, name }) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === result.id}
              onClick={() => onPick(id)}
              className="min-h-11 cursor-pointer rounded-full border border-line px-4 text-sm font-semibold whitespace-nowrap hover:bg-fg/6 aria-pressed:border-cta aria-pressed:bg-cta aria-pressed:text-white md:min-h-9"
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap justify-between gap-x-6 gap-y-1 text-sm text-muted">
        <p>
          {result.where} · Filled-in numbers matter most for {copy.name}
        </p>
        <SiteLink href={result.proof[0]} className="text-link">
          {result.proof[1]} →<span className="sr-only"> {result.name}</span>
        </SiteLink>
      </div>
    </header>
  );
}
