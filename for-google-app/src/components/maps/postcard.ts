import type { Stop } from '@/data/portfolioData';
import { driveState } from './driveState';

const COLORS = ['#4285F4', '#EA4335', '#FBBC05', '#34A853'];

/** Draws the view onto a white-bordered card and downloads it. False if there is no scene. */
export async function savePostcard(stop: Stop): Promise<boolean> {
  const view = driveState.snapshot?.();
  if (!view) return false;

  const card = document.createElement('canvas');
  card.width = 1600;
  card.height = 1100;
  const g = card.getContext('2d')!;
  const family = getComputedStyle(document.body).fontFamily;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, card.width, card.height);

  // the picture covers its frame; copy it now, before the next frame clears it
  const [x, y, w, h] = [40, 40, 1520, 880];
  const scale = Math.max(w / view.width, h / view.height);
  const [sw, sh] = [w / scale, h / scale];
  g.drawImage(view, (view.width - sw) / 2, (view.height - sh) / 2, sw, sh, x, y, w, h);

  g.fillStyle = '#202124';
  g.font = `700 50px ${family}`;
  g.fillText(stop.name, 44, 998);
  g.fillStyle = '#5f6368';
  g.font = `500 29px ${family}`;
  g.fillText(`${stop.role} · ${stop.when}`, 44, 1048);
  g.textAlign = 'right';
  g.fillText('Aditya Maps · Drive his career', 1556, 1048);
  COLORS.forEach((color, i) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(1444 + i * 34, 984, 11, 0, Math.PI * 2);
    g.fill();
  });

  const blob = await new Promise<Blob | null>((done) => card.toBlob(done, 'image/png'));
  if (!blob) return false;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `aditya-maps-${stop.key}.png`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 3000);
  return true;
}
