import { CASE_PROOF } from '@/data/portfolioData';
import type { ProjectId } from '@/data/portfolioData';
import { StatusChip } from './StatusChip';

/** How far a project got, and which part of it was his. */
export function CasePart({ id, className = '' }: { id: ProjectId; className?: string }) {
  const { status, part } = CASE_PROOF[id];
  return (
    <p className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-sm ${className}`}>
      <StatusChip status={status} />
      <span>
        <span className="text-muted">His part:</span> {part}
      </span>
    </p>
  );
}
