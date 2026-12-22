'use client';

import { SiteLink } from '@/components/ui/SiteLink';
import { useRole } from '@/context/RoleContext';
import { LINKS } from '@/data/portfolioData';

export function SiteFooter() {
  const { cv } = useRole();
  const links = [
    ['Email', LINKS.email],
    ['LinkedIn', LINKS.linkedin],
    ['CV', cv.href],
    ['Book 15 min', LINKS.book],
    ['Full portfolio', LINKS.portfolio],
  ] as const;

  return (
    // The bottom padding keeps the last line clear of the dock
    <footer className="border-t border-line pt-8 pb-40 text-sm text-muted sm:pb-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <nav aria-label="Contact" className="flex flex-wrap gap-x-6 gap-y-2">
          {links.map(([label, href]) => (
            <SiteLink key={label} href={href} className="text-link">
              {label}
            </SiteLink>
          ))}
        </nav>
        <p className="mt-4">
          An independent concept by Aditya Jain · not affiliated with Google. Every figure about his
          work is from his CV and case files.
        </p>
      </div>
    </footer>
  );
}
