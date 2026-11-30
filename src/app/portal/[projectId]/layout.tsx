import { Suspense, type ReactNode } from 'react';
import { PortalRouteSkeleton } from '@/components/portal/portal-route-skeleton';
import PortalProjectLayout from './layout-client';

// Built on first visit, then served from the CDN: no server function on later clicks.
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

export default function Layout({ children }: { children: ReactNode }) {
  // useSearchParams below needs a boundary once the page is prerendered.
  return (
    <Suspense fallback={<PortalRouteSkeleton />}>
      <PortalProjectLayout>{children}</PortalProjectLayout>
    </Suspense>
  );
}
