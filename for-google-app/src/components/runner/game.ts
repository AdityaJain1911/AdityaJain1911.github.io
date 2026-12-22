import type { Problem } from '@/data/portfolioData';
import { DAY, NIGHT, RUNNER_H, RUNNER_W, SKYLINE_SPAN, drawLandmarks, drawRunner } from './art';
import type { Ctx, Look } from './art';

export type GameState = 'ready' | 'running' | 'paused' | 'over' | 'done';

interface Obstacle {
  x: number;
  w: number;
  h: number;
  problem: Problem;
  cleared: boolean;
  tagWidth: number;
}
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}
interface Physics {
  gravity: number;
  /** Speed at take-off, upwards */
  jump: number;
}

interface GameOptions {
  problems: readonly Problem[];
  /** Fewer things flying about, for reduced motion */
  calm: boolean;
  onState: (state: GameState, hit: Problem | null) => void;
  onUnlock: (problem: Problem) => void;
}

const RUNNER_X = 52;
const BY_HAND: Physics = { gravity: 2300, jump: 730 };
/** Snappier jumps, so that one fits between two problems on the fast run */
const AUTO: Physics = { gravity: 4400, jump: 900 };
const AUTO_SPEED = 520;
/** Nine problems, one every half second, with the first after a short run-up: about 5s */
const AUTO_GAP = AUTO_SPEED * 0.5;
const AUTO_RUN_UP = AUTO_SPEED * 0.65;
const FOUR = ['#4285F4', '#EA4335', '#FBBC05', '#34A853'];
const TAG_FONT = '500 11px Arial, sans-serif';

/**
 * The runner, on a plain 2D canvas. Its loop only exists while the state is "running", so
 * a game that is paused, over or off screen costs nothing.
 */
export class RunnerGame {
  state: GameState = 'ready';
  /** Running by itself */
  auto = false;

  private readonly ctx: Ctx;
  private look: Look = DAY;
  private width = 0;
  private height = 0;
  private ground = 0;

  private frame = 0;
  private last = 0;
  private speed = 0;
  private distance = 0;
  private y = 0;
  private vy = 0;
  private squash = 1;
  private shake = 0;
  private obstacles: Obstacle[] = [];
  private queue: Problem[] = [];
  private particles: Particle[] = [];
  private floats: { x: number; y: number; life: number }[] = [];
  private hit: Problem | null = null;
  private readonly unlocked = new Set<string>();
  private readonly buildings = Array.from({ length: 32 }, (_, i) => ({
    x: i * 64,
    w: 24 + Math.random() * 28,
    h: 12 + Math.random() * 30,
  }));

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly options: GameOptions,
  ) {
    this.ctx = canvas.getContext('2d')!;
  }

  resize(width: number, height: number) {
    if (!width || !height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = width;
    this.height = height;
    this.ground = height - 34;
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.draw();
  }

  setDark(dark: boolean) {
    this.look = dark ? NIGHT : DAY;
    this.draw();
  }

  /** Space, up or a tap */
  input() {
    if (this.state === 'running') {
      if (!this.auto) this.jump(BY_HAND);
    } else if (this.state !== 'done') {
      this.start();
    }
  }

  start() {
    if (this.state === 'running' || this.state === 'done') return;
    if (this.state !== 'paused') {
      this.auto = false;
      this.reset();
    }
    this.run();
  }

  /** Runs and jumps by itself until everything that is still locked has been cleared. */
  autoRun() {
    if (this.state === 'done') return;
    window.cancelAnimationFrame(this.frame);
    this.auto = true;
    this.reset();
    this.run();
  }

  /** Opens everything without the run, for reduced motion */
  finish() {
    window.cancelAnimationFrame(this.frame);
    for (const problem of this.options.problems) this.unlock(problem);
    this.reset();
    this.obstacles = [];
    this.draw();
    this.set('done');
  }

  pause() {
    if (this.state !== 'running') return;
    window.cancelAnimationFrame(this.frame);
    this.set('paused');
  }

  dispose() {
    window.cancelAnimationFrame(this.frame);
    this.state = 'over';
    // Safari holds on to canvas memory until the size is zero
    this.canvas.width = this.canvas.height = 0;
  }

  private set(state: GameState) {
    this.state = state;
    this.options.onState(state, this.hit);
  }

  private run() {
    this.set('running');
    this.last = performance.now();
    this.frame = window.requestAnimationFrame(this.loop);
  }

  private reset() {
    this.speed = this.auto ? AUTO_SPEED : 300;
    this.distance = 0;
    this.y = 0;
    this.vy = 0;
    this.squash = 1;
    this.shake = 0;
    this.hit = null;
    this.obstacles = [];
    this.particles = [];
    this.floats = [];
    this.queue = this.options.problems.filter(({ id }) => !this.unlocked.has(id));
    if (this.auto) {
      this.queue.forEach((problem, i) =>
        this.place(RUNNER_X + RUNNER_W / 2 + AUTO_RUN_UP + i * AUTO_GAP, problem),
      );
    } else {
      this.place(this.width + 30);
    }
  }

  private place(x: number, problem = this.next()) {
    this.ctx.font = TAG_FONT;
    this.obstacles.push({
      x,
      w: 18 + Math.random() * 14,
      h: 26 + Math.random() * 22,
      problem,
      cleared: false,
      tagWidth: this.ctx.measureText(problem.p).width + 14,
    });
  }

  private next(): Problem {
    if (!this.queue.length) {
      this.queue = this.options.problems.filter(({ id }) => !this.unlocked.has(id));
    }
    return this.queue.shift() ?? this.options.problems[0];
  }

  private jump({ jump }: Physics) {
    if (this.y < 0) return;
    this.vy = -jump;
    // off the ground at once, so the next frame does not count him as standing
    this.y = -0.01;
    this.squash = 0.8;
    this.burst(RUNNER_X + RUNNER_W / 2, this.ground, 6, ['#C8C8C8'], 90);
  }

  private burst(x: number, y: number, count: number, colors: readonly string[], force: number) {
    if (this.options.calm) return;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = force * (0.4 + Math.random());
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - force * 0.5,
        life: 1,
        color: colors[i % colors.length],
        size: 2 + Math.random() * 3,
      });
    }
  }

  private readonly loop = (now: number) => {
    // the first frame can be stamped a little before the click that started the run
    const dt = Math.min(Math.max(0, now - this.last) / 1000, 0.05);
    this.last = now;
    this.step(dt);
    this.draw();
    if (this.state === 'running') this.frame = window.requestAnimationFrame(this.loop);
    else if (this.shake > 0) this.frame = window.requestAnimationFrame(this.settle);
  };

  /** The knock after a crash, once the run itself is over */
  private readonly settle = () => {
    this.shake = this.shake < 0.7 ? 0 : this.shake - 0.7;
    this.move(1 / 60);
    this.draw();
    if (this.shake > 0) this.frame = window.requestAnimationFrame(this.settle);
  };

  /** Sparks and "solved" notes */
  private move(dt: number) {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 600 * dt;
      p.life -= dt * 1.4;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const note of this.floats) {
      note.y -= 30 * dt;
      note.life -= dt * 0.9;
    }
    this.floats = this.floats.filter((note) => note.life > 0);
  }

  private step(dt: number) {
    const { ground } = this;
    const physics = this.auto ? AUTO : BY_HAND;
    if (!this.auto) this.speed = Math.min(560, this.speed + 9 * dt);
    this.distance += this.speed * dt;

    if (this.y < 0) {
      this.vy += physics.gravity * dt;
      this.y = Math.min(0, this.y + this.vy * dt);
      if (this.y === 0) {
        this.vy = 0;
        this.squash = 1.18;
        this.burst(RUNNER_X + RUNNER_W / 2, ground, 8, ['#C8C8C8'], 70);
      }
    }
    this.squash += (1 - this.squash) * Math.min(1, dt * 12);

    for (const o of this.obstacles) o.x -= this.speed * dt;
    for (const b of this.buildings) {
      b.x -= this.speed * 0.22 * dt;
      if (b.x + b.w < 0) b.x += this.buildings.length * 64;
    }
    this.move(dt);

    if (this.auto) {
      // take off so that the top of the jump is right over the problem
      const lead = (this.speed * physics.jump) / physics.gravity;
      const ahead = this.obstacles.find((o) => o.x + o.w / 2 > RUNNER_X + RUNNER_W / 2);
      if (ahead && ahead.x + ahead.w / 2 - (RUNNER_X + RUNNER_W / 2) <= lead) this.jump(physics);
    } else {
      const latest = this.obstacles[this.obstacles.length - 1];
      const gap = Math.max(280, this.speed * (1.15 + Math.random() * 0.7));
      if (!latest || latest.x < this.width - gap) this.place(this.width + 20);
    }

    const feet = ground + this.y - 1;
    for (const o of this.obstacles) {
      if (o.cleared) continue;
      const top = ground - o.h;
      const overlaps = RUNNER_X + 3 < o.x + o.w - 3 && RUNNER_X + RUNNER_W - 3 > o.x + 3;
      if (!this.auto && overlaps && feet > top + 2) return this.crash(o.problem);
      if (o.x + o.w < RUNNER_X) {
        this.clear(o);
        if (this.unlocked.size === this.options.problems.length) {
          this.set('done');
          return;
        }
      }
    }
    this.obstacles = this.obstacles.filter((o) => o.x + o.w > -160);
  }

  private clear(o: Obstacle) {
    o.cleared = true;
    const top = this.ground - o.h;
    this.burst(o.x + o.w / 2, top, 18, FOUR, 180);
    this.floats.push({ x: o.x + o.w / 2, y: top - 34, life: 1 });
    this.unlock(o.problem);
  }

  private unlock(problem: Problem) {
    if (this.unlocked.has(problem.id)) return;
    this.unlocked.add(problem.id);
    this.options.onUnlock(problem);
  }

  private crash(problem: Problem) {
    this.hit = problem;
    this.burst(RUNNER_X + RUNNER_W, this.ground - RUNNER_H / 2, 14, ['#EA4335', '#535353'], 160);
    this.shake = this.options.calm ? 0 : 8.4;
    this.set('over');
  }

  private draw() {
    const { ctx, look, width, height, ground } = this;
    if (!width) return;
    ctx.save();
    ctx.clearRect(0, 0, width, height);
    if (this.shake) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    ctx.fillStyle = look.cloud;
    const loop = width + 200;
    for (let k = 0; k * 260 < loop; k++) {
      const x = ((((k * 260 - this.distance * 0.04) % loop) + loop) % loop) - 100;
      const y = 34 + (k % 3) * 14;
      for (const [dx, dy, r] of [
        [0, 6, 12],
        [16, 0, 16],
        [34, 8, 11],
      ]) {
        ctx.beginPath();
        ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (let x = -((this.distance * 0.08) % SKYLINE_SPAN); x < width; x += SKYLINE_SPAN) {
      drawLandmarks(ctx, x, ground, look.far);
    }
    ctx.fillStyle = look.near;
    for (const b of this.buildings) ctx.fillRect(b.x, ground - b.h, b.w, b.h);
    ctx.fillStyle = look.ground;
    ctx.fillRect(0, ground, width, 1);
    ctx.fillStyle = look.dash;
    for (let x = -(this.distance % 40); x < width; x += 40) {
      ctx.fillRect(x, ground + 7, 6, 1);
      ctx.fillRect(x + 22, ground + 13, 3, 1);
    }

    for (const o of this.obstacles) if (o.x < width) this.drawObstacle(o);

    const air = -this.y;
    ctx.fillStyle = `rgb(0 0 0 / ${look.shadow - Math.min(0.08, air / 900)})`;
    ctx.beginPath();
    const middle = RUNNER_X + RUNNER_W / 2;
    ctx.ellipse(middle, ground + 1, 11 - Math.min(5, air / 30), 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    const stride = this.state === 'running' && !air ? Math.floor(this.distance / 28) % 2 : 0;
    drawRunner(ctx, look.sprite, RUNNER_X, ground - RUNNER_H + this.y, stride, this.squash);

    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.textAlign = 'center';
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.fillStyle = look.solvedText;
    for (const note of this.floats) {
      ctx.globalAlpha = Math.max(0, note.life);
      ctx.fillText('solved ✓', note.x, note.y);
    }
    ctx.globalAlpha = 1;
    this.drawScore();
    ctx.restore();
  }

  private drawObstacle({ x, w, h, problem, cleared, tagWidth }: Obstacle) {
    const { ctx, look, width, ground } = this;
    const top = ground - h;
    const hit = this.hit === problem;
    ctx.fillStyle = hit ? '#EA4335' : cleared ? '#34A853' : look.obstacle;
    ctx.beginPath();
    ctx.roundRect(x, top, w, h, 4);
    ctx.fill();
    ctx.fillStyle = cleared || hit ? 'rgb(255 255 255 / 0.85)' : look.stripe;
    ctx.fillRect(x + 4, top + 5, w - 8, 2);
    ctx.fillRect(x + 4, top + 10, (w - 8) * 0.6, 2);

    const tag = tagWidth + (cleared ? 12 : 0);
    // stay readable at the edge the problem comes in from
    const left = Math.min(width - tag - 2, x + w / 2 - tag / 2);
    ctx.fillStyle = cleared ? look.solvedTag : hit ? look.hitTag : look.tag;
    ctx.beginPath();
    ctx.roundRect(left, top - 26, tag, 18, 9);
    ctx.fill();
    ctx.fillStyle = cleared ? look.solvedText : look.tagText;
    ctx.font = TAG_FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText((cleared ? '✓ ' : '') + problem.p, left + 7, top - 16.5);
    ctx.textBaseline = 'alphabetic';
  }

  private drawScore() {
    const { ctx, look, width } = this;
    const total = this.options.problems.length;
    const bar = 90;
    ctx.fillStyle = look.score;
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(
      `SOLVED ${String(this.unlocked.size).padStart(2, '0')}/${String(total).padStart(2, '0')}`,
      width - 14,
      22,
    );
    ctx.fillStyle = look.bar;
    ctx.fillRect(width - 14 - bar, 30, bar, 3);
    ctx.fillStyle = '#34A853';
    ctx.fillRect(width - 14 - bar, 30, (bar * this.unlocked.size) / total, 3);
    ctx.textAlign = 'left';
  }
}
