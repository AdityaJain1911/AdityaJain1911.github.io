import { CubeTexture, MeshPhongMaterial, MixOperation, SRGBColorSpace } from 'three';
import type { Material, Mesh, Object3D } from 'three';
import { mix } from '@/components/hero/heroState';
import type { Finishes } from './Kit';

/**
 * Dresses a .glb in the city's own materials, so it takes the same light and its windows
 * warm up at night with everyone else's. The names are the ones scripts/assets/sculpt.mjs
 * gives: clay, window, glow, paint and glass. Anything else keeps what it came with.
 */
export class ModelFinishes {
  /** Glossy, for the car */
  private paint = new MeshPhongMaterial({
    vertexColors: true,
    shininess: 70,
    specular: '#666666',
    combine: MixOperation,
    reflectivity: 0,
  });
  /** A tinted glass skin over lit floors */
  private glass = new MeshPhongMaterial({
    color: '#2c3d57',
    shininess: 120,
    specular: '#ffffff',
    combine: MixOperation,
    transparent: true,
    depthWrite: false,
  });
  private byName: Readonly<Record<string, Material>>;

  constructor({ body, glass, glow }: Finishes) {
    this.paint.envMap = this.glass.envMap = studio();
    this.byName = { clay: body, window: glass, glow, paint: this.paint, glass: this.glass };
  }

  setNight(night: number) {
    this.paint.reflectivity = mix(0.07, 0.03, night);
    this.glass.reflectivity = mix(0.4, 0.12, night);
    this.glass.opacity = mix(0.36, 0.2, night);
  }

  dress(root: Object3D) {
    root.traverse((object) => {
      const mesh = object as Mesh;
      const own = mesh.material as Material | undefined;
      if (!own) return;
      // the file is cached, so the second time round the name is only known from the first
      const name = (mesh.userData.finish ??= own.name) as string;
      if (this.byName[name]) mesh.material = this.byName[name];
    });
  }

  dispose() {
    this.paint.envMap?.dispose();
    this.paint.dispose();
    this.glass.dispose();
  }
}

const SIDE = 64;

/** What glossy things reflect: a pale sky, a bright window of light and the ground */
function studio() {
  const face = (paint: (ctx: CanvasRenderingContext2D) => void) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIDE;
    paint(canvas.getContext('2d')!);
    return canvas;
  };
  const fill = (color: string) => (ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, SIDE, SIDE);
  };
  const around = (bright: boolean) => (ctx: CanvasRenderingContext2D) => {
    const sky = ctx.createLinearGradient(0, 0, 0, SIDE);
    sky.addColorStop(0, '#ffffff');
    sky.addColorStop(0.47, '#cfe2f8');
    sky.addColorStop(0.53, '#8d99ab');
    sky.addColorStop(1, '#5c6675');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, SIDE, SIDE);
    if (!bright) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(SIDE * 0.18, SIDE * 0.1, SIDE * 0.22, SIDE * 0.34);
    ctx.fillRect(SIDE * 0.48, SIDE * 0.1, SIDE * 0.08, SIDE * 0.34);
  };
  const [plain, lit] = [face(around(false)), face(around(true))];
  const texture = new CubeTexture([
    lit,
    plain,
    face(fill('#ffffff')),
    face(fill('#5c6675')),
    lit,
    plain,
  ]);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
