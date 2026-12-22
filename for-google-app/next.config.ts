import path from 'node:path';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';
import type { NextConfig } from 'next';

const config: NextConfig = {
  output: 'export',
  basePath: '/for/google',
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: { root: path.resolve(import.meta.dirname) },
  // The repo's rules live in the root CLAUDE.md; don't generate an AGENTS.md here
  agentRules: false,
  experimental: { agentUpgrade: false },
  // Keep the dev badge clear of the header, the captions and the recruiter dock
  devIndicators: { position: 'bottom-right' },
};

export default function nextConfig(phase: string): NextConfig {
  if (phase !== PHASE_DEVELOPMENT_SERVER) return config;

  // Dev only: Next warns that redirects don't work with a static export, which is fine,
  // because on the real site GitHub Pages serves these files itself.
  return {
    ...config,
    // Also pick up src/app/repo-root/[...path]/route.dev.ts
    pageExtensions: ['tsx', 'ts', 'dev.ts'],
    async redirects() {
      const local = { basePath: false, permanent: false } as const;
      const root = '/for/google/repo-root';
      return [
        { source: '/', destination: '/for/google/', ...local },
        { source: '/files/:file', destination: `${root}/files/:file`, ...local },
        {
          source: '/aditya-headshot.jpg',
          destination: `${root}/aditya-headshot.jpg`,
          ...local,
        },
      ];
    },
  };
}
