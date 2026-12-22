import { createFlag } from '@/lib/flag';

/** On only after the visitor turns it on, and off again on every visit. */
export const soundOn = createFlag();

interface Player {
  context: AudioContext;
  master: GainNode;
  noise: AudioBuffer;
  engine: { tone: OscillatorNode; filter: BiquadFilterNode; gain: GainNode };
}
let player: Player | null = null;
let sleep = 0;

/** Everything is made here, in the browser: no files to download. */
function build(): Player | null {
  if (typeof AudioContext === 'undefined') return null;
  const context = new AudioContext();
  const master = context.createGain();
  master.gain.value = 0;
  master.connect(context.destination);

  const noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  const tone = context.createOscillator();
  tone.type = 'sawtooth';
  tone.frequency.value = 44;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 200;
  const gain = context.createGain();
  gain.gain.value = 0;
  tone.connect(filter).connect(gain).connect(master);
  tone.start();
  return { context, master, noise, engine: { tone, filter, gain } };
}

const ready = () => (soundOn.get() && player?.context.state === 'running' ? player : null);

/** Call it from a click: browsers only let sound start there. */
export function toggleSound() {
  const on = !soundOn.get();
  if (on) {
    player ??= build();
    if (!player) return;
    window.clearTimeout(sleep);
    void player.context.resume();
    player.master.gain.setTargetAtTime(0.8, player.context.currentTime, 0.15);
  } else if (player) {
    const { context, master } = player;
    master.gain.setTargetAtTime(0, context.currentTime, 0.06);
    sleep = window.setTimeout(() => void context.suspend(), 400);
  }
  soundOn.set(on);
}

/** Quiet while the page is in another tab. Returns the clean-up. */
export function watchTab() {
  const change = () => {
    if (!player || !soundOn.get()) return;
    void (document.hidden ? player.context.suspend() : player.context.resume());
  };
  document.addEventListener('visibilitychange', change);
  return () => document.removeEventListener('visibilitychange', change);
}

function note(p: Player, frequency: number, at: number, seconds: number, volume: number) {
  const tone = p.context.createOscillator();
  const gain = p.context.createGain();
  tone.type = 'square';
  tone.frequency.value = frequency;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.008);
  gain.gain.setValueAtTime(volume, at + seconds * 0.7);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
  tone.connect(gain).connect(p.master);
  tone.start(at);
  tone.stop(at + seconds + 0.02);
}

function burst(
  p: Player,
  at: number,
  seconds: number,
  type: BiquadFilterType,
  frequency: number,
  volume: number,
) {
  const source = p.context.createBufferSource();
  source.buffer = p.noise;
  const filter = p.context.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  const gain = p.context.createGain();
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
  source.connect(filter).connect(gain).connect(p.master);
  source.start(at, Math.random() * 0.4, seconds + 0.05);
}

/** Two cheerful toots */
export function horn() {
  const p = ready();
  if (!p) return;
  const now = p.context.currentTime + 0.01;
  for (const at of [now, now + 0.2]) {
    note(p, 392, at, 0.15, 0.05);
    note(p, 494, at, 0.15, 0.04);
  }
}

/** A firework that opens in `wait` seconds: a soft thump, then a crackle */
export function firework(wait: number, loud = 1) {
  const p = ready();
  if (!p) return;
  const at = p.context.currentTime + wait;
  burst(p, at, 0.45, 'lowpass', 170, 0.34 * loud);
  burst(p, at, 0.07, 'highpass', 1800, 0.07 * loud);
  for (let i = 0; i < 7; i++) {
    burst(
      p,
      at + 0.12 + Math.random() * 0.6,
      0.035,
      'bandpass',
      2600 + Math.random() * 3200,
      0.06 * loud,
    );
  }
}

let lastSpeed = -1;
/** 0 parked, 1 at full speed. Cheap to call on every frame. */
export function engine(speed: number) {
  const p = ready();
  if (!p) {
    lastSpeed = -1;
    return;
  }
  if (Math.abs(speed - lastSpeed) < 0.02 && (speed > 0 || lastSpeed === 0)) return;
  lastSpeed = speed;
  const now = p.context.currentTime;
  const { tone, filter, gain } = p.engine;
  gain.gain.setTargetAtTime(speed > 0.01 ? 0.03 + 0.035 * speed : 0, now, 0.18);
  tone.frequency.setTargetAtTime(42 + 40 * speed, now, 0.22);
  filter.frequency.setTargetAtTime(190 + 280 * speed, now, 0.22);
}
