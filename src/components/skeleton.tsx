import type { ReactNode } from 'react';
import { BrandMark } from '@/components/icon';

/** Decorative shapes share semantic surfaces in both themes. */
export function Skeleton({ className = '' }: { className?: string }) {
  return <span aria-hidden="true" className={`skeleton-shape block rounded-md bg-muted ${className}`} />;
}

export function LoadingRegion({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return <div role="status" aria-busy="true" className={`skeleton-region ${className}`} data-testid="loading-skeleton">
    <span className="sr-only">{label}</span>
    <div aria-hidden="true">{children}</div>
  </div>;
}

/**
 * Full-screen loader for app boot and redirects, before any layout exists to hold a skeleton:
 * the brand mark inside a spinning ring, with the product name below. It fades in after a short
 * delay so quick loads never flash it. Content inside a page keeps using the skeletons above.
 */
export function AppLoader({ label = 'Loading Agency' }: { label?: string }) {
  return <div role="status" aria-busy="true" className="app-loader flex min-h-dvh flex-col items-center justify-center gap-5 p-6" data-testid="app-loader">
    <span className="sr-only">{label}</span>
    <div aria-hidden="true" className="relative grid size-24 place-items-center">
      <svg viewBox="0 0 96 96" className="app-loader-ring absolute inset-0 size-full" fill="none">
        <circle cx="48" cy="48" r="44" strokeWidth="4" className="stroke-muted" />
        <circle cx="48" cy="48" r="44" strokeWidth="4" strokeLinecap="round" pathLength="100" strokeDasharray="28 72" className="stroke-primary" />
      </svg>
      <BrandMark className="size-12 rounded-xl" glyphClassName="size-7" />
    </div>
    <span aria-hidden="true" className="text-page font-semibold tracking-tight">Agency</span>
  </div>;
}

export function CardSkeleton() {
  return <LoadingRegion label="Loading card details" className="space-y-6" >
    <div className="space-y-6">
      <div className="space-y-3"><Skeleton className="h-3 w-20" /><Skeleton className="h-7 w-4/5" /><Skeleton className="h-3 w-2/5" /></div>
      <div className="flex gap-2"><Skeleton className="h-7 w-20 rounded-full" /><Skeleton className="h-7 w-24 rounded-full" /></div>
      <div className="space-y-3"><Skeleton className="h-3 w-24" /><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-3/4" /></div>
      <div className="space-y-3 border-t border-border pt-5"><Skeleton className="h-3 w-24" /><Skeleton className="h-20 w-full" /><Skeleton className="h-9 w-24" /></div>
    </div>
  </LoadingRegion>;
}

export function BoardSkeleton({ view = 'kanban' }: { view?: 'kanban' | 'list' | 'calendar' }) {
  return <LoadingRegion label="Loading board" className="h-full min-h-0 overflow-hidden bg-board-canvas">
    <ProjectHeaderSkeleton />
    <div className="flex items-center justify-between gap-4 border-b border-border bg-chrome px-3 py-1.5 sm:px-4 sm:py-2"><div className="flex gap-1"><Skeleton className="h-8 w-16" /><Skeleton className="h-8 w-14" /><Skeleton className="hidden h-8 w-20 sm:block" /></div><Skeleton className="h-8 w-48 max-w-[40%]" /></div>
    {view === 'calendar' ? <div className="m-4 grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-border bg-border">{Array.from({ length: 35 }, (_, day) => <div key={day} className="min-h-24 bg-surface p-2"><Skeleton className="size-5 rounded-full" /></div>)}</div> : view === 'list' ? <div className="m-4 overflow-hidden rounded-lg border border-border bg-surface">{[0, 1, 2].map((section) => <div key={section}><div className="border-b border-border bg-subtle p-4"><Skeleton className="h-4 w-32" /></div>{[0, 1].map((row) => <div key={row} className="flex gap-6 border-b border-border-subtle p-4"><Skeleton className="h-3 w-12" /><Skeleton className="h-3 w-1/2" /><Skeleton className="ml-auto hidden h-3 w-20 sm:block" /></div>)}</div>)}</div> : <div className="flex items-start gap-4 overflow-hidden p-4">{[0, 1, 2].map((column) => <div key={column} className={`w-80 shrink-0 rounded-xl border border-border bg-subtle p-3 ${column > 0 ? 'hidden sm:block' : ''}`}>
      <div className="mb-4 flex items-center justify-between p-1"><Skeleton className="h-4 w-28" /><Skeleton className="size-5" /></div>
      {[0, 1, 2].slice(0, column === 1 ? 2 : 3).map((card) => <div key={card} className="mb-3 space-y-4 rounded-lg border border-border bg-surface p-4"><Skeleton className="h-3 w-16" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-2/3" /><div className="flex items-center justify-between border-t border-border-subtle pt-3"><Skeleton className="h-3 w-12" /><Skeleton className="size-6 rounded-full" /></div></div>)}
    </div>)}</div>}
  </LoadingRegion>;
}

/* Page-shaped skeletons. Each mirrors the page it stands in for (same panels, rows and gaps), so the
   content lands where the shapes were. Shapes only: no fake text, inputs or buttons. */

const PAGE = 'ui-page';

/** The `PageHeader` row: a title, optional actions on the right, optional description underneath. */
export function PageHeaderSkeleton({ actions = 0, description = false, titleWidth = 'w-32' }: { actions?: number; description?: boolean; titleWidth?: string }) {
  return <div className="mb-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 sm:mb-7">
    <Skeleton className={`h-7 ${titleWidth}`} />
    {actions ? <div className="flex gap-2">{Array.from({ length: actions }, (_, index) => <Skeleton key={index} className={`h-9 ${index === actions - 1 ? 'w-28' : 'w-9 sm:w-36'}`} />)}</div> : <span />}
    {description ? <div className="col-span-2 mt-2 space-y-1.5"><Skeleton className="h-3 w-full max-w-xl" /><Skeleton className="h-3 w-2/3 max-w-md" /></div> : null}
  </div>;
}

/** A search field with filter buttons beside it, as above the projects and teams tables. */
function SearchBarSkeleton({ filters = 3 }: { filters?: number }) {
  return <div className="mb-4 flex flex-wrap items-center gap-2"><Skeleton className="h-10 min-w-0 flex-1 sm:w-72 sm:flex-none" /><Skeleton className="h-10 w-24 sm:hidden" />
    {Array.from({ length: filters }, (_, index) => <Skeleton key={index} className="hidden h-9 w-24 sm:block" />)}</div>;
}

function rows(count: number) { return Array.from({ length: count }, (_, index) => index); }
const WIDTHS = ['w-2/5', 'w-1/2', 'w-1/3', 'w-3/5', 'w-2/5', 'w-1/2', 'w-1/4', 'w-1/3'];
const width = (index: number) => WIDTHS[index % WIDTHS.length];

/** Projects page table: header row, then icon and name, people, status pill and the row menu. */
export function ProjectsTableSkeleton({ count = 6 }: { count?: number }) {
  return <LoadingRegion label="Loading projects">
    <div className="ui-panel overflow-hidden">
      <div className="hidden grid-cols-[minmax(0,2fr)_minmax(0,1fr)_8rem_2.75rem] gap-4 border-b border-border bg-subtle px-4 py-3 sm:grid"><Skeleton className="h-2.5 w-12" /><Skeleton className="h-2.5 w-16" /><Skeleton className="h-2.5 w-12" /><span /></div>
      {rows(count).map((index) => <div key={index} className="grid grid-cols-[minmax(0,1fr)_auto_2.75rem] items-center gap-x-3 gap-y-2 border-b border-border px-4 py-2.5 last:border-b-0 sm:min-h-14 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_8rem_2.75rem] sm:gap-x-4">
        <span className="flex min-w-0 items-center gap-3"><Skeleton className="size-7 shrink-0 rounded-md" /><Skeleton className={`h-3.5 ${width(index)}`} /></span>
        <span className="col-span-3 row-start-2 flex -space-x-1.5 pl-10 sm:col-span-1 sm:row-start-auto sm:pl-0">{rows(1 + (index % 3)).map((n) => <Skeleton key={n} className="size-[26px] rounded-full ring-2 ring-surface" />)}</span>
        <Skeleton className="h-6 w-20 rounded-full" />
        <Skeleton className="ml-auto size-8" />
      </div>)}
    </div>
  </LoadingRegion>;
}

export function ProjectsPageSkeleton() {
  return <main className={PAGE}><PageHeaderSkeleton actions={2} /><SearchBarSkeleton filters={4} /><ProjectsTableSkeleton /></main>;
}

/** Teams table: search and people filter, then team mark and name, member avatars, a chevron. */
export function TeamsTableSkeleton({ count = 5 }: { count?: number }) {
  return <LoadingRegion label="Loading teams" className="space-y-4">
    <div className="flex flex-col gap-3 sm:flex-row"><Skeleton className="h-10 sm:w-80" /><Skeleton className="h-10 sm:w-80" /></div>
    <div className="ui-panel overflow-hidden">
      <div className="hidden grid-cols-[minmax(0,2fr)_minmax(0,3fr)_2rem] gap-4 border-b border-border bg-subtle px-4 py-3 sm:grid"><Skeleton className="h-2.5 w-12" /><Skeleton className="h-2.5 w-16" /><span /></div>
      {rows(count).map((index) => <div key={index} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 border-b border-border px-4 py-3 last:border-b-0 sm:min-h-16 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_2rem]">
        <span className="flex min-w-0 items-center gap-3"><Skeleton className="size-8 shrink-0 rounded-full" /><Skeleton className={`h-3.5 ${width(index)}`} /></span>
        <span className="col-span-2 flex items-center gap-3 pl-11 sm:col-span-1 sm:pl-0"><span className="flex -space-x-1.5">{rows(2 + (index % 2)).map((n) => <Skeleton key={n} className="size-7 rounded-full ring-2 ring-surface" />)}</span><Skeleton className="hidden h-3 w-1/2 md:block" /></span>
        <Skeleton className="col-start-2 row-start-1 size-4 sm:col-start-auto sm:row-start-auto" />
      </div>)}
    </div>
  </LoadingRegion>;
}

/** The Teams module page, or Admin console → Teams with its create form (`form`). */
export function TeamsPageSkeleton({ form = false }: { form?: boolean }) {
  return <main className={PAGE}><PageHeaderSkeleton description={form} />
    {form ? <div className="mb-6 flex gap-2 rounded-xl border border-border bg-surface p-4"><Skeleton className="h-10 flex-1" /><Skeleton className="h-10 w-28" /></div> : null}
    <TeamsTableSkeleton /></main>;
}

/** A team's Projects card: heading and note, then project rows with icon, name, key and status. */
export function TeamProjectsSkeleton({ count = 3 }: { count?: number }) {
  return <LoadingRegion label="Loading projects" className="space-y-4">
    <div className="space-y-2"><Skeleton className="h-4 w-20" /><Skeleton className="h-3 w-3/4 max-w-sm" /></div>
    <div className="ui-panel divide-y divide-border">{rows(count).map((index) => <div key={index} className="flex items-center gap-3 px-4 py-3">
      <Skeleton className="size-7 shrink-0 rounded-md" /><span className="min-w-0 flex-1 space-y-1.5"><Skeleton className={`h-3.5 ${width(index)}`} /><Skeleton className="h-2.5 w-12" /></span><Skeleton className="h-6 w-20 rounded-full" />
    </div>)}</div>
  </LoadingRegion>;
}

/** A team page on Overview: name and tabs, the cover with the big mark, then projects beside members. */
export function TeamPageSkeleton() {
  return <main className={PAGE}><LoadingRegion label="Loading team">
    <div className="mb-3 flex items-center gap-3"><Skeleton className="size-9 rounded-full" /><Skeleton className="h-7 w-40" /></div>
    <div className="mb-5 flex gap-2 border-b border-border pb-2"><Skeleton className="h-8 w-20" /><Skeleton className="h-8 w-24" /><Skeleton className="h-8 w-28" /></div>
    <div className="relative mb-14 h-28 rounded-2xl bg-subtle sm:h-36"><Skeleton className="absolute -bottom-12 left-6 size-24 rounded-full ring-4 ring-background sm:left-10" /></div>
    <div className="mb-6 space-y-2 px-1 sm:px-4"><Skeleton className="h-6 w-48" /><Skeleton className="h-3 w-32" /></div>
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-4"><div className="space-y-2"><Skeleton className="h-4 w-20" /><Skeleton className="h-3 w-3/4 max-w-sm" /></div>
        <div className="ui-panel divide-y divide-border">{rows(3).map((index) => <div key={index} className="flex items-center gap-3 px-4 py-3"><Skeleton className="size-7 shrink-0 rounded-md" /><span className="min-w-0 flex-1 space-y-1.5"><Skeleton className={`h-3.5 ${width(index)}`} /><Skeleton className="h-2.5 w-12" /></span><Skeleton className="h-6 w-20 rounded-full" /></div>)}</div></div>
      <div className="ui-panel p-4"><div className="mb-3 flex items-center justify-between"><Skeleton className="h-4 w-20" /><Skeleton className="h-3 w-16" /></div><div className="flex flex-wrap gap-2">{rows(6).map((n) => <Skeleton key={n} className="size-9 rounded-full" />)}</div></div>
    </div>
  </LoadingRegion></main>;
}

/** Inbox rows: event icon, then title, body and context lines, and Mark read on unread ones. */
export function InboxListSkeleton({ count = 7 }: { count?: number }) {
  return <LoadingRegion label="Loading notifications">
    <div className="divide-y divide-border-subtle rounded-md border border-border bg-surface">{rows(count).map((index) => <div key={index} className="flex items-start gap-3 px-3 py-2.5">
      <Skeleton className="mt-0.5 size-5 shrink-0" />
      <span className="min-w-0 flex-1 space-y-1.5"><Skeleton className={`h-3.5 ${width(index + 3)}`} /><Skeleton className={`h-3 ${width(index)}`} /><Skeleton className="h-2.5 w-28" /></span>
      {index < 3 ? <Skeleton className="h-6 w-16 shrink-0" /> : null}
    </div>)}</div>
  </LoadingRegion>;
}

export function InboxPageSkeleton() {
  return <main className={PAGE}><div className="mb-3 flex items-center gap-2"><Skeleton className="h-7 w-20" /><div className="ml-auto flex gap-2"><Skeleton className="h-9 w-24" /><Skeleton className="h-9 w-28" /></div></div><InboxListSkeleton /></main>;
}

/** Admin console → Members rows: avatar, name and email, and the role on the right. */
export function MembersListSkeleton({ count = 6 }: { count?: number }) {
  return <LoadingRegion label="Loading members">
    <div className="divide-y divide-border rounded-lg border border-border bg-surface">{rows(count).map((index) => <div key={index} className="flex items-center gap-3 p-3">
      <Skeleton className="size-8 shrink-0 rounded-full" /><span className="min-w-0 flex-1 space-y-1.5"><Skeleton className={`h-3.5 ${width(index)}`} /><Skeleton className="h-3 w-1/3" /></span><Skeleton className="h-9 w-32" />
    </div>)}</div>
  </LoadingRegion>;
}

/** Search results: the counts line, then groups of hits with project, title and snippet. */
export function SearchResultsSkeleton() {
  return <LoadingRegion label="Searching">
    <Skeleton className="mb-4 h-3 w-72 max-w-full" />
    {[4, 2].map((count, group) => <div key={group} className="mb-5"><Skeleton className="mb-2 h-3.5 w-24" />
      <div className="divide-y divide-border-subtle rounded-md border border-border bg-surface">{rows(count).map((index) => <div key={index} className="space-y-1.5 px-3 py-2.5">
        <div className="flex gap-2"><Skeleton className="h-2.5 w-24" /><Skeleton className="ml-auto h-2.5 w-12" /></div><Skeleton className={`h-3.5 ${width(index + group)}`} /><Skeleton className="h-3 w-4/5" />
      </div>)}</div></div>)}
  </LoadingRegion>;
}

/** Notification preferences: the event table with In-app, Email and Push boxes. */
export function NotificationPrefsSkeleton({ count = 6 }: { count?: number }) {
  return <LoadingRegion label="Loading preferences">
    <div className="overflow-hidden rounded-md border border-border bg-surface">
      <div className="grid grid-cols-[minmax(0,1fr)_repeat(3,4.5rem)] gap-2 bg-background px-3 py-2.5"><Skeleton className="h-2.5 w-12" />{rows(3).map((n) => <Skeleton key={n} className="mx-auto h-2.5 w-10" />)}</div>
      <div className="divide-y divide-border-subtle">{rows(count).map((index) => <div key={index} className="grid grid-cols-[minmax(0,1fr)_repeat(3,4.5rem)] items-center gap-2 px-3 py-3"><Skeleton className={`h-3.5 ${width(index + 1)}`} />{rows(3).map((n) => <Skeleton key={n} className="mx-auto size-4 rounded-sm" />)}</div>)}</div>
    </div>
  </LoadingRegion>;
}

/** Billing: title, the plan panel (name, status, price, seats, next charge, buttons) and exports. */
export function BillingSkeleton() {
  return <main className={`${PAGE} space-y-6`}><LoadingRegion label="Loading billing" className="space-y-6">
    <Skeleton className="h-8 w-28" />
    <div className="rounded-lg border border-border bg-surface p-4">
      <div className="flex items-center gap-3"><Skeleton className="h-6 w-32" /><Skeleton className="h-5 w-16 rounded-full" /><Skeleton className="ml-auto h-6 w-24" /></div>
      <Skeleton className="mt-3 h-3 w-3/4 max-w-md" />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">{rows(2).map((n) => <div key={n} className="space-y-1.5"><Skeleton className="h-3 w-16" /><Skeleton className="h-3.5 w-36" /></div>)}</div>
      <div className="mt-4 flex gap-2"><Skeleton className="h-9 w-36" /><Skeleton className="h-9 w-36" /></div>
    </div>
    <div className="rounded-lg border border-border bg-surface p-4"><Skeleton className="h-5 w-32" /><Skeleton className="mt-2 h-3 w-2/3 max-w-sm" /><div className="mt-4 flex gap-2"><Skeleton className="h-9 w-28" /><Skeleton className="h-9 w-28" /></div></div>
  </LoadingRegion></main>;
}

/** An import's status page: heading, source line and the progress bar. */
export function ImportJobSkeleton() {
  return <main className={`${PAGE} space-y-4`}><LoadingRegion label="Loading import" className="space-y-4">
    <div className="space-y-2"><Skeleton className="h-8 w-48" /><Skeleton className="h-3 w-32" /></div>
    <div className="space-y-2"><Skeleton className="h-2 w-full rounded-full" /><Skeleton className="h-3 w-28" /></div>
  </LoadingRegion></main>;
}

/** Trello boards to pick from: name and last active, with Preview on the right. */
export function TrelloBoardsSkeleton({ count = 4 }: { count?: number }) {
  return <LoadingRegion label="Loading your Trello boards"><div className="divide-y divide-border">{rows(count).map((index) => <div key={index} className="flex items-center justify-between gap-3 py-2.5">
    <span className="min-w-0 flex-1 space-y-1.5"><Skeleton className={`h-3.5 ${width(index)}`} /><Skeleton className="h-2.5 w-28" /></span><Skeleton className="h-9 w-20" />
  </div>)}</div></LoadingRegion>;
}

/** Conversation messages: avatar, name and time, then a few lines of text. */
export function MessagesSkeleton({ count = 4, label = 'Loading messages', className = '' }: { count?: number; label?: string; className?: string }) {
  return <LoadingRegion label={label} className={className}><div className="space-y-4">{rows(count).map((index) => <div key={index} className="flex gap-3 py-1">
    <Skeleton className="size-8 shrink-0 rounded-full" />
    <div className="min-w-0 flex-1 space-y-2"><div className="flex gap-2"><Skeleton className="h-3 w-24" /><Skeleton className="h-2.5 w-10" /></div><Skeleton className={index % 2 ? 'h-3 w-3/5' : 'h-3 w-4/5'} />{index % 3 === 0 ? <Skeleton className="h-3 w-2/5" /> : null}</div>
  </div>)}</div></LoadingRegion>;
}

/** A project's header bar: icon and name, then (desktop) its section tabs and actions. */
export function ProjectHeaderSkeleton() {
  return <div aria-hidden="true" className="flex shrink-0 items-center gap-2 border-b border-border bg-chrome px-3 py-2 sm:gap-3 sm:px-4 sm:py-2.5">
    <Skeleton className="size-7 shrink-0 rounded-md" /><Skeleton className="h-5 w-40" />
    <span className="mx-0.5 hidden h-5 w-px bg-border sm:block" />
    <span className="hidden gap-1 sm:flex"><Skeleton className="h-7 w-16" /><Skeleton className="h-7 w-16" /><Skeleton className="h-7 w-16" /></span>
    <span className="ml-auto flex gap-2"><Skeleton className="hidden h-8 w-20 sm:block" /><Skeleton className="size-8" /></span>
  </div>;
}

/** A channel: the project header (in the workspace), the channel bar, messages and the composer. */
export function ChatSkeleton({ projectHeader = true }: { projectHeader?: boolean }) {
  return <LoadingRegion label="Loading channel" className="flex h-full min-h-0 flex-col">
    <div className="flex h-full min-h-0 flex-col">
      {projectHeader ? <ProjectHeaderSkeleton /> : null}
      <div className="flex items-center gap-2 border-b border-border-subtle bg-surface px-3 py-2.5"><Skeleton className="h-4 w-24" /><Skeleton className="h-4 w-14" /><span className="ml-auto flex -space-x-1.5">{rows(4).map((n) => <Skeleton key={n} className="size-6 rounded-full ring-2 ring-surface" />)}</span></div>
      <div className="min-h-0 flex-1 overflow-hidden p-4 sm:p-6"><div className="space-y-4">{rows(5).map((index) => <div key={index} className="flex gap-3 py-1"><Skeleton className="size-8 shrink-0 rounded-full" /><div className="min-w-0 flex-1 space-y-2"><div className="flex gap-2"><Skeleton className="h-3 w-24" /><Skeleton className="h-2.5 w-10" /></div><Skeleton className={index % 2 ? 'h-3 w-3/5' : 'h-3 w-4/5'} />{index % 3 === 0 ? <Skeleton className="h-3 w-2/5" /> : null}</div></div>)}</div></div>
      <div className="flex items-end gap-2 border-t border-border-subtle bg-surface p-3"><Skeleton className="h-14 flex-1" /><Skeleton className="size-9" /><Skeleton className="h-9 w-16" /></div>
    </div>
  </LoadingRegion>;
}

/** The guest portal's header: workspace mark and name, then the project. */
function PortalHeaderSkeleton() {
  return <div aria-hidden="true" className="flex shrink-0 items-center gap-3 border-b border-border bg-surface px-3 py-2"><Skeleton className="size-7" /><Skeleton className="h-3.5 w-24" /><Skeleton className="size-6 rounded-md" /><Skeleton className="h-4 w-36" /><Skeleton className="h-5 w-24 rounded-sm" /></div>;
}

/** The guest board: grouping bar, then lists of card tiles (one list at a time on phones). */
export function PortalBoardSkeleton() {
  return <LoadingRegion label="Loading board" className="flex h-full flex-col"><div className="flex h-full flex-col">
    <div className="flex items-center gap-3 border-b border-border bg-surface px-3 py-2"><Skeleton className="h-8 w-36" /><Skeleton className="h-3 w-40" /></div>
    <div className="flex gap-1 border-b border-border-subtle bg-surface px-2 py-1.5 sm:hidden">{rows(3).map((n) => <Skeleton key={n} className="h-7 w-20" />)}</div>
    <div className="flex min-h-0 flex-1 gap-3 overflow-hidden p-3">{rows(3).map((list) => <div key={list} className={`w-full shrink-0 rounded-lg bg-lane p-2 sm:w-72 ${list ? 'hidden sm:block' : ''}`}>
      <div className="mb-3 flex items-center justify-between px-1 pt-1"><Skeleton className="h-3.5 w-24" /><Skeleton className="h-3 w-4" /></div>
      <div className="space-y-2">{rows(list === 1 ? 2 : 3).map((card) => <div key={card} className="space-y-3 rounded-md border border-border bg-surface p-3"><Skeleton className="h-2.5 w-14" /><Skeleton className="h-3.5 w-full" /><Skeleton className="h-3.5 w-2/3" /></div>)}</div>
    </div>)}</div>
  </div></LoadingRegion>;
}

/** A guest's card page: back link, list and reference, title, labels, then description. */
export function PortalCardSkeleton() {
  return <LoadingRegion label="Loading card" className="px-4 py-5 sm:px-6 sm:py-6"><div className="space-y-6">
    <Skeleton className="h-4 w-16" />
    <div className="space-y-2"><Skeleton className="h-3 w-28" /><Skeleton className="h-6 w-3/4" /><div className="flex gap-2 pt-1"><Skeleton className="h-5 w-16" /><Skeleton className="h-5 w-20" /></div></div>
    <div className="space-y-2"><Skeleton className="h-3.5 w-24" /><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-3/5" /></div>
    <div className="space-y-3 border-t border-border pt-5"><Skeleton className="h-3.5 w-24" /><Skeleton className="h-16 w-full" /></div>
  </div></LoadingRegion>;
}

/** The whole guest portal: its header and the board, the Shared channel or a card. */
export function PortalSkeleton({ view = 'board' }: { view?: 'board' | 'chat' | 'card' }) {
  return <div className="flex h-full flex-col"><PortalHeaderSkeleton /><div aria-hidden="true" className="flex gap-1 border-b border-border bg-surface px-3 py-1.5"><Skeleton className="h-7 w-16" /><Skeleton className="h-7 w-16" /></div>
    <div className="min-h-0 flex-1">{view === 'chat' ? <ChatSkeleton projectHeader={false} /> : view === 'card' ? <PortalCardSkeleton /> : <PortalBoardSkeleton />}</div></div>;
}

/** The sign-in style card (invite, onboarding): brand, then a card with a title, fields and a button. */
export function AuthCardSkeleton({ wide = false, fields = 2, tiles = false }: { wide?: boolean; fields?: number; tiles?: boolean }) {
  return <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-12"><LoadingRegion label="Loading" className={`w-full ${wide ? 'max-w-2xl' : 'max-w-md'}`}>
    <div className="mb-7 flex items-center gap-2.5"><Skeleton className="size-8 rounded-lg" /><Skeleton className="h-5 w-20" /></div>
    <div className="rounded-xl border border-border bg-surface p-6 shadow-sm sm:p-8">
      <Skeleton className="mb-6 h-7 w-3/5" />
      {tiles ? <TemplateTilesSkeleton /> : <div className="space-y-4">{rows(fields).map((n) => <div key={n} className="space-y-2"><Skeleton className="h-3 w-24" /><Skeleton className="h-10 w-full" /></div>)}<div className="flex justify-between pt-1"><Skeleton className="h-9 w-16" /><Skeleton className="h-9 w-28" /></div></div>}
    </div>
  </LoadingRegion></main>;
}

/** First-run template choices: three tiles with name, description and counts. */
export function TemplateTilesSkeleton() {
  return <div className="grid gap-3 sm:grid-cols-3">{rows(3).map((n) => <div key={n} className="space-y-2 rounded-lg border border-border bg-surface p-4"><Skeleton className="h-4 w-24" /><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-4/5" /><Skeleton className="mt-1 h-2.5 w-20" /></div>)}</div>;
}

/** Sidebar links: a small icon and a name, at the sidebar's row height. */
export function NavRowsSkeleton({ label, count = 4 }: { label: string; count?: number }) {
  return <LoadingRegion label={label}><div className="space-y-0.5">{rows(count).map((index) => <div key={index} className="flex min-h-8 items-center gap-2 px-2.5 py-1"><Skeleton className="size-5 shrink-0 rounded-md" /><Skeleton className={`h-3 ${['w-3/5', 'w-2/5', 'w-1/2', 'w-1/3'][index % 4]}`} /></div>)}</div></LoadingRegion>;
}

/** Team checkboxes, as in Share with teams: box, team name and people count. */
export function TeamChecklistSkeleton({ count = 3 }: { count?: number }) {
  return <LoadingRegion label="Loading teams"><div className="space-y-1">{rows(count).map((index) => <div key={index} className="flex min-h-10 items-center gap-2 rounded-md bg-background px-3 py-2"><Skeleton className="size-4 shrink-0 rounded-sm" /><Skeleton className={`h-3 flex-none ${width(index)}`} /><Skeleton className="ml-auto h-2.5 w-14" /></div>)}</div></LoadingRegion>;
}

/** People with an access picker (project people, guests): avatar, name and email, access, Remove. */
export function PeopleRowsSkeleton({ label, count = 3, email = false }: { label: string; count?: number; email?: boolean }) {
  return <LoadingRegion label={label}><div className="divide-y divide-border">{rows(count).map((index) => <div key={index} className="flex items-center gap-2 py-2.5">
    <Skeleton className="size-7 shrink-0 rounded-full" /><span className="min-w-0 flex-1 space-y-1.5"><Skeleton className={`h-3 ${width(index)}`} />{email ? <Skeleton className="h-2.5 w-2/5" /> : null}</span><Skeleton className="h-9 w-36" /><Skeleton className="h-9 w-16" />
  </div>)}</div></LoadingRegion>;
}

/** Project access dialog: shared teams (name, Unshare) and the share form, then direct people. */
export function ProjectAccessSkeleton() {
  return <LoadingRegion label="Loading project access" className="space-y-4"><div className="space-y-4">
    <div className="space-y-3"><Skeleton className="h-4 w-16" />{rows(2).map((index) => <div key={index} className="flex items-center gap-2 py-1"><Skeleton className={`h-3 ${width(index)}`} /><Skeleton className="ml-auto h-9 w-20" /></div>)}<div className="flex gap-2"><Skeleton className="h-10 flex-1" /><Skeleton className="h-10 w-28" /></div></div>
    <div className="space-y-3 border-t border-border pt-4"><Skeleton className="h-4 w-16" />{rows(2).map((index) => <div key={index} className="flex items-center gap-2 py-1"><Skeleton className="size-7 rounded-full" /><Skeleton className={`h-3 ${width(index + 2)}`} /><Skeleton className="ml-auto h-9 w-36" /><Skeleton className="h-9 w-16" /></div>)}</div>
  </div></LoadingRegion>;
}

/** Archived cards: reference and title on each row. */
export function ArchivedCardsSkeleton({ count = 5 }: { count?: number }) {
  return <LoadingRegion label="Loading archived cards"><div className="-mx-2 space-y-0.5">{rows(count).map((index) => <div key={index} className="flex min-h-9 items-center gap-2 px-2 py-1.5"><Skeleton className="h-3 w-12 shrink-0" /><Skeleton className={`h-3 ${width(index + 1)}`} /></div>)}</div></LoadingRegion>;
}

/** A settings form: label and field pairs, then its save button. */
export function FieldsSkeleton({ label, fields = 2, checkbox = false }: { label: string; fields?: number; checkbox?: boolean }) {
  return <LoadingRegion label={label}><div className="space-y-4">
    {rows(fields).map((n) => <div key={n} className="space-y-2"><Skeleton className="h-3 w-24" /><Skeleton className="h-10 w-full" /></div>)}
    {checkbox ? <div className="flex items-center gap-2"><Skeleton className="size-4 rounded-sm" /><Skeleton className="h-3 w-3/5" /></div> : null}
    <Skeleton className="h-9 w-32" />
  </div></LoadingRegion>;
}

/** Search palette results: grouped rows with project, title and a snippet. */
export function CommandResultsSkeleton() {
  return <LoadingRegion label="Searching" className="p-2"><div className="space-y-1">{rows(4).map((index) => <div key={index} className="space-y-1.5 rounded-md px-2 py-2"><Skeleton className="h-2.5 w-24" /><Skeleton className={`h-3.5 ${width(index + 3)}`} /><Skeleton className="h-3 w-3/4" /></div>)}</div></LoadingRegion>;
}

/** A person picker in a small popover: avatar and name per row. */
export function PickerRowsSkeleton({ label, count = 4 }: { label: string; count?: number }) {
  return <LoadingRegion label={label} className="p-1"><div className="space-y-0.5">{rows(count).map((index) => <div key={index} className="flex min-h-9 items-center gap-2 px-2 py-1.5"><Skeleton className="size-6 shrink-0 rounded-full" /><Skeleton className={`h-3 ${width(index)}`} /></div>)}</div></LoadingRegion>;
}

/** Everything else in the workspace: a page title and a panel of rows. */
export function GenericPageSkeleton() {
  return <main className={PAGE}><PageHeaderSkeleton /><LoadingRegion label="Loading page"><div className="ui-panel divide-y divide-border">{rows(5).map((index) => <div key={index} className="flex items-center gap-3 px-4 py-3.5"><Skeleton className="size-8 shrink-0 rounded-md" /><Skeleton className={`h-3.5 ${width(index)}`} /></div>)}</div></LoadingRegion></main>;
}
