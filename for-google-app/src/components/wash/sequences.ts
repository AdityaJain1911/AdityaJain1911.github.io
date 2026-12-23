/**
 * Rendered footage for #carwash, made by scripts/assets/wash.mjs. A build that finds a
 * complete set in public/sequences/ plays it; without one, the scene is drawn instead.
 *
 * Conventions: frame_0001.webp is the raw state and the last frame is the polished one.
 * Any size; each frame is scaled to cover the screen. The four result cards are filmed blank:
 * cards.json says where they are, and WashResults writes on them.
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

/** The files a set needs, all of them */
export const sequenceFiles = (id: SequenceId): string[] => [
  'cards.json',
  ...Array.from({ length: SEQUENCES[id].count }, (_, i) => frameFile(i)),
];

/**
 * How strongly the writing shows, how far the card is from the camera, then x and y of its
 * corners, clockwise from the top left, as shares of the picture
 */
export type CardPlace = readonly [shown: number, depth: number, ...corners: number[]];
export interface CardPlaces {
  /** Width and height of a card, in the film's own units */
  tile: readonly [number, number];
  frames: readonly (readonly (CardPlace | null)[])[];
}

// next/image adds the basePath; a plain image request doesn't
const BASE = '/for/google';
const urlOf = (id: SequenceId, file: string) => `${BASE}/sequences/${SEQUENCES[id].dir}/${file}`;
export const frameUrl = (id: SequenceId, index: number) => urlOf(id, frameFile(index));
export const cardsUrl = (id: SequenceId) => urlOf(id, 'cards.json');
