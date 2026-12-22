import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Points,
  ShaderMaterial,
} from 'three';
import { GOOGLE_COLORS } from './googleTower';

const COLORS = [...GOOGLE_COLORS, '#FFFFFF', '#FFC95C'].map((c) => new Color(c));
const GOLD = COLORS[5];
/** Seconds from the ground to the bang */
export const CLIMB = 0.85;
const BURSTS = 10;

/**
 * Every firework in one draw call. A burst is written once, when it is launched; after that
 * the graphics card works out where its sparks are from the time alone.
 */
export class Fireworks {
  readonly points: Points<BufferGeometry, ShaderMaterial>;
  private each: number;
  private next = 0;
  private lastColor = -1;

  constructor(lite: boolean) {
    this.each = lite ? 50 : 96;
    const count = this.each * BURSTS;
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute('aSpeed', new BufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute('aTint', new BufferAttribute(new Float32Array(count * 3), 3));
    // launched at, place in the trail, seconds it burns, gravity
    geometry.setAttribute('aFuse', new BufferAttribute(new Float32Array(count * 4).fill(-99), 4));
    this.points = new Points(
      geometry,
      new ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uPixels: { value: 900 } },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        vertexShader: /* glsl */ `
          uniform float uTime, uPixels;
          attribute vec3 aSpeed, aTint; attribute vec4 aFuse;
          varying vec3 vTint; varying float vHot;
          void main(){
            float t = uTime - aFuse.x, bang = t - ${CLIMB.toFixed(2)};
            gl_PointSize = 0.; gl_Position = vec4(2., 2., 2., 1.);
            if (t < 0. || bang > aFuse.z) return;
            vec3 at = position; float light, size;
            if (bang < 0.) {
              // on the way up: a short trail behind one bright head
              float k = clamp(t/${CLIMB.toFixed(2)} - aFuse.y*.3, 0., 1.);
              at.y *= 1. - (1. - k)*(1. - k);
              at.x += sin(k*18. + aFuse.x)*.09;
              light = step(fract(aFuse.y*13.), .25)*(1. - aFuse.y)*.75;
              size = mix(.5, .22, aFuse.y);
            } else {
              float k = bang/aFuse.z;
              at += aSpeed*(1. - exp(-2.1*bang))/2.1;
              at.y -= aFuse.w*bang*bang;
              light = pow(1. - k, 1.3)*(.72 + .28*sin(bang*22. + aFuse.y*70.)) + .9*smoothstep(.16, 0., bang);
              size = mix(.85, .42, k);
            }
            vTint = aTint*light; vHot = light;
            vec4 eye = modelViewMatrix*vec4(at, 1.);
            gl_PointSize = size*uPixels*projectionMatrix[1][1]*.5/-eye.z;
            gl_Position = projectionMatrix*eye;
          }`,
        fragmentShader: /* glsl */ `
          varying vec3 vTint; varying float vHot;
          void main(){
            float d = length(gl_PointCoord - .5)*2.;
            float halo = smoothstep(1., 0., d), core = smoothstep(.42, .0, d);
            gl_FragColor = vec4(vTint*halo*halo*2. + vec3(core*vHot*.4), 1.);
            #include <colorspace_fragment>
          }`,
      }),
    );
    this.points.frustumCulled = false;
    this.points.renderOrder = 7;
  }

  /** Sends one up from the ground under (x, y, z) at `time`; it opens there CLIMB later. */
  launch(time: number, x: number, y: number, z: number, special = false) {
    const { position, aSpeed, aTint, aFuse } = this.points.geometry.attributes as Record<
      string,
      BufferAttribute
    >;
    // never the same colour twice in a row
    let pick = Math.floor(Math.random() * COLORS.length);
    if (pick === this.lastColor) pick = (pick + 1) % COLORS.length;
    this.lastColor = pick;
    const main = special ? GOLD : COLORS[pick];
    const second = Math.random() < 0.4 || special ? COLORS[4] : main;
    const force = (special ? 17 : 11.5) + Math.random() * 4;
    const willow = main === GOLD;
    const from = this.next * this.each;
    this.next = (this.next + 1) % BURSTS;

    for (let k = 0; k < this.each; k++) {
      const i = from + k;
      // evenly over a ball, with a little disorder
      const up = 1 - (2 * (k + 0.5)) / this.each;
      const around = k * 2.39996 + Math.random() * 0.25;
      const flat = Math.sqrt(1 - up * up);
      const inner = k % 4 === 0;
      const speed = force * (inner ? 0.5 : 0.9 + Math.random() * 0.2);
      const tint = inner ? second : main;
      position.setXYZ(i, x, y, z);
      aSpeed.setXYZ(
        i,
        Math.cos(around) * flat * speed,
        up * speed,
        Math.sin(around) * flat * speed,
      );
      aTint.setXYZ(i, tint.r, tint.g, tint.b);
      const burns = (willow ? 2.3 : 1.7) + Math.random() * 0.5;
      aFuse.setXYZW(i, time, (k + 0.5) / this.each, burns, willow ? 0.85 : 0.55);
    }
    for (const attribute of [position, aSpeed, aTint, aFuse]) {
      attribute.addUpdateRange(from * attribute.itemSize, this.each * attribute.itemSize);
      attribute.needsUpdate = true;
    }
  }

  update(time: number, pixels: number) {
    const { uniforms } = this.points.material;
    uniforms.uTime.value = time;
    uniforms.uPixels.value = pixels;
  }
}
