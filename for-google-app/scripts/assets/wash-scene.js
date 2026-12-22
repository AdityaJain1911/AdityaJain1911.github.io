// The car wash film, as a scene: survey papers glide through a gate of coloured glass and
// come out as the four results. Runs in headless Chrome; wash.mjs opens it and saves frames.
//
// Every frame is the average of many cheap renders with the lamps, the lens and the pixel
// grid nudged a little each time. That gives soft studio shadows and clean edges without a
// path tracer, and no noise, because every frame uses the same nudges.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { FOUR, noteTexture, paperTexture, tileTexture } from './wash-prints.js';

const { MathUtils, Vector3 } = THREE;
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const between = (p, a, b) => clamp((p - a) / (b - a));
const easeOut = (t) => 1 - (1 - t) ** 3;

function random(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Where things stand, for the wide picture and the tall one */
const VIEWS = {
  desktop: {
    size: [1600, 900],
    yaw: 0.5,
    pitch: 0.55,
    /** Width of the picture in world units: at the start, mid-way and at the end */
    span: [15.5, 14.6, 13.5],
    look: [-6.4, 7.6],
    height: [0.5, 1.55],
    tile: [5.05, 2.62],
    // right and up on the screen, and towards the camera
    places: [
      [-2.72, 1.62, 0],
      [2.72, 1.62, 0],
      [-2.72, -1.32, 1],
      [2.72, -1.32, 1],
    ],
    lift: 2.62,
    arrive: 0.86,
  },
  mobile: {
    size: [720, 900],
    yaw: 0.42,
    pitch: 0.6,
    span: [9.2, 8.8, 8.3],
    look: [-3.7, 6.6],
    height: [0.2, 1.2],
    tile: [4.3, 1.5],
    places: [
      [0, 2.86, 0],
      [0, 1.18, 0.4],
      [0, -0.5, 0.8],
      [0, -2.18, 1.2],
    ],
    lift: 2.42,
    arrive: 0.74,
  },
};
const FOV = 16;
/** When each result comes out */
const OUT = [0.3, 0.41, 0.52, 0.63];

export async function createFilm(id, wash) {
  const view = VIEWS[id];
  const [width, height] = view.size;
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.localClippingEnabled = true;
  renderer.toneMapping = THREE.NoToneMapping;
  document.body.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#d3dcea');
  scene.fog = new THREE.Fog('#d3dcea', 46, 74);
  scene.environment = studio(renderer);
  scene.environmentIntensity = 0.42;
  const camera = new THREE.PerspectiveCamera(FOV, width / height, 1, 120);

  // desk and track
  const shadowed = (mesh) => {
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };
  const clay = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...more });
  const block = (w, h, d, material, x, y, z, r = 0.08) => {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), material);
    mesh.position.set(x, y + h / 2, z);
    return shadowed(mesh);
  };
  const desk = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    clay('#c9d4e4', { roughness: 0.7 }),
  );
  desk.rotation.x = -Math.PI / 2;
  desk.receiveShadow = true;
  scene.add(desk);
  const trackMaterial = clay('#f4f6fa', { roughness: 0.5 });
  block(46, 0.16, 5.6, trackMaterial, 0, -0.04, 0, 0.07);
  for (const z of [-2.86, 2.86])
    block(46, 0.3, 0.16, clay('#ffffff', { roughness: 0.4 }), 0, 0, z, 0.07);
  // four thin lines run on from the gate, one for each colour
  FOUR.forEach((color, i) => {
    const line = block(
      20,
      0.03,
      0.09,
      clay(color, { roughness: 0.4 }),
      11,
      0.11,
      -0.45 + i * 0.3,
      0.014,
    );
    line.castShadow = false;
  });

  /* ---------- the gate ---------- */
  // Four sheets of thick glass on a low plinth. Each is a step lower than the one behind it,
  // so all four colours show from the front.
  const shell = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.32,
    clearcoat: 0.6,
    clearcoatRoughness: 0.2,
  });
  for (const z of [-3.3, 3.3]) block(3.5, 0.62, 0.9, shell, 0, 0, z, 0.2);
  FOUR.forEach((color, i) => {
    const x = (i - 1.5) * 0.74;
    const [tall, broad] = [4.05 - i * 0.6, 6.7 - i * 0.34];
    const pane = new THREE.Mesh(
      new RoundedBoxGeometry(0.34, tall, broad, 6, 0.16),
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.5),
        roughness: 0.05,
        transmission: 1,
        thickness: 0.9,
        ior: 1.38,
        dispersion: 4,
        attenuationColor: color,
        attenuationDistance: 1.5,
        envMapIntensity: 2,
        emissive: color,
        emissiveIntensity: 0.1,
      }),
    );
    pane.position.set(x, 0.1 + tall / 2, 0);
    scene.add(pane);
    // the top edge glows, and so does the slot each sheet stands in
    for (const [y, long] of [
      [tall + 0.06, broad - 0.5],
      [0.13, 5.6],
    ]) {
      const strip = new THREE.Mesh(
        new RoundedBoxGeometry(0.1, 0.05, long, 2, 0.02),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.6) }),
      );
      strip.position.set(x, y, 0);
      scene.add(strip);
    }
    const lamp = new THREE.PointLight(color, 9, 7, 1.8);
    lamp.position.set(x * 2.3, 1.1, i % 2 ? 1.5 : -1.5);
    scene.add(lamp);
  });
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 9.5).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: spill(),
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    }),
  );
  glow.position.set(1.9, 0.128, 0);
  scene.add(glow);

  /* ---------- papers ---------- */
  const rand = random(41);
  const before = new THREE.Plane(new Vector3(-1, 0, 0), 0);
  const after = new THREE.Plane(new Vector3(1, 0, 0), 0);
  const papers = [];
  const wide = id === 'desktop';
  const addPaper = (x, z, kind, layer) => {
    const note = kind === 'note';
    const [w, h] = note ? [1.12, 1.12] : [1.62, 2.12];
    const curl = (rand() - 0.5) * 0.24;
    const geometry = new THREE.PlaneGeometry(w, h, 10, 12).rotateX(-Math.PI / 2);
    const { position } = geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const [px, pz] = [position.getX(i) / w, position.getZ(i) / h];
      const lifted = note ? 0.42 * Math.max(0, pz + 0.1) ** 2 : 0;
      position.setY(i, 0.35 * Math.abs(curl) * (px * 1.2 + pz * Math.sign(curl)) ** 2 + lifted);
    }
    geometry.computeVertexNormals();
    const map = note ? noteTexture(rand) : paperTexture(rand);
    map.anisotropy = 16;
    const material = new THREE.MeshStandardMaterial({
      map,
      roughness: 0.85,
      side: THREE.DoubleSide,
      clippingPlanes: [before],
      clipShadows: true,
    });
    const mesh = shadowed(new THREE.Mesh(geometry, material));
    papers.push({
      mesh,
      from: new Vector3(x, 0.14 + layer * 0.022 + (note ? 0.03 : 0), z),
      turn: (rand() - 0.5) * (note ? 1.1 : 1.5),
      tilt: [(rand() - 0.5) * 0.16, (rand() - 0.5) * 0.16],
      lane: (rand() - 0.5) * 3.2,
      high: 0.75 + rand() * 1.15,
      wave: rand() * Math.PI * 2,
    });
  };
  // a loose grid, shaken: full cover without a pattern
  const [columns, rows] = wide ? [9, 6] : [6, 6];
  let layer = 0;
  for (let c = 0; c < columns; c++) {
    for (let r = 0; r < rows; r++) {
      const x = -1.9 - c * 1.62 - rand() * 0.9;
      const z = (r - (rows - 1) / 2) * 2.05 + (rand() - 0.5) * 1.3 - 0.4;
      addPaper(x, z, (c * 5 + r * 3) % 7 < 2 ? 'note' : 'paper', (layer = (layer * 7 + 5) % 13));
    }
  }
  papers.sort((a, b) => b.from.x - a.from.x);
  papers.forEach((paper, i) => {
    paper.enter = mix(0.13, 0.7, i / (papers.length - 1)) + (rand() - 0.5) * 0.03;
    paper.leave = Math.max(0.012, paper.enter - 0.2 - rand() * 0.05);
  });

  /* ---------- results ---------- */
  const facing = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(-view.pitch * 0.72, view.yaw, 0, 'YXZ'),
  );
  const lying = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.25, 0.12, 0, 'YXZ'));
  const away = new Vector3(
    Math.sin(view.yaw) * Math.cos(view.pitch),
    Math.sin(view.pitch),
    Math.cos(view.yaw) * Math.cos(view.pitch),
  );
  const right = new Vector3(Math.cos(view.yaw), 0, -Math.sin(view.yaw));
  const up = away.clone().cross(right);
  const [tw, th] = view.tile;
  const tiles = ['survey', 'exits', 'policy', 'product'].map((name, i) => {
    const group = new THREE.Group();
    const clip = { clippingPlanes: [after], clipShadows: true };
    const slab = new THREE.Mesh(
      new RoundedBoxGeometry(tw, th, 0.2, 6, 0.1),
      new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        roughness: 0.3,
        transmission: 0.62,
        thickness: 0.6,
        ior: 1.4,
        attenuationColor: '#e4eeff',
        attenuationDistance: 3,
        specularIntensity: 0.4,
        envMapIntensity: 1.25,
        ...clip,
      }),
    );
    slab.castShadow = true;
    // a coloured edge of light down one side
    const edge = new THREE.Mesh(
      new RoundedBoxGeometry(0.07, th - 0.44, 0.215, 3, 0.03),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(FOUR[i]).multiplyScalar(1.15),
        ...clip,
      }),
    );
    edge.position.x = -tw / 2 + 0.05;
    const print = tileTexture(name, wash, view.tile, wide);
    print.anisotropy = 16;
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(tw, th),
      new THREE.MeshBasicMaterial({
        map: print,
        transparent: true,
        depthWrite: false,
        fog: false,
        ...clip,
      }),
    );
    face.position.z = 0.104;
    group.add(slab, edge, face);
    scene.add(group);
    const [dx, dy, near] = view.places[i];
    const place = new Vector3(view.look[1], view.lift, 0)
      .addScaledVector(right, dx)
      .addScaledVector(up, dy)
      .addScaledVector(away, near * 1.1);
    return { group, place, at: OUT[i] };
  });

  /* ---------- beads of the four colours, left in the wake ---------- */
  const beads = Array.from({ length: wide ? 90 : 60 }, (_, i) => {
    const size = 0.035 + rand() ** 2 * 0.12;
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(size, 20, 14),
      new THREE.MeshPhysicalMaterial({
        color: FOUR[i % 4],
        roughness: 0.12,
        clearcoat: 1,
        emissive: FOUR[i % 4],
        emissiveIntensity: 0.18,
      }),
    );
    mesh.castShadow = true;
    scene.add(mesh);
    const born = 0.16 + rand() * 0.56;
    return {
      mesh,
      born,
      life: 0.12 + rand() * 0.16,
      z: (rand() - 0.5) * 5,
      y: 0.5 + rand() * 2,
      far: 2 + rand() * 4.5,
      drift: (rand() - 0.5) * 1.6,
    };
  });

  /* ---------- light ---------- */
  const lamp = (color, intensity, size) => {
    const light = new THREE.DirectionalLight(color, intensity);
    light.castShadow = true;
    light.shadow.mapSize.set(2048, 2048);
    Object.assign(light.shadow.camera, {
      left: -size,
      right: size,
      top: size,
      bottom: -size,
      near: 1,
      far: 70,
    });
    light.shadow.normalBias = 0.025;
    light.shadow.bias = -0.0004;
    light.shadow.radius = 1.5;
    scene.add(light, light.target);
    return light;
  };
  const key = lamp('#fff1de', 2.45, 15);
  const sky = lamp('#e6eeff', 1.25, 15);

  const target = new Vector3();
  function pose(p) {
    const along = smoother(between(p, 0.05, view.arrive));
    const x = mix(view.look[0], view.look[1], along);
    const wideness =
      along < 0.5
        ? mix(view.span[0], view.span[1], smooth(along * 2))
        : mix(view.span[1], view.span[2], smooth(along * 2 - 1));
    target.set(x, mix(view.height[0], view.height[1] + 1, along), 0);
    const distance = wideness / 2 / (Math.tan(MathUtils.degToRad(FOV / 2)) * camera.aspect);
    camera.position.copy(target).addScaledVector(away, distance);
    camera.lookAt(target);

    for (const { mesh, from, turn, tilt, lane, high, wave, enter, leave } of papers) {
      const t = between(p, leave, enter + 0.03);
      mesh.visible = t < 1;
      const go = t * t * (1.6 - 0.6 * t);
      const straight = smooth(clamp(t * 1.25));
      const lift = smooth(clamp(t * 2.2));
      mesh.position.set(
        mix(from.x, 1.3, go),
        mix(from.y, high, lift) + Math.sin(t * 5 + wave) * 0.1 * lift * (1 - t),
        mix(from.z, lane, straight),
      );
      const flutter = Math.sin(t * 7 + wave) * 0.2 * lift * (1 - straight);
      mesh.rotation.set(
        mix(tilt[0], 0.1, straight) + flutter,
        mix(turn, Math.PI / 2, straight * 0.9),
        mix(tilt[1], -0.16, straight) + flutter * 0.6,
        'YXZ',
      );
    }

    tiles.forEach(({ group, place, at }, i) => {
      const t = between(p, at, at + 0.25);
      group.visible = t > 0;
      const go = easeOut(t);
      const settle = smooth(clamp(t * 1.15));
      // still floating a little once it is in place
      const float = Math.sin(p * 9 + i * 1.7) * 0.05 * (1 - smooth(between(p, 0.86, 1)));
      group.position.set(
        mix(-3.1, place.x, go),
        mix(1.5, place.y, settle) + float,
        mix(0, place.z, settle),
      );
      group.quaternion.slerpQuaternions(lying, facing, settle);
    });

    for (const { mesh, born, life, z, y, far, drift } of beads) {
      const t = between(p, born, born + life);
      mesh.visible = t > 0 && t < 1;
      mesh.position.set(0.9 + easeOut(t) * far, y + t * 0.7 - t * t * 1.1, z + drift * t);
      mesh.scale.setScalar(Math.max(0.001, Math.sin(Math.PI * Math.min(1, t * 1.02)) ** 0.6));
    }
  }

  /* ---------- many renders, one frame ---------- */
  const options = { type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace };
  const one = new THREE.WebGLRenderTarget(width, height, options);
  const sum = new THREE.WebGLRenderTarget(width, height, {
    type: THREE.FloatType,
    depthBuffer: false,
  });
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  const page = new THREE.Scene().add(quad);
  const pass = (uniforms, fragmentShader, more) =>
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader:
        'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      ...more,
    });
  const adding = pass(
    { map: { value: one.texture }, share: { value: 1 } },
    'varying vec2 vUv; uniform sampler2D map; uniform float share; void main(){ gl_FragColor = vec4(min(texture2D(map, vUv).rgb, vec3(6.)) * share, 1.); }',
    { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor },
  );
  const developing = pass(
    { map: { value: sum.texture } },
    `varying vec2 vUv; uniform sampler2D map;
    // Khronos PBR Neutral: keeps the brand colours true and rolls off only the brightest light
    vec3 neutral(vec3 c) {
      float start = 0.8 - 0.04, desaturation = 0.15;
      float x = min(c.r, min(c.g, c.b));
      float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
      c -= offset;
      float peak = max(c.r, max(c.g, c.b));
      if (peak < start) return c;
      float d = 1. - start;
      float newPeak = 1. - d * d / (peak + d - start);
      c *= newPeak / peak;
      float g = 1. - 1. / (desaturation * (peak - newPeak) + 1.);
      return mix(c, vec3(newPeak), g);
    }
    void main(){
      vec3 c = neutral(texture2D(map, vUv).rgb * 1.0);
      vec2 q = vUv - .5;
      c *= 1. - dot(q, q) * .22;
      c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.)), vec3(1. / 2.4)) - .055, step(.0031308, c));
      gl_FragColor = vec4(c, 1.);
    }`,
  );

  const golden = Math.PI * (3 - Math.sqrt(5));
  function draw(p, samples) {
    pose(p);
    const eye = camera.position.clone();
    const side = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const top = new Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    renderer.setRenderTarget(sum);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    adding.uniforms.share.value = 1 / samples;
    const middle = new Vector3(target.x, 0, 0);
    for (let i = 0; i < samples; i++) {
      const u = (i + 0.5) / samples;
      const v = (i * 0.754877666) % 1;
      const w = (i * 0.569840291) % 1;
      // the big soft lamp, front left
      const r = Math.sqrt(v) * 4.6;
      key.position.set(
        middle.x - 13 + Math.cos(i * golden) * r,
        23 + Math.sin(i * golden) * r,
        13 + Math.sin(i * golden * 1.7) * r,
      );
      key.target.position.copy(middle);
      // the sky: one lamp that visits the whole dome
      const y = 0.16 + 0.84 * u;
      const ring = Math.sqrt(1 - y * y);
      sky.position.set(
        middle.x + Math.cos(i * golden) * ring * 28,
        y * 28,
        Math.sin(i * golden) * ring * 28,
      );
      sky.target.position.copy(middle);
      // the lens, wide open enough to soften the far end of the desk
      const lens = Math.sqrt(w) * 0.17;
      camera.position
        .copy(eye)
        .addScaledVector(side, Math.cos(i * 2.4) * lens)
        .addScaledVector(top, Math.sin(i * 2.4) * lens);
      camera.lookAt(target);
      camera.setViewOffset(width, height, v - 0.5, w - 0.5, width, height);
      camera.updateMatrixWorld();
      renderer.autoClear = true;
      renderer.setRenderTarget(one);
      renderer.render(scene, camera);
      renderer.autoClear = false;
      quad.material = adding;
      renderer.setRenderTarget(sum);
      renderer.render(page, flat);
    }
    camera.clearViewOffset();
    quad.material = developing;
    renderer.setRenderTarget(null);
    renderer.render(page, flat);
    renderer.getContext().finish();
  }
  return { draw, canvas: renderer.domElement };
}

/** What the glass and the glaze reflect: a dim room with three soft boxes */
function studio(renderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color('#c3ccd9');
  const panel = (w, h, strength, position) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(strength, strength, strength),
        side: THREE.DoubleSide,
      }),
    );
    mesh.position.set(...position);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  panel(9, 5, 6, [-6, 8, 5]);
  panel(3, 9, 4, [9, 5, 3]);
  panel(12, 3, 3.5, [0, 7, -9]);
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(20, 32),
    new THREE.MeshBasicMaterial({ color: '#aab4c2' }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -3;
  room.add(floor);
  const maker = new THREE.PMREMGenerator(renderer);
  const { texture } = maker.fromScene(room, 0.02);
  maker.dispose();
  return texture;
}

/** The colours the panes throw onto the track, melting away */
function spill() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  FOUR.forEach((color, i) => {
    const [x, y] = [150 + i * 62, 120 + ((i * 3) % 4) * 90];
    const pool = ctx.createRadialGradient(x, y, 0, x, y, 175);
    pool.addColorStop(0, `${color}80`);
    pool.addColorStop(0.5, `${color}2e`);
    pool.addColorStop(1, `${color}00`);
    ctx.fillStyle = pool;
    ctx.fillRect(0, 0, 512, 512);
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
