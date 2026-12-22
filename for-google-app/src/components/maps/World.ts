import {
  Color,
  DirectionalLight,
  DoubleSide,
  Fog,
  Group,
  HemisphereLight,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Quaternion,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import type {
  BufferGeometry,
  InstancedMesh,
  Material,
  Object3D,
  PerspectiveCamera,
  Scene,
  Texture,
} from 'three';
import { clamp, mix, smooth } from '@/components/hero/heroState';
import { STOPS } from '@/data/portfolioData';
import { Arrival } from './arrival';
import { Car } from './car';
import { buildCity } from './city';
import { driveState } from './driveState';
import { BUILT, FINALE, around, swing } from './finale';
import { CLIMB, Fireworks } from './fireworks';
import { googleTower } from './googleTower';
import type { GoogleTower } from './googleTower';
import {
  ROUTE_SEGMENTS,
  band,
  discs,
  mainRoads,
  parks,
  riverLine,
  routeLine,
  streets,
} from './ground';
import type { Finishes } from './Kit';
import { LANDMARKS } from './landmarks';
import type { Landmark } from './landmarks';
import { Lanterns } from './lanterns';
import { CityLife } from './life';
import { LightShow } from './lightShow';
import {
  KERB,
  MAIN_WIDTH,
  MAP_HEIGHT,
  MAP_WIDTH,
  RIVER_WIDTH,
  ROAD_WIDTH,
  ROUTE_WIDTH,
} from './mapLayout';
import { ModelFinishes } from './modelFinishes';
import { STOPS_3D, UNIT, curve, rightOf, toU } from './route';
import * as sound from './sound';
import { Streetlights } from './streetlights';
import { beepTag, hopeSign, nameTag, softPatch } from './textures';

export const FOV = 35;
const HALF_FOV = Math.tan((FOV * Math.PI) / 360);
const UP = new Vector3(0, 1, 0);

/** Day and night, matching the --map-* colours in globals.css so the flat map lines up */
const PALETTE = {
  land: ['#eef0f4', '#242a33'],
  kerb: ['#d5dbe5', '#1b2028'],
  road: ['#ffffff', '#39424f'],
  park: ['#cdebd3', '#24433a'],
  water: ['#b3dcf7', '#17324d'],
  driven: ['#a9c7f5', '#3f5f92'],
  lamp: ['#e6e9ee', '#ffe2a6'],
  cloud: ['#ffffff', '#4a566e'],
  bird: ['#5f6b7c', '#aab8d4'],
  sky: ['#dcebfa', '#141b27'],
  building: ['#ffffff', '#a2a9b8'],
  glass: ['#7f9cc4', '#ffcf7d'],
} as const;
type Tone = keyof typeof PALETTE;

/** Frees the geometry, materials and textures under an object. */
export function disposeTree(root: Object3D) {
  root.traverse((object) => {
    const { geometry, material } = object as Partial<Mesh>;
    geometry?.dispose();
    for (const m of [material ?? []].flat()) {
      Object.values(m).forEach((value) => {
        if ((value as Texture | null)?.isTexture) (value as Texture).dispose();
      });
      m.dispose();
    }
    if ((object as InstancedMesh).isInstancedMesh) (object as InstancedMesh).dispose();
  });
}

interface Frame {
  camera: PerspectiveCamera;
  width: number;
  height: number;
  time: number;
  dt: number;
  dark: boolean;
  /** Fraction of the width to push the scene right, to make room for the card */
  aside: number;
  /** Height of the drawing buffer, for the size of sparks */
  pixels: number;
}

const LAST = STOPS_3D.length - 1;
const LAST_PLOT = STOPS_3D[LAST].plot;
/** How long the honk's bubble stays, in ms */
const BEEP_MS = 1100;

export interface WorldOptions {
  /** The page font's resolved family */
  family: string;
  /** Phones: fewer sparks, cars and clouds */
  lite: boolean;
  /** Reduced motion: every stop is a finished picture, and nothing moves */
  still: boolean;
}

/** Everything in the drive: the map, the city standing on it, the car and the camera. */
export class World {
  readonly group = new Group();
  readonly car: Car;
  readonly landmarks: Landmark[];

  private fog = new Fog(PALETTE.sky[0], 60, 170);
  private tones: { color: Color; day: Color; night: Color }[] = [];
  private sun = new DirectionalLight('#fff4e0', 0);
  private ambient = new HemisphereLight('#ffffff', '#c3cfe2', 0);
  private uniforms = {
    uGrow: { value: 0 },
    uNight: { value: 0 },
    uTime: { value: 0 },
    uCar: { value: new Vector3() },
  };
  private shadows: MeshBasicMaterial;
  private ahead: BufferGeometry;
  private tags: { sprite: Sprite; ratio: number }[];
  private stands: Group[] = [];

  private night = -1;
  private overview = 0;
  private dream = 0;
  /** The camera's share of its circle around the last building */
  private circling = 0;
  private built: number = BUILT[0];
  private lanterns = new Lanterns(LAST_PLOT);
  private tower: GoogleTower;
  private show: LightShow;
  private fireworks: Fireworks;
  private nextFirework = 0;
  private side = 1;
  private cheers = driveState.cheers;
  private life: CityLife;
  private streetlights: Streetlights;
  private finishes: ModelFinishes;
  private arrival: Arrival;
  private beep: Sprite;
  private still: boolean;
  private settled = false;
  private seat = new Vector3();
  private look = new Vector3();
  private probe = new Vector3();
  private lastU = 0;
  private bounce = 0;
  private lean = 0;

  constructor({ family, lite, still }: WorldOptions) {
    this.still = still;
    const land = this.surface('land', 0, bigSquare());
    land.name = 'land';
    this.surface('road', 1, streets());
    this.surface('park', 2, parks());
    this.surface('water', 3, band(riverLine(), RIVER_WIDTH));
    const line = routeLine();
    const ends = [line[0], line[line.length - 1]];
    const lane = (width: number) => [band(line, width), discs(ends, width / 2)];
    this.surface('kerb', 4, mainRoads(MAIN_WIDTH + 2 * KERB));
    lane(ROAD_WIDTH + 2 * KERB).forEach((g) => this.surface('kerb', 4, g));
    this.surface('road', 5, mainRoads(MAIN_WIDTH));
    lane(ROAD_WIDTH).forEach((g) => this.surface('road', 5, g));
    lane(ROUTE_WIDTH).forEach((g) => this.surface('driven', 6, g));
    this.ahead = band(line, ROUTE_WIDTH);
    this.flat(this.ahead, new MeshBasicMaterial({ color: '#1A73E8' }), 7);
    this.flat(discs([ends[1]], ROUTE_WIDTH / 2), new MeshBasicMaterial({ color: '#1A73E8' }), 7);
    this.flat(
      discs(
        STOPS_3D.map((s) => s.at),
        21,
      ),
      new MeshBasicMaterial({ color: '#fff' }),
      8,
    );
    STOPS_3D.forEach((s, i) =>
      this.flat(discs([s.at], 14), new MeshBasicMaterial({ color: STOPS[i].c }), 9),
    );

    const finishes: Finishes = {
      body: new MeshLambertMaterial({ vertexColors: true }),
      glass: new MeshBasicMaterial(),
      glow: new MeshBasicMaterial({ vertexColors: true }),
    };
    this.tone((finishes.glass as MeshBasicMaterial).color, 'glass');
    this.finishes = new ModelFinishes(finishes);

    const soft = softPatch();
    const { buildings, trees, shadows } = buildCity(this.uniforms, finishes, soft);
    this.tone(buildings.material.color, 'building');
    this.shadows = shadows.material;
    this.group.add(buildings, trees, shadows);

    this.car = new Car(finishes, soft);
    this.group.add(this.car.group);

    this.streetlights = new Streetlights(this.uniforms, finishes);
    this.tone(this.streetlights.bulbs, 'lamp');
    this.life = new CityLife(this.uniforms, finishes, lite);
    this.tone(this.life.tones.lamps, 'lamp');
    this.tone(this.life.tones.birds, 'bird');
    this.tone(this.life.tones.clouds, 'cloud');
    this.arrival = new Arrival(finishes);
    this.group.add(this.streetlights.group, this.life.group, this.arrival.group);

    this.tower = googleTower(finishes, hopeSign(family));
    this.show = new LightShow(this.tower.beamAt, lite);
    this.tower.extra.add(this.show.group);
    this.fireworks = new Fireworks(lite);
    this.group.add(this.show.rays, this.fireworks.points);
    this.landmarks = [
      ...LANDMARKS.map((build) => build({ finishes })),
      // the camera has its own place there, so this is only where the name hangs
      { model: this.tower.model, extra: this.tower.extra, height: 10 },
    ];
    this.landmarks.forEach((landmark, i) => {
      const stand = new Group();
      stand.position.copy(STOPS_3D[i].plot);
      stand.rotation.y = STOPS_3D[i].facing;
      stand.add(landmark.model);
      if (landmark.extra) stand.add(landmark.extra);
      this.stands.push(stand);
      this.group.add(stand);
    });

    this.tags = STOPS.map((stop, i) => {
      const { texture, ratio } = nameTag(stop.name, stop.c, family);
      const sprite = new Sprite(
        new SpriteMaterial({
          map: texture,
          sizeAttenuation: false,
          depthTest: false,
          fog: false,
          transparent: true,
          opacity: 0,
        }),
      );
      sprite.position.copy(STOPS_3D[i].plot).setY(this.landmarks[i].height + 0.6);
      sprite.center.set(0.5, 0);
      sprite.renderOrder = 20;
      this.group.add(sprite);
      return { sprite, ratio };
    });

    this.group.add(this.lanterns.group);

    this.beep = new Sprite(
      new SpriteMaterial({ map: beepTag(family), depthTest: false, fog: false, transparent: true }),
    );
    this.beep.scale.set(2.5, 1.25, 1);
    this.beep.center.set(0.5, 0);
    this.beep.renderOrder = 21;
    this.beep.visible = false;
    this.group.add(this.beep);

    // from the north-west: every landmark's front faces the road, and the road runs south of it
    this.sun.position.set(-46, 70, -52);
    this.group.add(this.sun, this.ambient);
  }

  /** The place a landmark or the car leaves for its .glb */
  slot(name: 'car' | number): Object3D {
    return name === 'car' ? this.car.body : this.stands[name];
  }

  /** Makes a .glb belong here. Returns a way to let it go. */
  dress(name: 'car' | number, model: Object3D): () => void {
    this.finishes.dress(model);
    if (name !== 'car') return () => {};
    const wheels: Object3D[] = [];
    model.traverse((part) => void (/^wheel_[a-z]+$/.test(part.name) && wheels.push(part)));
    return this.car.rollOn(wheels);
  }

  private tone(color: Color, name: Tone) {
    this.tones.push({
      color,
      day: new Color(PALETTE[name][0]),
      night: new Color(PALETTE[name][1]),
    });
  }

  /** A layer of the flat map. Drawn in order and without depth, so layers never flicker. */
  private flat(geometry: BufferGeometry, material: MeshBasicMaterial, layer: number) {
    material.side = DoubleSide;
    material.depthTest = false;
    material.depthWrite = false;
    const mesh = new Mesh(geometry, material as Material);
    mesh.renderOrder = layer - 20;
    mesh.frustumCulled = false;
    this.group.add(mesh);
    return mesh;
  }

  private surface(name: Tone, layer: number, geometry: BufferGeometry) {
    const material = new MeshBasicMaterial();
    this.tone(material.color, name);
    return this.flat(geometry, material, layer);
  }

  enter(scene: Scene) {
    scene.fog = this.fog;
    scene.background = this.fog.color;
    this.tone(this.fog.color, 'sky');
    this.night = -1;
  }

  private setNight(night: number) {
    this.night = night;
    this.tones.forEach(({ color, day, night: dark }) => color.lerpColors(day, dark, night));
    this.uniforms.uNight.value = night;
    this.sun.intensity = mix(2.3, 0.55, night);
    this.sun.color.set('#fff4e0').lerp(new Color('#9db8ff'), night);
    this.ambient.intensity = mix(1.95, 0.85, night);
    this.ambient.color.set('#ffffff').lerp(new Color('#93a2c6'), night);
    this.shadows.opacity = mix(0.3, 0.5, night);
    this.streetlights.update(night);
    this.finishes.setNight(night);
  }

  update({ camera, width, height, time: now, dt: passed, dark, aside, pixels }: Frame) {
    // without motion there is one moment, and everything has already arrived in it
    const time = this.still ? 20 : now;
    const dt = this.still ? 1000 : passed;
    this.uniforms.uTime.value = time;
    // night falls slowly over the last stop, and lifts quickly when the car leaves
    const ease = (from: number, to: number, up: number, down: number) =>
      from + (to - from) * (1 - Math.exp(-dt * (to > from ? up : down)));
    this.dream = ease(this.dream, driveState.dream, 1.5, 2.2);
    this.circling = ease(this.circling, driveState.dream, 0.85, 2.4);
    /** Seconds since the car pulled up at the last stop */
    const since = this.still ? FINALE.end : (performance.now() - driveState.dreamAt) / 1000;
    const target = dark ? 1 : this.dream > 0.995 ? 1 : this.dream < 0.005 ? 0 : this.dream;
    if (this.night !== target) {
      const step = dt / 0.45;
      const next = this.night < 0 ? target : this.night + clamp(target - this.night, -step, step);
      this.setNight(next);
    }

    const { dive, stop } = driveState;
    const u = toU(stop);
    const at = curve.getPointAt(u);
    const tangent = curve.getTangentAt(u);
    const right = rightOf(tangent);
    const down = smooth(clamp(dive));

    // the city stands up as the camera comes down to it
    const grow = clamp((dive - 0.12) / 0.7);
    this.uniforms.uGrow.value = grow;
    this.stands.forEach((stand, i) => {
      const size = smooth(clamp(grow * 1.7 - i * 0.1));
      stand.visible = size > 0.001;
      const stretch = 1 + (i === this.arrival.at ? this.bounce : 0);
      stand.scale.set(size || 1, (size || 1) * stretch, size || 1);
    });

    // the car, its wheels, and a lean into each bend
    const bend = tangent.clone().cross(curve.getTangentAt(clamp(u + 0.012))).y;
    const speed = Math.abs(u - this.lastU) * curve.getLength();
    const wanted = clamp(bend * Math.min(1, speed / Math.max(dt, 0.001) / 12) * 0.9, -0.09, 0.09);
    this.lean += (wanted - this.lean) * (1 - Math.exp(-6 * dt));
    const honked = performance.now() - driveState.honkedAt;
    const hop = this.still ? 0 : Math.abs(Math.sin(honked * 0.013)) * Math.exp(-honked / 260) * 0.5;
    this.car.place(at, tangent, (u - this.lastU) * curve.getLength(), this.lean, this.night, hop);
    this.beep.visible = honked < BEEP_MS;
    if (this.beep.visible) {
      this.beep.position.copy(at).setY(2.5 + hop);
      this.beep.material.opacity = clamp((BEEP_MS - honked) / 250);
    }
    if (!this.still) sound.engine(clamp(speed / Math.max(dt, 0.001) / 26));
    this.uniforms.uCar.value.copy(at);
    const carSize = smooth(clamp(dive / 0.25));
    this.car.group.visible = carSize > 0.001;
    this.car.group.scale.setScalar(carSize || 1);
    this.lastU = u;
    this.ahead.setDrawRange(Math.round(u * ROUTE_SEGMENTS) * 6, Infinity);

    // trail behind the car; when it parks, swing round to look across it at the landmark
    const nearest = Math.round(stop);
    const parked = smooth(clamp(1 - Math.abs(stop - nearest) / 0.42));
    // a tall landmark needs the camera further back and tilted up, to clear the bar on top;
    // beside a card, a narrow picture needs it further back too
    const tallness = Math.max(0, this.landmarks[nearest].height - 5);
    const narrow = aside ? clamp((1.5 * height) / width, 1, 1.9) : 1;
    const back = narrow * (1 + tallness * 0.075);
    const seat = at
      .clone()
      .addScaledVector(tangent, mix(-13, 0.4 - 6.4 * back, parked))
      .addScaledVector(right, mix(0, 3.4 - 18.4 * back, parked))
      .setY(mix(7.4, 1.9 + 9.1 * back, parked));
    const look = at
      .clone()
      .addScaledVector(tangent, mix(5, 0.4, parked))
      .addScaledVector(right, mix(0, 3.4, parked))
      .setY(mix(0.6, 1.9 + tallness * 0.44, parked));
    // the last stop: back across the road, then slowly round the building and upwards
    if (this.circling > 0.001) {
      const share = smooth(this.circling);
      const rise = smooth(clamp(since / FINALE.end));
      const reach = aside ? 41 * clamp(narrow, 1, 1.35) : 44;
      const round = around(swing(since), reach).setY(mix(5.5, 12.5, rise));
      seat.lerp(round, share);
      // with no card beside it, the building stands lower and leaves the sky to the words
      look.lerp(LAST_PLOT.clone().setY(aside ? 8.9 : 10.4), share);
    }
    const follow = this.settled ? 1 - Math.exp(-3.6 * dt) : 1;
    this.seat.lerp(seat, follow);
    this.look.lerp(look, follow);

    this.overview = this.settled
      ? this.overview + (driveState.overview - this.overview) * (1 - Math.exp(-3.2 * dt))
      : driveState.overview;
    this.settled = true;
    const high = smooth(clamp(this.overview));

    // straight above, framed exactly like the flat map: preserveAspectRatio "slice"
    const visible = height / Math.max(width / MAP_WIDTH, height / MAP_HEIGHT) / UNIT;
    const above = visible / 2 / HALF_FOV;
    // the overview fits the whole route, a little tilted so the city shows
    const wide = Math.max(92, 132 / (width / height)) / 2 / HALF_FOV;

    const chase = pose(this.seat, this.look);
    const map = { position: new Vector3(0, above, 0), quaternion: NORTH_UP };
    const all = pose(new Vector3(2, wide * 0.93, wide * 0.42), new Vector3(2, 0, 3));
    // fall slowly at first, then level out behind the car
    camera.position.lerpVectors(map.position, chase.position, down).lerp(all.position, high);
    camera.quaternion.slerpQuaternions(map.quaternion, chase.quaternion, down * down);
    camera.quaternion.slerp(all.quaternion, high);

    const far = 1 - (1 - high) * down;
    this.fog.near = mix(48, above * 1.5, far);
    this.fog.far = mix(150, above * 4, far);

    camera.updateMatrixWorld();
    const push = aside * Math.min(narrow, 1.55) * down * (1 - high) * width;
    if (push > 0.5) camera.setViewOffset(width, height, -push, 0, width, height);
    else if (camera.view?.enabled) camera.clearViewOffset();

    // names: the next stops while driving; from above all of them, or just his on a small map
    const small = width < 640;
    const tall = (small ? 28 : 34) / height;
    this.tags.forEach(({ sprite, ratio }, i) => {
      const away = camera.position.distanceTo(sprite.position);
      const near = clamp((78 - away) / 14) * clamp((Math.abs(stop - i) - 0.32) / 0.12);
      // fade out before sliding under the bar at the top
      const { x, y: top } = this.probe.copy(sprite.position).project(camera);
      const shown = near * smooth(clamp((dive - 0.75) / 0.25)) * clamp((0.72 - top) / 0.02);
      const opacity = Math.max(shown * (1 - high), small && i !== nearest ? 0 : high);
      sprite.material.opacity = opacity;
      sprite.visible = opacity > 0.01;
      const size = tall * 2 * HALF_FOV;
      sprite.scale.set(size * ratio, size, 1);
      // slide it sideways rather than let the edge of the picture cut it
      const half = (tall * height * ratio) / width;
      const room = Math.max(0, 0.97 - half);
      sprite.center.x = Math.abs(x) < 1 ? 0.5 + (x - clamp(x, -room, room)) / (2 * half) : 0.5;
    });

    this.lanterns.update(time, this.night, this.still);
    this.landmarks.forEach((landmark, i) =>
      landmark.update?.(time, smooth(clamp((0.34 - Math.abs(stop - i)) / 0.3)) * down),
    );
    this.life.update(time, dt, at, grow, this.dream);
    if (!this.still) {
      // at the last stop the building going up is the welcome
      const welcome = dive > 0.95 && nearest < LAST && Math.abs(stop - nearest) < 0.05;
      const parkedNow = welcome || (this.arrival.at === nearest && Math.abs(stop - nearest) < 0.3);
      this.bounce = this.arrival.update(parkedNow ? nearest : -1, time, dt, this.night);
    }
    this.finale(time, dt, since, pixels, camera);
  }

  /** The last stop: the floors, the light around them, and the fireworks. */
  private finale(
    time: number,
    dt: number,
    since: number,
    pixels: number,
    camera: PerspectiveCamera,
  ) {
    const [from, to] = FINALE.build;
    const there = driveState.dream === 1;
    const wanted = there ? mix(BUILT[0], BUILT[1], clamp((since - from) / (to - from))) : BUILT[0];
    // up on the clock, and back down at its own pace when the car leaves
    this.built = wanted > this.built ? wanted : Math.max(wanted, this.built - dt * 0.2);
    this.tower.update({ built: this.built, night: this.night, dream: this.dream });
    // by night the beam already shows the way from the stops before
    const on = Math.max(this.dream, this.night * 0.16 * this.uniforms.uGrow.value);
    this.show.update(time, on, this.tower.roof(), pixels, LAST_PLOT, camera);

    if (this.still) return;
    this.fireworks.update(time, pixels);
    if (this.cheers !== driveState.cheers) {
      this.cheers = driveState.cheers;
      this.launch(time, true);
    }
    if (!there || since < FINALE.fireworks || time < this.nextFirework) return;
    this.launch(time, false);
    // a lively start, then now and again for whoever stays
    const calm = since > FINALE.end;
    this.nextFirework = time + (calm ? 1.8 : 0.42) + Math.random() * (calm ? 2 : 0.5);
  }

  private launch(time: number, special: boolean) {
    // left and right in turn, behind the building and over it
    this.side = -this.side;
    const { right, tangent } = STOPS_3D[LAST];
    const spot = LAST_PLOT.clone()
      .addScaledVector(tangent, special ? 0 : this.side * (6 + Math.random() * 11))
      .addScaledVector(right, 5 + Math.random() * 9);
    const height = special ? 21 : 12 + Math.random() * 9;
    this.fireworks.launch(time, spot.x, height, spot.z, special);
    sound.firework(CLIMB, special ? 1 : 0.55 + Math.random() * 0.3);
  }

  dispose() {
    sound.engine(0);
    disposeTree(this.group);
    this.finishes.dispose();
  }
}

const NORTH_UP = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2);

function pose(position: Vector3, look: Vector3) {
  const quaternion = new Quaternion().setFromRotationMatrix(
    new Matrix4().lookAt(position, look, UP),
  );
  return { position, quaternion };
}

/** Land in every direction, out past the fog */
function bigSquare() {
  const reach = 500;
  return band([new Vector3(-reach, 0, 0), new Vector3(reach, 0, 0)], reach * 2 * UNIT);
}
