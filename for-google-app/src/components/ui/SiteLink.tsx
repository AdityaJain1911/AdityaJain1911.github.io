'use client';

import type { ComponentProps } from 'react';
import { useRole } from '@/context/RoleContext';
import { hrefForRole, newTabProps } from '@/lib/links';

/**
 * A plain <a> that carries the active role to the main site. It is not next/link
 * on purpose: next/link would prepend basePath to links that leave this app.
 */
export function SiteLink({ href, ...props }: ComponentProps<'a'> & { href: string }) {
  const { role } = useRole();
  const target = hrefForRole(href, role);
  return <a href={target} {...newTabProps(target)} {...props} />;
}
