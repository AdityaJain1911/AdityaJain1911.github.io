// Dev only. The CVs, decks and headshot live at the repo root, outside this app: on the
// real site they are siblings of /for/google/. next.config.ts maps their URLs here while
// developing. Builds ignore *.dev.ts, so this never reaches the static export.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { FILES } from '@/data/portfolioData';

export const dynamic = 'force-static';
export const dynamicParams = false;

const SERVED = [['aditya-headshot.jpg'], ...FILES.map((file) => ['files', file.f])];

export const generateStaticParams = () => SERVED.map((segments) => ({ path: segments }));

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await params;
  const file = SERVED.find((served) => served.join('/') === segments.join('/'));
  if (!file) return new Response('Not found', { status: 404 });

  const body = await readFile(path.join(process.cwd(), '..', ...file));
  const type = file[0] === 'files' ? 'application/pdf' : 'image/jpeg';
  return new Response(new Uint8Array(body), { headers: { 'content-type': type } });
}
