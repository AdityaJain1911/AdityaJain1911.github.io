// Shapes for the miniature models: rounded clay blocks, arches and lofts, one colour each.
// Pieces are welded into one mesh per material, with soft shadows baked into the colours.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  IcosahedronGeometry,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Path,
  PlaneGeometry,
  Ray,
  Shape,
  Vector2,
  Vector3,
} from 'three';
import { TessellateModifier } from 'three/examples/jsm/modifiers/TessellateModifier.js';
import {
  mergeGeometries,
  mergeVertices,
  toCreasedNormals,
} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshBVH } from 'three-mesh-bvh';

/**
 * The names are a contract with src/components/maps/modelFinishes.ts, which swaps these for the
 * city's own materials. As they are, they look right in any other viewer.
 */
const MATERIALS = {
  clay: { roughness: 0.9 },
  paint: { roughness: 0.25 },
  window: { roughness: 0.2 },
  glass: { roughness: 0.08, transparent: true, opacity: 0.34 },
};

const material = (name) => {
  // lamps and lit rooms are always at full colour
  const made =
    name === 'glow'
      ? new MeshBasicMaterial({ vertexColors: true })
      : new MeshStandardMaterial({ vertexColors: true, metalness: 0, ...MATERIALS[name] });
  made.name = name;
  return made;
};

/** Grid lines from -half to half, with one a bevel away from each end */
function lines(size, bevel, step) {
  const inner = size / 2 - bevel;
  const parts = Math.max(1, Math.round((inner * 2) / step));
  const middle = Array.from({ length: parts + 1 }, (_, i) => -inner + (i / parts) * inner * 2);
  return bevel ? [-size / 2, ...middle, size / 2] : middle;
}

/** A box with softly rounded edges, cut finely enough to hold baked shadows. bevel 0: sharp. */
export function roundedBox(w, h, d, bevel = 0.05, step = 0.6) {
  const r = Math.min(bevel, w / 2.01, h / 2.01, d / 2.01);
  const size = [w, h, d];
  const grid = size.map((s) => lines(s, r, step));
  const position = [];
  const normal = [];
  const at = new Vector3();
  const out = new Vector3();
  for (let axis = 0; axis < 3; axis++) {
    const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
    for (const side of [-1, 1]) {
      const corner = (i, j) => {
        const p = [0, 0, 0];
        p[axis] = (side * size[axis]) / 2;
        p[u] = grid[u][i];
        p[v] = grid[v][j];
        const inside = p.map((x, k) => Math.max(r - size[k] / 2, Math.min(size[k] / 2 - r, x)));
        out.set(p[0] - inside[0], p[1] - inside[1], p[2] - inside[2]);
        if (r) out.normalize();
        else out.setComponent(axis, side);
        at.set(...inside).addScaledVector(out, r);
        position.push(...at.toArray());
        normal.push(...out.toArray());
      };
      for (let i = 0; i < grid[u].length - 1; i++) {
        for (let j = 0; j < grid[v].length - 1; j++) {
          const quad = [
            [i, j],
            [i + 1, j],
            [i + 1, j + 1],
            [i, j + 1],
          ];
          const order = side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
          order.forEach((k) => corner(...quad[k]));
        }
      }
    }
  }
  return new BufferGeometry()
    .setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
    .setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
}

/** Cut into small triangles, bent, then smoothed again except at real edges */
export function bend(geometry, edge, deform, crease = 0.7) {
  const cut = new TessellateModifier(edge, 7).modify(geometry);
  const { position } = cut.attributes;
  const p = new Vector3();
  for (let i = 0; i < position.count; i++) {
    deform(p.fromBufferAttribute(position, i));
    position.setXYZ(i, p.x, p.y, p.z);
  }
  for (const name of Object.keys(cut.attributes))
    if (name !== 'position') cut.deleteAttribute(name);
  return toCreasedNormals(mergeVertices(cut, 1e-4), crease);
}

/** Flat faces from a list of corners, subdivided for the baked shadows */
export function fromTriangles(corners, edge = 0.7) {
  const flat = new BufferGeometry();
  flat.setAttribute('position', new BufferAttribute(new Float32Array(corners), 3));
  const cut = new TessellateModifier(edge, 5).modify(flat);
  cut.computeVertexNormals();
  cut.userData.open = true;
  return cut;
}

/** A closed outline through these points */
export function outline(points) {
  const shape = new Shape();
  points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  return shape;
}

export function arch(width, height, x = 0, y = 0) {
  const r = width / 2;
  const path = new Path();
  path.moveTo(x - r, y);
  path.lineTo(x - r, y + height - r);
  path.absarc(x, y + height - r, r, Math.PI, 0, true);
  path.lineTo(x + r, y);
  path.closePath();
  return path;
}

/** Pushed out of the page by `depth`, centred on z, with rounded rims */
export function slab(shape, depth, { bevel = 0.03, rounds = 1, curve = 5 } = {}) {
  return new ExtrudeGeometry(shape, {
    depth: Math.max(0.001, depth - bevel * 2),
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelOffset: -bevel,
    bevelSegments: rounds,
    curveSegments: curve,
  }).translate(0, 0, -(depth / 2 - bevel));
}

export class Sculpt {
  parts = new Map();

  /** node: pieces with their own name stay separate, so they can move */
  add(geometry, color, finish = 'clay', node = '') {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    for (const name of Object.keys(flat.attributes)) {
      if (name !== 'position' && name !== 'normal') flat.deleteAttribute(name);
    }
    if (!flat.attributes.normal) flat.computeVertexNormals();
    const { r, g, b } = new Color(color);
    const colors = new Float32Array(flat.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) colors.set([r, g, b], i);
    flat.setAttribute('color', new BufferAttribute(colors, 3));
    const key = `${node}|${finish}`;
    this.parts.set(key, [...(this.parts.get(key) ?? []), flat]);
    return this;
  }

  /** y is the underside, as in the drawn landmarks */
  box(w, h, d, color, x = 0, y = 0, z = 0, { bevel = 0.05, step = 0.6, finish, node } = {}) {
    return this.add(
      roundedBox(w, h, d, bevel, step).translate(x, y + h / 2, z),
      color,
      finish,
      node,
    );
  }

  tube(r, h, color, x = 0, y = 0, z = 0, { top = r, sides = 12, finish, node } = {}) {
    const shape = toCreasedNormals(new CylinderGeometry(top, r, h, sides), 0.8);
    return this.add(shape.translate(x, y + h / 2, z), color, finish, node);
  }

  ball(r, color, x = 0, y = 0, z = 0, { detail = 2, squash = 1, finish, node } = {}) {
    const shape = new IcosahedronGeometry(r, detail);
    // a ball is smooth: its normals point straight out
    shape.setAttribute('normal', shape.attributes.position.clone());
    shape.normalizeNormals();
    return this.add(shape.scale(1, squash, 1).translate(x, y, z), color, finish, node);
  }

  /** Turned on a lathe: points are [radius, y] */
  turned(points, color, x = 0, y = 0, z = 0, { sides = 14, finish, node } = {}) {
    const profile = points.map(([r, h]) => new Vector2(r, h));
    const shape = toCreasedNormals(new LatheGeometry(profile, sides), 0.7);
    return this.add(shape.translate(x, y, z), color, finish, node);
  }

  /** A flat pane facing +z, or turned by `turn` around y */
  pane(w, h, color, x, y, z, finish = 'window', turn = 0) {
    const shape = new PlaneGeometry(w, h).rotateY(turn);
    return this.add(shape.translate(x, y + h / 2, z), color, finish);
  }

  tree(x, z, size = 1, y = 0.1) {
    this.tube(0.075 * size, 0.7 * size, '#94745a', x, y, z, { top: 0.05 * size, sides: 7 });
    const leaves = [
      [0, 1.12, 0, 0.52, '#6cb87a'],
      [0.27, 0.92, 0.12, 0.34, '#61ab70'],
      [-0.27, 0.98, 0.05, 0.36, '#76c184'],
      [0.03, 0.9, -0.26, 0.33, '#5da56c'],
    ];
    for (const [dx, dy, dz, r, color] of leaves) {
      this.ball(r * size, color, x + dx * size, y + dy * size, z + dz * size, {
        squash: 0.92,
        detail: 1,
      });
    }
    return this;
  }

  person(x, z, color, y = 0.1) {
    this.turned(
      [
        [0, 0],
        [0.1, 0.01],
        [0.13, 0.12],
        [0.12, 0.38],
        [0.06, 0.5],
        [0, 0.52],
      ],
      color,
      x,
      y,
      z,
      { sides: 9 },
    );
    return this.ball(0.115, '#e2b08c', x, y + 0.66, z, { detail: 1 });
  }

  triangles() {
    let count = 0;
    for (const list of this.parts.values()) {
      for (const g of list) count += g.attributes.position.count / 3;
    }
    return count;
  }

  /**
   * One mesh per material. Every point looks around with `rays` rays: the more of them hit
   * something nearby, the deeper its colour. pivots: where a named node turns.
   */
  build({ rays = 160, reach = 2.4, depth = 0.8, floor = true, pivots = {} } = {}) {
    const solid = [];
    for (const [key, list] of this.parts) {
      if (key.endsWith('|glass')) continue;
      solid.push(
        ...list.map((g) => new BufferGeometry().setAttribute('position', g.attributes.position)),
      );
    }
    if (floor) {
      const ground = new PlaneGeometry(40, 40).rotateX(-Math.PI / 2).toNonIndexed();
      ground.deleteAttribute('uv');
      ground.deleteAttribute('normal');
      solid.push(ground);
    }
    const tree = new MeshBVH(mergeGeometries(solid));
    const spread = sphere(rays);
    const ray = new Ray();
    const [point, normal, way] = [new Vector3(), new Vector3(), new Vector3()];
    // shade is a little blue: open sky is what fills it
    const tint = new Color('#41527d');

    const group = new Group();
    const nodes = new Map();
    for (const [key, list] of this.parts) {
      const [node, finish] = key.split('|');
      const merged = mergeGeometries(list);
      merged.normalizeNormals();
      const { position, normal: normals, color } = merged.attributes;
      if (finish === 'clay' || finish === 'paint') {
        // roofs stay clean: their few large triangles would show the shadows as dents
        const open = list.flatMap((g) => Array(g.attributes.position.count).fill(g.userData.open));
        const seen = new Map();
        for (let i = 0; i < position.count; i++) {
          if (open[i]) continue;
          point.fromBufferAttribute(position, i);
          normal.fromBufferAttribute(normals, i);
          const id = [...point.toArray(), ...normal.toArray()].map((n) => n.toFixed(3)).join();
          let shade = seen.get(id);
          if (shade === undefined) {
            let blocked = 0;
            let total = 0;
            ray.origin.copy(point).addScaledVector(normal, 0.012);
            for (const s of spread) {
              const facing = s.dot(normal);
              if (facing <= 0.02) continue;
              ray.direction.copy(way.copy(s));
              total += facing;
              const hit = tree.raycastFirst(ray, DoubleSide, 0, reach);
              if (hit) blocked += facing * (1 - hit.distance / reach) ** 0.7;
            }
            shade = total ? blocked / total : 0;
            seen.set(id, shade);
          }
          const dark = Math.min(1, shade * 1.15) * depth;
          color.setXYZ(
            i,
            color.getX(i) * (1 - dark * (1 - tint.r)),
            color.getY(i) * (1 - dark * (1 - tint.g)),
            color.getZ(i) * (1 - dark * (1 - tint.b)),
          );
        }
      }
      const pivot = pivots[node];
      if (pivot) merged.translate(-pivot[0], -pivot[1], -pivot[2]);
      const mesh = new Mesh(mergeVertices(merged, 1e-4), material(finish));
      mesh.name = `${node || 'body'}_${finish}`;
      if (!node) {
        group.add(mesh);
        continue;
      }
      if (!nodes.has(node)) {
        const own = new Group();
        own.name = node;
        if (pivot) own.position.set(...pivot);
        nodes.set(node, own);
        group.add(own);
      }
      nodes.get(node).add(mesh);
    }
    return group;
  }
}

/** Evenly spread directions */
function sphere(count) {
  const golden = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: count }, (_, i) => {
    const y = 1 - ((i + 0.5) / count) * 2;
    const r = Math.sqrt(1 - y * y);
    return new Vector3(Math.cos(golden * i) * r, y, Math.sin(golden * i) * r);
  });
}
