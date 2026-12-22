/**
 * Live values shared by the scroll timeline, the HUD and the 3D scene. They change every
 * frame, so they live outside React. One object is enough: only one drive exists.
 */
export const driveState = {
  /** From straight above the map (0) down to behind the car (1) */
  dive: 0,
  /** Where the car is, counted in stops: 0 the first, 2.5 halfway from the third to the fourth */
  stop: 0,
  /** Back up to see the whole route, 0 or 1; the camera eases there itself */
  overview: 0,
  /** The finale at the last stop, 0 or 1: night, the building, the camera's circle */
  dream: 0,
  /** When the car pulled up there, from performance.now(). See finale.ts */
  dreamAt: 0,
  /** Counts the fireworks that visitors have asked for */
  cheers: 0,
  /** When the horn was last pressed, from performance.now() */
  honkedAt: -1e6,
  /** Draws one frame for the postcard. Set while the scene is mounted. */
  snapshot: null as (() => HTMLCanvasElement) | null,
};

export const STOP_COUNT = 7;
