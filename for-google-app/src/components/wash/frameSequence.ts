import { SEQUENCES, frameUrl } from './sequences';
import type { SequenceId } from './sequences';

/** Fetched first, all at once, so the opening scroll has its frames */
const HEAD = 20;
/** How many of the rest are in flight together */
const STREAMS = 6;

/**
 * Loads a numbered set of images: the first 20 together, then the rest in the background,
 * spread out first and filled in after.
 * They stay <img> elements, so the browser can drop decoded pixels when memory is short;
 * 120 ImageBitmaps at 1080p would hold close to a gigabyte.
 */
export class FrameSequence {
  readonly count: number;
  private readonly frames: (HTMLImageElement | null)[];
  private readonly pending = new Set<HTMLImageElement>();
  private started = false;
  private settled = 0;
  private disposed = false;

  constructor(
    private readonly id: SequenceId,
    /** A frame arrived, so a better match for the current one may exist */
    private readonly onFrame: () => void,
  ) {
    this.count = SEQUENCES[id].count;
    this.frames = new Array<HTMLImageElement | null>(this.count).fill(null);
  }

  /** `only` limits it to some frames: the before/after slider needs just the two ends. */
  async load(only?: readonly number[]) {
    if (this.started) return;
    this.started = true;
    if (only) {
      await Promise.all(only.map((index) => this.fetch(index)));
      return;
    }
    const head = Math.min(HEAD, this.count);
    await Promise.all(Array.from({ length: head }, (_, index) => this.fetch(index)));

    // every eighth, then the gaps: scrolling fast finds a frame close by from early on
    const rest = [8, 4, 2, 1].flatMap((step) =>
      Array.from({ length: this.count }, (_, i) => i).filter(
        (i) => i >= head && i % step === 0 && (step === 8 || i % (step * 2) !== 0),
      ),
    );
    const stream = async () => {
      while (rest.length && !this.disposed) await this.fetch(rest.shift()!);
    };
    await Promise.all(Array.from({ length: STREAMS }, stream));
  }

  /** Nothing to show yet, but something may still come */
  get waiting() {
    return this.settled === 0;
  }

  /** The loaded frame closest to this one, or -1 while there is none. */
  nearest(index: number): number {
    for (let away = 0; away < this.count; away++) {
      if (this.frames[index - away]) return index - away;
      if (this.frames[index + away]) return index + away;
    }
    return -1;
  }

  image(index: number): HTMLImageElement | null {
    return this.frames[index] ?? null;
  }

  dispose() {
    this.disposed = true;
    this.pending.forEach((image) => (image.src = ''));
    this.pending.clear();
    this.frames.fill(null);
  }

  private async fetch(index: number) {
    if (this.disposed) return;
    const image = new Image();
    image.decoding = 'async';
    this.pending.add(image);
    image.src = frameUrl(this.id, index);
    try {
      await image.decode();
      if (this.disposed) return;
      this.frames[index] = image;
    } catch {
      // a frame that fails is skipped: nearest() finds its neighbour
    } finally {
      this.pending.delete(image);
    }
    if (this.disposed) return;
    this.settled++;
    this.onFrame();
  }
}
