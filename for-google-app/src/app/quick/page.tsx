import type { Metadata } from 'next';
import { QuickView } from '@/components/sections/QuickView';

export const metadata: Metadata = {
  title: 'Aditya Jain: the quick view (an independent concept)',
  description:
    'Top results, his part in each project, and what shipped versus what was proposed. An independent concept by Aditya Jain, not affiliated with Google.',
};

export default function Page() {
  return <QuickView />;
}
