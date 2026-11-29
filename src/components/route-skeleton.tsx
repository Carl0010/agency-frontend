'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import {
  BillingSkeleton, BoardSkeleton, ChatSkeleton, GenericPageSkeleton, ImportJobSkeleton, InboxPageSkeleton,
  NotificationPrefsSkeleton, PageHeaderSkeleton, ProjectsPageSkeleton, SearchResultsSkeleton, TeamPageSkeleton,
  TeamsPageSkeleton, MembersListSkeleton,
} from '@/components/skeleton';
import { boardViewFrom, routeSkeleton } from '@/lib/route-skeleton';

/** The skeleton shaped like the workspace page at the current address. */
export function WorkspaceRouteSkeleton() {
  const pathname = usePathname();
  const view = boardViewFrom(useSearchParams().get('view'));
  switch (routeSkeleton(pathname)) {
    case 'projects': return <ProjectsPageSkeleton />;
    case 'teams': return <TeamsPageSkeleton />;
    case 'admin-teams': return <TeamsPageSkeleton form />;
    case 'team': return <TeamPageSkeleton />;
    case 'inbox': return <InboxPageSkeleton />;
    case 'search': return <main className="ui-page"><PageHeaderSkeleton /><SearchResultsSkeleton /></main>;
    case 'members': return <main className="ui-page"><PageHeaderSkeleton /><MembersListSkeleton /></main>;
    case 'billing': return <BillingSkeleton />;
    case 'notifications': return <main className="ui-page"><PageHeaderSkeleton description /><NotificationPrefsSkeleton /></main>;
    case 'import-job': return <ImportJobSkeleton />;
    case 'board': case 'my-tasks': return <BoardSkeleton view={view} />;
    case 'chat': return <ChatSkeleton />;
    default: return <GenericPageSkeleton />;
  }
}
