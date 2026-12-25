import { STATUS_LABEL } from '@/data/portfolioData';
import type { CaseStatus } from '@/data/portfolioData';

/** Work that is out in the world is green, so it can't be mistaken for a plan */
const DONE = 'bg-[#e6f4ea] text-[#137333] dark:bg-[#1e3a2a] dark:text-[#81c995]';

/** How far a project got. */
export function StatusChip({ status }: { status: CaseStatus }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${
        status === 'live' || status === 'won' ? DONE : 'bg-fg/8 text-fg'
      }`}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}
