import { EXPLODED } from '@/data/portfolioData';

/** One colour a layer, in the order of EXPLODED.layers */
export const LAYER_COLORS = [
  'var(--google-red)',
  'var(--google-yellow)',
  'var(--google-blue)',
  'var(--google-green)',
] as const;

export function LayerBadge({ index }: { index: number }) {
  return (
    <span
      className="inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap"
      style={{ background: `color-mix(in srgb, ${LAYER_COLORS[index]} 18%, transparent)` }}
    >
      <i aria-hidden className="size-2 rounded-full" style={{ background: LAYER_COLORS[index] }} />
      {EXPLODED.layers[index].name}
    </span>
  );
}
