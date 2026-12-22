/** Holds how far the wash has got, and passes it on once the canvas has loaded. */
export class WashPainter {
  private draw: ((progress: number) => void) | null = null;

  constructor(private progress = 0) {}

  readonly move = (progress: number) => {
    this.progress = progress;
    this.draw?.(progress);
  };

  /** Draws where it is now, then every move. Returns a way to stop. */
  connect(draw: (progress: number) => void): () => void {
    this.draw = draw;
    draw(this.progress);
    return () => {
      this.draw = null;
    };
  }
}
