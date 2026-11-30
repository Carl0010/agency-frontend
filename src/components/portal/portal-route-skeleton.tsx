'use client';

import { usePathname } from 'next/navigation';
import { PortalSkeleton } from '@/components/skeleton';

/** The guest portal while it loads: the board, the Shared channel or a card, by address. */
export function PortalRouteSkeleton() {
  const pathname = usePathname();
  return <PortalSkeleton view={/\/chat(\/|$)/.test(pathname) ? 'chat' : /\/c\//.test(pathname) ? 'card' : 'board'} />;
}
