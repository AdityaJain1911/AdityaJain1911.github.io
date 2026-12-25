import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import type { ReactNode } from 'react';
import { Providers } from '@/components/providers/Providers';
import { LIVE_URL } from '@/data/portfolioData';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-jetbrains',
});

const URL = LIVE_URL['people-ops'];

export const metadata: Metadata = {
  title: 'Aditya Jain: a Doodle, a drive, a game and a history (an independent concept)',
  description:
    'An independent concept by Aditya Jain: a Doodle made of coloured beads, a 3D drive through his career, an offline game and his search history. Not affiliated with Google.',
  // A private pitch shared by direct link: keep it out of search engines
  robots: { index: false, follow: false },
  icons: {
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Ccircle cx='18' cy='18' r='13' fill='%231A66E0'/%3E%3Ccircle cx='46' cy='18' r='13' fill='%23E0251B'/%3E%3Ccircle cx='18' cy='46' r='13' fill='%23F7B500'/%3E%3Ccircle cx='46' cy='46' r='13' fill='%231E8E3E'/%3E%3C/svg%3E",
  },
  openGraph: {
    type: 'website',
    siteName: 'Aditya Jain, portfolio',
    title: 'Should Google hire Aditya Jain? The 30-second answer',
    description:
      'People Operations pitch from a PGP student in HR, class of 2027: a 600+ employee survey that changed a review policy, ~100 exit interviews analysed, a live product. An independent concept, not affiliated with Google.',
    url: URL,
    images: [
      {
        url: `${URL}preview-hr.jpg`,
        width: 1200,
        height: 630,
        alt: "Aditya's name in coloured beads above a search bar asking should Google hire Aditya Jain, with six small 3D objects around it, one for each project",
      },
    ],
  },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#FFFFFF',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${jetbrains.variable}`}>
      <body className="font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
