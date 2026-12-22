/**
 * Aditya Maps, as data. The flat SVG (MapArt) and the 3D world are both drawn from this
 * file, in the SVG's 1600 x 1000 units, so the camera can start straight above the world
 * and see exactly what the hero's portal was showing.
 */
export type Point = readonly [x: number, y: number];

export const MAP_WIDTH = 1600;
export const MAP_HEIGHT = 1000;

/** The seven stops, in the order of STOPS. Clear of the label in the middle. */
export const STOP_POINTS: readonly Point[] = [
  [330, 780],
  [440, 655],
  [660, 745],
  [910, 700],
  [1160, 640],
  [1270, 440],
  [1130, 250],
];

export const ROUTE_WIDTH = 13;
export const ROAD_WIDTH = 26;
export const MAIN_WIDTH = 30;
/** How far the darker kerb reaches past each side of a road */
export const KERB = 3;

/** Side streets: a grid turned a little, as a repeating tile */
export const BLOCK = { width: 132, height: 92, street: 9, turn: -14 } as const;

/** x, y, width, height, turned with the blocks around the middle of the map */
export const PARKS = [
  [150, 130, 330, 200],
  [980, 60, 210, 150],
  [1020, 800, 380, 170],
  [470, 830, 180, 130],
] as const;
export const PARK_RADIUS = 26;

/** Start and end, far beyond the edges of the flat map */
export const MAIN_ROADS: readonly (readonly [Point, Point])[] = [
  [
    [-1000, 1160],
    [2600, 260],
  ],
  [
    [371, -1000],
    [929, 2000],
  ],
  [
    [1191, -1000],
    [1749, 2000],
  ],
];

export const RIVER_WIDTH = 78;
/** Cubic Béziers: start, two handles, end */
export const RIVER: readonly (readonly [Point, Point, Point, Point])[] = [
  [
    [-1100, 420],
    [-800, 330],
    [-560, 380],
    [-200, 300],
  ],
  [
    [-200, 300],
    [160, 220],
    [330, 440],
    [640, 370],
  ],
  [
    [640, 370],
    [950, 300],
    [1060, 30],
    [1420, 80],
  ],
  [
    [1420, 80],
    [1780, 130],
    [2000, -60],
    [2600, -200],
  ],
];

/**
 * A Catmull-Rom spline through the stops as SVG Béziers. The ends are extrapolated the way
 * THREE.CatmullRomCurve3 does it, so the drawn line and the driven one are the same.
 */
export const ROUTE_PATH = STOP_POINTS.slice(1).reduce(
  (path, p2, i) => {
    const p1 = STOP_POINTS[i];
    const p0 = STOP_POINTS[i - 1] ?? [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]];
    const p3 = STOP_POINTS[i + 2] ?? [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    return `${path}C${[...c1, ...c2, ...p2].map((v) => v.toFixed(2)).join(' ')}`;
  },
  `M${STOP_POINTS[0].join(' ')}`,
);

export const RIVER_PATH =
  `M${RIVER[0][0].join(' ')}` +
  RIVER.map(([, a, b, c]) => `C${[...a, ...b, ...c].join(' ')}`).join('');
export const MAIN_ROADS_PATH = MAIN_ROADS.map(([a, b]) => `M${a.join(' ')}L${b.join(' ')}`).join(
  '',
);
