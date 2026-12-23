import { PROJECTS } from '@/data/portfolioData';
import type { ProjectId } from '@/data/portfolioData';

// next/image adds the basePath; a plain <img> doesn't
const BASE = '/for/google';

const IDS: ReadonlySet<string> = new Set(PROJECTS.map(({ id }) => id));
export const isProject = (id: string | undefined): id is ProjectId => !!id && IDS.has(id);

/**
 * A project's still life, on nothing (made by scripts/assets/objects.mjs). Decoration: the words beside it say what it is.
 */
export function ProjectObject({ id, className = '' }: { id: ProjectId; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`${BASE}/objects/${id}.webp`}
      alt=""
      width={480}
      height={480}
      loading="lazy"
      decoding="async"
      className={className}
    />
  );
}
