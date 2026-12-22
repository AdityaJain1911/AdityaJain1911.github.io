/**
 * Rendered footage for #carwash, made by scripts/assets/wash.mjs. A build that finds a
 * complete set in public/sequences/ plays it; without one, the scene is drawn instead.
 *
 * Conventions: frame_0001.webp is the raw state and the last frame is the polished one.
 * Any size; each frame is scaled to cover the screen.
 */
export const SEQUENCES = {
  desktop: { dir: 'carwash', count: 120 },
  mobile: { dir: 'carwash-mobile', count: 60 },
} as const;

export type SequenceId = keyof typeof SEQUENCES;
/** Which sets were complete at build time */
export type SequencesReady = Readonly<Record<SequenceId, boolean>>;

/** Phones, and tablets held upright: the wide set would lose half its picture there */
export const TALL_SCREEN = '(max-width: 767px), (max-aspect-ratio: 1/1)';

/** Counted from 0; the file names count from 1 */
export const frameFile = (index: number) => `frame_${String(index + 1).padStart(4, '0')}.webp`;

// next/image adds the basePath; a plain image request doesn't
const BASE = '/for/google';
export const frameUrl = (id: SequenceId, index: number) =>
  `${BASE}/sequences/${SEQUENCES[id].dir}/${frameFile(index)}`;
