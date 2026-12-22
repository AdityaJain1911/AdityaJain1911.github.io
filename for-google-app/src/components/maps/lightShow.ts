import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import type { Camera } from 'three';
import { GOOGLE_COLORS, PLAN_HEIGHT } from './googleTower';
import { lightRays } from './textures';

const COLORS = GOOGLE_COLORS.map((c) => new Color(c));
const HALO = 24;

const glowing = (uniforms: Uniforms, vertexShader: string, fragmentShader: string) =>
  new ShaderMaterial({
    uniforms: uniforms as unknown as ShaderMaterial['uniforms'],
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });

interface Uniforms {
  uTime: { value: number };
  /** Height of the picture in real pixels, for the size of a point */
  uPixels: { value: number };
  uOn: { value: number };
  uTint: { value: Color };
}

/** Around the last building at night: a beam, rays behind it, rings on the ground, gold sparks. */
export class LightShow {
  /** Stands on the plot */
  readonly group = new Group();
  /** Always faces the camera from behind the building */
  readonly rays = new Sprite(
    new SpriteMaterial({
      map: lightRays(),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: AdditiveBlending,
      fog: false,
    }),
  );
  private uniforms: Uniforms = {
    uTime: { value: 0 },
    uPixels: { value: 900 },
    uOn: { value: 0 },
    uTint: { value: new Color() },
  };
  private beam: Mesh;
  private behind = new Vector3();

  constructor(beamAt: readonly [number, number], lite: boolean) {
    const u = this.uniforms;
    this.beam = new Mesh(
      new CylinderGeometry(2.3, 0.75, 70, 28, 1, true).translate(0, 35, 0),
      glowing(
        u,
        /* glsl */ `varying float vUp; varying vec3 vNormalV, vEye;
        void main(){
          vUp = uv.y;
          vec4 eye = modelViewMatrix*vec4(position, 1.);
          vNormalV = normalMatrix*normal; vEye = -eye.xyz;
          gl_Position = projectionMatrix*eye;
        }`,
        /* glsl */ `uniform vec3 uTint; uniform float uOn;
        varying float vUp; varying vec3 vNormalV, vEye;
        void main(){
          float middle = abs(dot(normalize(vNormalV), normalize(vEye)));
          float a = middle*middle*pow(1. - vUp, 2.2)*uOn;
          gl_FragColor = vec4(mix(uTint, vec3(1.), .22*middle)*a, 1.);
          #include <colorspace_fragment>
        }`,
      ),
    );
    this.beam.position.set(beamAt[0], 0, beamAt[1]);

    const rings = new Mesh(
      new PlaneGeometry(HALO * 2, HALO * 2).rotateX(-Math.PI / 2),
      glowing(
        u,
        /* glsl */ `varying vec2 vAt;
        void main(){ vAt = position.xz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }`,
        /* glsl */ `uniform float uTime, uOn; uniform vec3 uTint; varying vec2 vAt;
        void main(){
          float r = length(vAt), a = 0.;
          for (int i = 0; i < 3; i++) {
            float k = fract(uTime*.16 + float(i)/3.);
            float off = abs(r - (4. + k*${(HALO - 5).toFixed(1)}));
            a += (smoothstep(.34, 0., off) + .3*smoothstep(1.6, 0., off))*(1. - k)*smoothstep(0., .12, k);
          }
          gl_FragColor = vec4(uTint*a*uOn*.8, 1.);
          #include <colorspace_fragment>
        }`,
      ),
    );
    rings.position.y = 0.14;

    const count = lite ? 70 : 150;
    const seeds = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      seeds.set(
        [
          Math.random() * Math.PI * 2,
          3 + Math.random() * 5,
          Math.random(),
          0.05 + Math.random() * 0.09,
        ],
        i * 4,
      );
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute('aSeed', new BufferAttribute(seeds, 4));
    const sparks = new Points(
      geometry,
      glowing(
        u,
        /* glsl */ `uniform float uTime, uPixels, uOn; attribute vec4 aSeed; varying float vA;
        void main(){
          float k = fract(aSeed.z + uTime*aSeed.w);
          float turn = aSeed.x + uTime*.12 + sin(uTime*.7 + aSeed.z*40.)*.08;
          vec4 eye = modelViewMatrix*vec4(cos(turn)*aSeed.y, .3 + k*${(PLAN_HEIGHT + 3).toFixed(1)}, sin(turn)*aSeed.y, 1.);
          vA = sin(k*3.1416)*(.6 + .4*sin(uTime*5. + aSeed.z*90.))*uOn;
          gl_PointSize = .26*uPixels*projectionMatrix[1][1]*.5/-eye.z;
          gl_Position = projectionMatrix*eye;
        }`,
        /* glsl */ `varying float vA;
        void main(){
          float a = smoothstep(.5, 0., length(gl_PointCoord - .5));
          gl_FragColor = vec4(vec3(1., .72, .24)*a*a*vA*1.7, 1.);
          #include <colorspace_fragment>
        }`,
      ),
    );
    for (const mesh of [this.beam, rings, sparks]) mesh.frustumCulled = false;
    rings.renderOrder = 2;
    this.rays.renderOrder = 2;
    this.beam.renderOrder = 5;
    sparks.renderOrder = 6;
    this.rays.scale.setScalar(58);
    this.group.add(this.beam, rings, sparks);
  }

  /** on: how much of the show is running, 0 to 1. roof: where the beam leaves the building. */
  update(time: number, on: number, roof: number, pixels: number, plot: Vector3, camera: Camera) {
    this.group.visible = this.rays.visible = on > 0.004;
    if (!this.group.visible) return;
    const u = this.uniforms;
    u.uTime.value = time;
    u.uPixels.value = pixels;
    u.uOn.value = on;
    const turn = (time * 0.35) % 4;
    const from = Math.floor(turn);
    // rests on each colour, then moves on to the next
    const step = Math.min(1, Math.max(0, (turn - from - 0.4) / 0.6));
    u.uTint.value.lerpColors(COLORS[from], COLORS[(from + 1) % 4], step);
    this.beam.position.y = roof - 0.1;
    this.behind.subVectors(plot, camera.position).setY(0).normalize();
    this.rays.position.copy(plot).addScaledVector(this.behind, 14).setY(10);
    this.rays.material.opacity = 0.23 * on;
    this.rays.material.rotation = time * 0.03;
    this.rays.material.color.set('#9fc0ff').lerp(u.uTint.value, 0.35);
  }
}
