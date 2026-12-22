import {
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  CubicBezierCurve,
  Shape,
  ShapeGeometry,
  Vector2,
} from 'three';
import type { Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BLOCK, MAIN_ROADS, MAP_HEIGHT, MAP_WIDTH, PARKS, PARK_RADIUS, RIVER } from './mapLayout';
import type { Point } from './mapLayout';
import { UNIT, curve, toWorld } from './route';

/** A flat band along a line of ground points. Six indices a segment, start to end. */
export function band(line: readonly Vector3[], width: number): BufferGeometry {
  const half = width / UNIT / 2;
  const position = new Float32Array(line.length * 6);
  const index: number[] = [];
  line.forEach((p, i) => {
    const a = line[Math.max(0, i - 1)];
    const b = line[Math.min(line.length - 1, i + 1)];
    const length = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const nx = (-(b.z - a.z) / length) * half;
    const nz = ((b.x - a.x) / length) * half;
    position.set([p.x - nx, 0, p.z - nz, p.x + nx, 0, p.z + nz], i * 6);
    if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setIndex(index);
  return geometry;
}

export const ROUTE_SEGMENTS = 600;
export const routeLine = () => curve.getSpacedPoints(ROUTE_SEGMENTS);

export function riverLine(): Vector3[] {
  return RIVER.flatMap((points, i) => {
    const [a, b, c, d] = points.map(([x, y]) => new Vector2(x, y));
    const line = new CubicBezierCurve(a, b, c, d).getPoints(40);
    return line.slice(i ? 1 : 0).map((p) => toWorld([p.x, p.y]));
  });
}

export const mainRoads = (width: number) =>
  mergeGeometries(MAIN_ROADS.map(([a, b]) => band([toWorld(a), toWorld(b)], width)));

const TURN = (BLOCK.turn * Math.PI) / 180;
const turned = ([x, y]: Point, angle: number, [cx, cy]: Point = [0, 0]): Point => [
  cx + (x - cx) * Math.cos(angle) - (y - cy) * Math.sin(angle),
  cy + (x - cx) * Math.sin(angle) + (y - cy) * Math.cos(angle),
];
/** From the street grid's own axes to the map, and to world radians */
export const fromGrid = (p: Point) => turned(p, TURN);
export const GRID_ROTATION = -TURN;

const MIDDLE: Point = [MAP_WIDTH / 2, MAP_HEIGHT / 2];
export const inPark = (p: Point, margin = 0) => {
  const [x, y] = turned(p, -TURN, MIDDLE);
  return PARKS.some(
    ([px, py, w, h]) =>
      x > px - margin && x < px + w + margin && y > py - margin && y < py + h + margin,
  );
};
export const parkPoint = (park: number, u: number, v: number): Point => {
  const [x, y, w, h] = PARKS[park];
  return turned([x + 16 + u * (w - 32), y + 16 + v * (h - 32)], TURN, MIDDLE);
};

/** Which blocks of the grid to draw and build on: well past the flat map's edges */
export const GRID = { x0: -9, x1: 20, y0: -9, y1: 25 } as const;

export function streets(): BufferGeometry {
  const { width, height, street } = BLOCK;
  const { x0, x1, y0, y1 } = GRID;
  const lines: BufferGeometry[] = [];
  const line = (a: Point, b: Point) =>
    lines.push(band([toWorld(fromGrid(a)), toWorld(fromGrid(b))], street));
  for (let i = x0; i <= x1; i++) {
    const x = i * width + street / 2;
    line([x, y0 * height], [x, y1 * height]);
  }
  for (let j = y0; j <= y1; j++) {
    const y = j * height + street / 2;
    line([x0 * width, y], [x1 * width, y]);
  }
  return mergeGeometries(lines);
}

export function parks(): BufferGeometry {
  return mergeGeometries(
    PARKS.map(([x, y, w, h]) => {
      const r = PARK_RADIUS;
      const shape = new Shape()
        .moveTo(x + r, y)
        .lineTo(x + w - r, y)
        .absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false)
        .lineTo(x + w, y + h - r)
        .absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false)
        .lineTo(x + r, y + h)
        .absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false)
        .lineTo(x, y + r)
        .absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
      const flat = new ShapeGeometry(shape, 6);
      const position = flat.attributes.position;
      for (let i = 0; i < position.count; i++) {
        const p = toWorld(turned([position.getX(i), position.getY(i)], TURN, MIDDLE));
        position.setXYZ(i, p.x, 0, p.z);
      }
      flat.deleteAttribute('normal');
      flat.deleteAttribute('uv');
      return flat;
    }),
  );
}

export function discs(points: readonly Vector3[], radius: number): BufferGeometry {
  return mergeGeometries(
    points.map((p) =>
      new CircleGeometry(radius / UNIT, 32).rotateX(-Math.PI / 2).translate(p.x, 0, p.z),
    ),
  );
}
