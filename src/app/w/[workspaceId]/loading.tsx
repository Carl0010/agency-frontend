'use client';

import { WorkspaceRouteSkeleton } from '@/components/route-skeleton';

/** While a workspace page loads, show a skeleton in that page's own shape. */
export default function WorkspaceLoading() {
  return <WorkspaceRouteSkeleton />;
}
