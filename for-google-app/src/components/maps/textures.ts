import { CanvasTexture, DataTexture, LinearFilter, SRGBColorSpace } from 'three';
import type { Texture } from 'three';

/** A soft-edged square, the baked shadow under everything; or round, for the headlights. */
export function softPatch(round = false): Texture {
  const size = 64;
  const data = new Uint8Array(size * size * 4).fill(255);
  const from = (i: number) => Math.abs(((i + 0.5) / size) * 2 - 1);
  const edge = (distance: number) => {
    const t = Math.min(1, Math.max(0, 1 - distance) / (round ? 0.9 : 0.55));
    return t * t * (3 - 2 * t);
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [dx, dy] = [from(x), from(y)];
      data[(y * size + x) * 4 + 3] = 255 * (round ? edge(Math.hypot(dx, dy)) : edge(dx) * edge(dy));
    }
  }
  const texture = new DataTexture(data, size, size);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function painted(width: number, height: number, paint: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d')!);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** A stop's name on a white pill, like a place on a map. Returns its width over its height. */
export function nameTag(name: string, color: string, family: string) {
  const height = 96;
  const font = `700 40px ${family}`;
  const ruler = document.createElement('canvas').getContext('2d')!;
  ruler.font = font;
  const width = Math.ceil(ruler.measureText(name).width) + 124;
  const texture = painted(width, height, (g) => {
    g.shadowColor = 'rgba(32,33,36,.35)';
    g.shadowBlur = 10;
    g.shadowOffsetY = 3;
    g.fillStyle = '#fff';
    g.beginPath();
    g.roundRect(10, 10, width - 20, height - 22, 37);
    g.fill();
    g.shadowColor = 'transparent';
    g.fillStyle = color;
    g.beginPath();
    g.arc(49, 47, 15, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#202124';
    g.font = font;
    g.textBaseline = 'middle';
    g.fillText(name, 80, 49);
  });
  return { texture, ratio: width / height };
}

export function hopeSign(family: string) {
  return painted(560, 260, (g) => {
    g.fillStyle = '#20242c';
    g.fillRect(0, 0, 560, 260);
    g.textAlign = 'center';
    g.fillStyle = '#fff';
    g.font = `700 66px ${family}`;
    g.fillText('Hoping to add', 280, 122);
    g.fillStyle = '#aeb9d2';
    g.font = `500 40px ${family}`;
    g.fillText('this to his map', 280, 186);
  });
}

/** Light rays from the middle, for behind the last building */
export function lightRays() {
  return painted(256, 256, (g) => {
    g.translate(128, 128);
    for (let i = 0; i < 26; i++) {
      const angle = (i / 26) * Math.PI * 2 + ((i * 7) % 5) * 0.03;
      const half = 0.022 + ((i * 11) % 5) * 0.014;
      g.fillStyle = `rgba(255,255,255,${0.2 + ((i * 13) % 7) * 0.07})`;
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, 128, angle - half, angle + half);
      g.fill();
    }
    const fade = g.createRadialGradient(0, 0, 0, 0, 0, 126);
    fade.addColorStop(0, 'rgba(0,0,0,1)');
    fade.addColorStop(0.35, 'rgba(0,0,0,.55)');
    fade.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = fade;
    g.fillRect(-128, -128, 256, 256);
  });
}

/** What the car says when it honks */
export function beepTag(family: string) {
  return painted(256, 128, (g) => {
    g.fillStyle = '#1a73e8';
    g.beginPath();
    g.roundRect(8, 8, 240, 84, 42);
    g.fill();
    g.beginPath();
    g.moveTo(104, 88);
    g.lineTo(152, 88);
    g.lineTo(128, 120);
    g.fill();
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `700 34px ${family}`;
    g.fillText('Beep beep!', 128, 53);
  });
}
