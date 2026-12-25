'use client';

import type { ComponentProps } from 'react';
import { useRole } from '@/context/RoleContext';
import { fromQuick, hrefForRole, newTabProps } from '@/lib/links';

/**
 * A plain <a> that carries the active role to the main site. It is not next/link
 * on purpose: next/link would prepend basePath to links that leave this app.
 */
export function SiteLink({ href, quick = false, ...props }: SiteLinkProps) {
  const { role } = useRole();
  const target = quick ? fromQuick(hrefForRole(href, role)) : hrefForRole(href, role);
  return <a href={target} {...newTabProps(target)} {...props} />;
}
type SiteLinkProps = ComponentProps<'a'> & {
  href: string;
  /** The link is on the quick view */
  quick?: boolean;
};
