import {
  BoxGeometry,
  BufferAttribute,
  CapsuleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
} from 'three';
import type { BufferGeometry, Material } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * body: lit by the sun or the moon. glass: windows, blue by day and warm at night.
 * glow: signs and lamps, always at full colour.
 */
export type Finish = 'body' | 'glass' | 'glow';
export type Finishes = Record<Finish, Material>;

/**
 * Builds a low-poly model out of coloured pieces, then welds them into one mesh per
 * finish, so a whole landmark costs two or three draw calls. y is always the underside.
 */
export class Kit {
  private pieces: Record<Finish, BufferGeometry[]> = { body: [], glass: [], glow: [] };

  /** Takes over the geometry: flat shading, one colour. */
  add(geometry: BufferGeometry, color: string, finish: Finish = 'body') {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    if (flat !== geometry) geometry.dispose();
    flat.deleteAttribute('uv');
    flat.computeVertexNormals();
    const { r, g, b } = new Color(color);
    const colors = new Float32Array(flat.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) colors.set([r, g, b], i);
    flat.setAttribute('color', new BufferAttribute(colors, 3));
    this.pieces[finish].push(flat);
    return this;
  }

  box(w: number, h: number, d: number, color: string, x = 0, y = 0, z = 0, finish?: Finish) {
    return this.add(new BoxGeometry(w, h, d).translate(x, y + h / 2, z), color, finish);
  }

  tube(
    r: number,
    h: number,
    color: string,
    x = 0,
    y = 0,
    z = 0,
    { top = r, sides = 10, finish = 'body' as Finish } = {},
  ) {
    return this.add(
      new CylinderGeometry(top, r, h, sides).translate(x, y + h / 2, z),
      color,
      finish,
    );
  }

  ball(r: number, color: string, x = 0, y = 0, z = 0, finish?: Finish) {
    return this.add(new IcosahedronGeometry(r, 1).translate(x, y, z), color, finish);
  }

  /** A pyramid roof */
  spire(w: number, h: number, color: string, x = 0, y = 0, z = 0) {
    const cone = new ConeGeometry(w / Math.SQRT2, h, 4).rotateY(Math.PI / 4);
    return this.add(cone.translate(x, y + h / 2, z), color);
  }

  /** A gable roof with its ridge along x */
  gable(w: number, h: number, d: number, color: string, x = 0, y = 0, z = 0) {
    // a three-sided cylinder on its side, pointing up
    const roof = new CylinderGeometry(1, 1, 1, 3)
      .rotateX(-Math.PI / 2)
      .rotateY(Math.PI / 2)
      .translate(0, 0.5, 0)
      .scale(w, h / 1.5, d / Math.sqrt(3));
    return this.add(roof.translate(x, y, z), color);
  }

  person(x: number, z: number, color: string, y = 0.1) {
    this.add(new CapsuleGeometry(0.13, 0.26, 2, 7).translate(x, y + 0.28, z), color);
    return this.ball(0.115, '#e2b08c', x, y + 0.68, z);
  }

  /** Rows of windows on a wall facing +z */
  windows(cols: number, rows: number, w: number, h: number, x: number, y: number, z: number) {
    const cw = w / cols;
    const rh = h / rows;
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const left = x - w / 2 + cw * (c + 0.5);
        this.box(cw * 0.58, rh * 0.62, 0.06, '#ffffff', left, y + rh * (r + 0.19), z, 'glass');
      }
    }
    return this;
  }

  build(finishes: Finishes): Group {
    const group = new Group();
    for (const finish of ['body', 'glass', 'glow'] as const) {
      const pieces = this.pieces[finish];
      if (!pieces.length) continue;
      group.add(new Mesh(mergeGeometries(pieces), finishes[finish]));
      pieces.forEach((piece) => piece.dispose());
      this.pieces[finish] = [];
    }
    return group;
  }
}
