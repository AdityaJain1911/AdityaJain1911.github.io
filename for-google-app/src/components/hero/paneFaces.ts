import { CanvasTexture, LinearMipmapLinearFilter, NoColorSpace } from 'three';
import { PROJECT_PANES } from '@/data/portfolioData';
import type { Project, ProjectId } from '@/data/portfolioData';

type Dot = (x: number, y: number, radius: number) => void;
const TAU = Math.PI * 2;

/** Each pane's picture, drawn in dots like the wordmark. Units: -1 to 1, y down. */
const MOTIFS: Record<ProjectId, (dot: Dot) => void> = {
  // a clock
  caseforge(dot) {
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * TAU;
      dot(Math.cos(a), Math.sin(a), i % 12 ? 0.032 : 0.062);
    }
    for (let i = 0; i < 9; i++) dot(0, -i * 0.085, 0.034);
    for (let i = 1; i < 7; i++) dot(i * 0.085, i * 0.05, 0.034);
  },
  // a circle of six people
  threads(dot) {
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU - 1.571;
      const next = ((k + 1) / 6) * TAU - 1.571;
      const x = Math.cos(a) * 0.78;
      const y = Math.sin(a) * 0.78;
      for (let i = 0; i < 12; i++) {
        const b = (i / 12) * TAU;
        dot(x + Math.cos(b) * 0.17, y + Math.sin(b) * 0.17, 0.034);
      }
      dot(x, y, 0.06);
      for (let i = 1; i < 6; i++) {
        const t = 0.22 + (i / 6) * 0.56;
        dot(x + (Math.cos(next) * 0.78 - x) * t, y + (Math.sin(next) * 0.78 - y) * t, 0.02);
      }
    }
  },
  // rain
  gostops(dot) {
    for (let r = 0; r < 9; r++) {
      for (let i = 0; i < 9; i++) {
        const y = -1 + r * 0.25 + (i % 2) * 0.12;
        const x = -0.95 + i * 0.235 - r * 0.03;
        for (let j = 0; j < 3; j++) dot(x - j * 0.014, y + j * 0.05, 0.034 - j * 0.008);
      }
    }
  },
  // one line that climbs, one that only wobbles
  metrics(dot) {
    for (let i = 0; i < 26; i++) {
      const t = i / 25;
      dot(-1 + t * 2, 0.85 - t ** 1.5 * 1.65, 0.042);
      if (i % 2) dot(-1 + t * 2, 0.62 + Math.sin(i * 2.4) * 0.13, 0.024);
    }
  },
  // five lenses
  cfo(dot) {
    for (let k = 0; k < 5; k++) {
      const radius = 0.2 + k * 0.2;
      const n = 12 + k * 11;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        dot(Math.cos(a) * radius, Math.sin(a) * radius, k === 4 ? 0.034 : 0.026);
      }
    }
  },
  // ten teams, one winner
  weekend(dot) {
    for (let k = 0; k < 10; k++) {
      const x = -0.86 + (k % 5) * 0.43;
      const y = k < 5 ? -0.3 : 0.3;
      const winner = k === 2;
      for (let r = 0; r < (winner ? 4 : 1); r++) {
        const n = winner ? 6 * r || 1 : 14;
        const radius = winner ? r * 0.058 : 0.15;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU;
          dot(x + Math.cos(a) * radius, y + Math.sin(a) * radius, winner ? 0.03 : 0.018);
        }
      }
    }
  },
};

/** The writing on a pane. The glass shader reads only its alpha. */
export function paneFace(project: Project, family: string, anisotropy: number): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 760;
  const g = canvas.getContext('2d')!;
  const { stat, lab } = PROJECT_PANES[project.id];
  g.fillStyle = '#fff';

  MOTIFS[project.id]((x, y, radius) => {
    g.beginPath();
    g.arc(880 + x * 205, 300 + y * 205, radius * 205, 0, TAU);
    g.fill();
  });

  const [first, ...rest] = project.name.split(' ');
  const lines = project.name.length > 11 ? [first, rest.join(' ')] : [project.name];
  g.font = `600 116px ${family}`;
  g.letterSpacing = '-4px';
  lines.forEach((line, i) => g.fillText(line, 78, 676 - (lines.length - 1 - i) * 120));
  g.letterSpacing = '-1px';
  g.font = `600 62px ${family}`;
  g.fillText(stat, 80, 138);
  g.globalAlpha = 0.82;
  g.letterSpacing = '0px';
  g.font = `500 34px ${family}`;
  g.fillText(lab, 82, 190);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = NoColorSpace;
  texture.anisotropy = Math.min(8, anisotropy);
  texture.minFilter = LinearMipmapLinearFilter;
  return texture;
}
