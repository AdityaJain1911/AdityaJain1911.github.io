'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal, useFrame, useThree } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import {
  AdditiveBlending,
  CustomBlending,
  OneFactor,
  DoubleSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
  WebGLRenderTarget,
} from 'three';
import type { InstancedMesh, Mesh, Texture, WebGLRenderer } from 'three';
import { PROJECTS, PROJECT_PANES } from '@/data/portfolioData';
import { gsap } from '@/lib/gsap';
import { BeadField } from './beadField';
import type { View } from './beadField';
import { PANE_COUNT, RADIUS, RISE, STEP, clamp, heroState, mix, rgb, smooth } from './heroState';
import { paneFace } from './paneFaces';
import * as glsl from './shaders';
import { sampleWordmark } from './wordmark';

const DAY = rgb('#FFFFFF');
const NIGHT = rgb('#202124');
const vec = (hex: string) => new Vector3(...rgb(hex));

/** Colours and textures shared by every material in the scene. */
function createShared() {
  return {
    uT: { value: 0 },
    uC: { value: -1 },
    uV: { value: 0 },
    uDark: { value: 0 },
    uGlow: { value: 0 },
    uEmit: { value: 0.1 },
    uBase: { value: new Vector3(...DAY) },
    uTint: { value: vec(PROJECT_PANES.caseforge.c) },
    uTint2: { value: vec(PROJECT_PANES.caseforge.c2) },
    uRes: { value: new Vector2(1, 1) },
    uRT: { value: null as Texture | null },
  };
}

const TINTS = PROJECTS.map((p) => vec(PROJECT_PANES[p.id].c));
const TINTS_LIGHT = PROJECTS.map((p) => vec(PROJECT_PANES[p.id].c2));
const ROAD = vec('#1A73E8');
const ROAD_LIGHT = vec('#8AB4F8');

/** The panes curve gently, as if cut from a glass cylinder. */
function createPaneGeometry() {
  const geometry = new PlaneGeometry(glsl.PANE_W, glsl.PANE_H, 28, 1);
  const position = geometry.attributes.position;
  const bend = 5.2;
  for (let i = 0; i < position.count; i++) {
    const a = position.getX(i) / bend;
    position.setXYZ(i, Math.sin(a) * bend, position.getY(i), Math.cos(a) * bend - bend);
  }
  return geometry;
}

/** Everything built by hand, in one place so it is also freed in one place. */
class HeroStage {
  readonly shared = createShared();
  readonly field: BeadField;
  readonly target = new WebGLRenderTarget(4, 4, {
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
  });
  readonly glassScene = new Scene();
  readonly postScene = new Scene();
  readonly screen = new PlaneGeometry(2, 2);
  readonly pane = createPaneGeometry();
  readonly sphere: SphereGeometry;
  readonly backdrop: ShaderMaterial;
  readonly halo: ShaderMaterial;
  readonly haze: ShaderMaterial;
  readonly beads: ShaderMaterial;
  readonly panes: ShaderMaterial[];
  readonly view: View = {
    unit: 1,
    width: 1,
    height: 1,
    scale: 1,
    x: 0,
    y: 0,
    beadScale: 0.075,
  };
  private lastC = heroState.c;
  private parallax = { x: 0, y: 0 };

  constructor(count: number, family: string, anisotropy: number) {
    this.field = new BeadField(count, sampleWordmark(family, count));
    this.sphere = count > 800 ? new SphereGeometry(1, 16, 12) : new SphereGeometry(1, 14, 10);
    const uniforms = this.shared;
    uniforms.uRT.value = this.target.texture;
    const screen = { vertexShader: glsl.screenVertex, depthTest: false, depthWrite: false };
    this.backdrop = new ShaderMaterial({
      ...screen,
      uniforms,
      fragmentShader: glsl.backdropFragment,
    });
    this.halo = new ShaderMaterial({
      ...screen,
      uniforms,
      fragmentShader: glsl.haloFragment,
      // blended, yet still in the opaque pass: that is what keeps it under the beads
      blending: CustomBlending,
      // keep the canvas opaque, or the white page behind it washes the glow out
      blendSrcAlpha: OneFactor,
    });
    this.haze = new ShaderMaterial({
      ...screen,
      uniforms,
      fragmentShader: glsl.hazeFragment,
      transparent: true,
      blending: AdditiveBlending,
    });
    this.beads = new ShaderMaterial({
      uniforms,
      vertexShader: glsl.beadVertex,
      fragmentShader: glsl.beadFragment,
    });
    this.panes = PROJECTS.map(
      (p, i) =>
        new ShaderMaterial({
          side: DoubleSide,
          transparent: true,
          depthWrite: false,
          vertexShader: glsl.glassVertex,
          fragmentShader: glsl.glassFragment,
          uniforms: {
            ...uniforms,
            uTex: { value: paneFace(p, family, anisotropy) },
            uA: { value: TINTS[i] },
            uB: { value: TINTS_LIGHT[i] },
            uF: { value: 0 },
            uO: { value: 1 },
            uSeed: { value: i * 3.7 },
            uHov: { value: 0 },
          },
        }),
    );
  }

  resize(camera: PerspectiveCamera, width: number, height: number, dpr: number) {
    const w = Math.round(width * dpr);
    const h = Math.round(height * dpr);
    this.shared.uRes.value.set(w, h);
    this.target.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1));

    const half = Math.tan((camera.fov * Math.PI) / 360);
    const { view } = this;
    view.height = 2 * camera.position.z * half;
    view.width = view.height * camera.aspect;
    view.unit = view.height / height;

    // size the spiral by its front pane: beside the caption, or above it on phones
    const frontH = 2 * (camera.position.z - RADIUS) * half;
    const frontW = frontH * camera.aspect;
    const wide = width >= 768;
    view.scale = Math.min(
      1,
      (wide ? frontW * 0.56 : frontW * 0.88) / glsl.PANE_W,
      wide ? 9 : (frontH * 0.4) / glsl.PANE_H,
    );
    view.x = wide ? frontW * 0.19 : 0;
    view.y = wide ? 0.12 : frontH * 0.2;
    view.beadScale = wide ? 0.068 : 0.085;
  }

  frame(
    gl: WebGLRenderer,
    scene: Scene,
    camera: PerspectiveCamera,
    mesh: InstancedMesh,
    paneMeshes: readonly (Mesh | null)[],
    hovered: number,
    time: number,
    delta: number,
  ) {
    const { shared, view } = this;
    const { c, dark, pointer } = heroState;
    const dt = Math.min(delta, 0.05);
    const night = document.documentElement.classList.contains('dark');

    const speed = (c - this.lastC) / Math.max(dt, 0.001);
    this.lastC = c;
    shared.uT.value = time;
    shared.uC.value = c;
    shared.uV.value += (clamp(speed * 0.55, -1, 1) - shared.uV.value) * Math.min(1, dt * 10);

    // in the dark theme the wordmark is lit like the spiral, on the page's own grey
    const base = shared.uBase.value;
    const to = night ? NIGHT : DAY;
    const ease = 1 - Math.exp(-dt * 9);
    base.set(mix(base.x, to[0], ease), mix(base.y, to[1], ease), mix(base.z, to[2], ease));
    shared.uDark.value = dark;
    // faint on the white page, so it stays white
    shared.uGlow.value = (night ? 0.62 : 0.16) * (1 - dark) * smooth(heroState.intro);
    shared.uEmit.value = 0.1 + Math.sin(time * 1.6) * 0.03 + (night ? 0.14 * (1 - dark) : 0);

    const cc = clamp(c, 0, PANE_COUNT - 1);
    const k = 1 - Math.exp(-dt * 2.5);
    const road = c > PANE_COUNT - 0.6;
    shared.uTint.value.lerp(road ? ROAD : TINTS[Math.round(cc)], k);
    shared.uTint2.value.lerp(road ? ROAD_LIGHT : TINTS_LIGHT[Math.round(cc)], k);

    // the camera leans with the pointer, but only once the wordmark (and its buttons) are gone
    const lean = clamp(c + 1);
    const nx = pointer ? ((pointer.x * view.unit) / view.width) * 2 - 1 : 0;
    const ny = pointer ? 1 - ((pointer.y * view.unit) / view.height) * 2 : 0;
    this.parallax.x += (nx - this.parallax.x) * Math.min(1, dt * 4);
    this.parallax.y += (ny - this.parallax.y) * Math.min(1, dt * 4);
    const px = this.parallax.x * lean;
    const py = this.parallax.y * lean;
    camera.position.set(px * 0.35, py * 0.22, camera.position.z);
    camera.lookAt(px * 0.08, py * 0.05, 0);

    this.field.step(time, dt, view);
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    // the panes ride the spiral, rise in with it and lift away at the end
    const come = clamp((c + 0.62) / 0.6);
    const gone = clamp((c - (PANE_COUNT - 1)) / 0.34);
    const wide = view.x > 0;
    let anyPane = false;
    paneMeshes.forEach((pane, i) => {
      if (!pane) return;
      const { uF, uO, uHov } = this.panes[i].uniforms;
      const angle = (cc - i) * STEP;
      const off = Math.abs(cc - i);
      pane.position.set(
        view.x + Math.sin(angle) * RADIUS * view.scale,
        view.y + ((cc - i) * RISE - (1 - smooth(come)) * 2.2 + gone * gone * 2.4) * view.scale,
        Math.cos(angle) * RADIUS * view.scale,
      );
      pane.rotation.set(-py * 0.05, angle + px * 0.07 + (wide ? -0.1 : 0), 0);
      pane.scale.setScalar(view.scale);
      pane.renderOrder = Math.round(pane.position.z * 100);
      uF.value = smooth(clamp(1 - off * 1.15));
      uO.value = smooth(come) * (1 - smooth(gone)) * clamp((2.75 - off) / 0.6);
      uHov.value += ((i === hovered ? 1 : 0) - uHov.value) * 0.15;
      pane.visible = uO.value > 0.004;
      anyPane ||= pane.visible;
    });

    // 1. the scene into a small mipmapped copy, which the glow and the glass blur from
    this.halo.visible = false;
    gl.setRenderTarget(this.target);
    gl.render(scene, camera);
    // 2. the scene itself, then the glow and the glass over it
    this.halo.visible = shared.uGlow.value > 0;
    gl.setRenderTarget(null);
    gl.render(scene, camera);
    gl.autoClear = false;
    if (dark > 0) gl.render(this.postScene, camera);
    if (anyPane) gl.render(this.glassScene, camera);
    gl.autoClear = true;
  }

  dispose() {
    this.panes.forEach((material) => {
      (material.uniforms.uTex.value as Texture).dispose();
      material.dispose();
    });
    [this.backdrop, this.halo, this.haze, this.beads].forEach((m) => m.dispose());
    [this.screen, this.pane, this.sphere].forEach((g) => g.dispose());
    this.target.dispose();
  }
}

export interface BeadSceneProps {
  count: number;
  /** The page font's resolved family, for the wordmark and the panes */
  family: string;
  onPane: (index: number) => void;
}

export function BeadScene({ count, family, onPane }: BeadSceneProps) {
  const { gl, camera, size, viewport } = useThree();
  const mesh = useRef<InstancedMesh>(null);
  const paneMeshes = useRef<(Mesh | null)[]>([]);
  const [hovered, setHovered] = useState(-1);
  const stage = useMemo(
    () => new HeroStage(count, family, gl.capabilities.getMaxAnisotropy()),
    [count, family, gl],
  );
  useEffect(() => () => stage.dispose(), [stage]);

  const cam = camera as PerspectiveCamera;
  useEffect(() => {
    stage.resize(cam, size.width, size.height, viewport.dpr);
  }, [stage, cam, size, viewport.dpr]);

  // out of the vortex, but only when the visitor lands on the wordmark
  useEffect(() => {
    if (heroState.intro === 1) return;
    if (heroState.c > -1) {
      heroState.intro = 1;
      return;
    }
    const tween = gsap.to(heroState, { intro: 1, duration: 1.2, ease: 'none' });
    return () => void tween.kill();
  }, []);

  useEffect(() => {
    document.body.style.cursor = hovered >= 0 ? 'pointer' : '';
    return () => void (document.body.style.cursor = '');
  }, [hovered]);

  // a priority above 0 hands rendering over to us
  useFrame(({ gl, scene, clock }, delta) => {
    if (!mesh.current) return;
    stage.frame(
      gl,
      scene,
      cam,
      mesh.current,
      paneMeshes.current,
      hovered,
      clock.elapsedTime,
      delta,
    );
  }, 1);

  return (
    <>
      <mesh
        geometry={stage.screen}
        material={stage.backdrop}
        frustumCulled={false}
        renderOrder={-10}
      />
      <mesh geometry={stage.screen} material={stage.halo} frustumCulled={false} renderOrder={-9} />
      <instancedMesh
        ref={mesh}
        args={[stage.sphere, stage.beads, count]}
        frustumCulled={false}
        raycast={() => null}
      >
        <instancedBufferAttribute attach="instanceMatrix" args={[stage.field.matrices, 16]} />
        <instancedBufferAttribute attach="instanceColor" args={[stage.field.colors, 3]} />
      </instancedMesh>
      {createPortal(
        <mesh geometry={stage.screen} material={stage.haze} frustumCulled={false} />,
        stage.postScene,
      )}
      {createPortal(
        PROJECTS.map((p, i) => (
          <mesh
            key={p.id}
            ref={(node) => {
              paneMeshes.current[i] = node;
            }}
            geometry={stage.pane}
            material={stage.panes[i]}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              e.stopPropagation();
              onPane(i);
            }}
            onPointerOver={(e: ThreeEvent<PointerEvent>) => {
              e.stopPropagation();
              setHovered(i);
            }}
            onPointerOut={() => setHovered((h) => (h === i ? -1 : h))}
          />
        )),
        stage.glassScene,
      )}
    </>
  );
}
