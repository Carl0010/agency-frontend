'use client';

import { LoadingSkeleton } from '@/components/skeleton';

import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Button, PageHeader, EmptyState } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import type { Assignable, Page, Project } from '@/lib/types';
import { useWorkspace } from '@/lib/workspace';
import { Icon } from '@/components/icon';
import { fold, useTeams } from '@/lib/teams';
import { AvatarStack, useRoster } from '@/components/people/person-card';
import { ProjectEditor } from '@/components/projects/project-editor';
import { ProjectIcon } from '@/components/projects/project-icon';
import { ProjectMenu } from '@/components/projects/project-menu';
import { ProjectStatusPill } from '@/components/projects/project-status';
import { ProjectFilterBar, personChoice, teamChoice } from '@/components/projects/project-filters';
import { NO_PROJECT_FILTERS, projectFilterCount, projectFilterSearch, projectsApiQuery, readProjectFilters, type ProjectFilters } from '@/lib/project-filters';

/**
 * Every project the caller can see, as a table: name, the people on it (`/projects/:id/assignable`,
 * each avatar opening a person card) and status. Filters (name, statuses, teams, members, archived)
 * live in the URL (see `lib/project-filters.ts`); a sidebar team heading links here with `?team=`.
 */
export default function ProjectsPage() {
  const ws = useWorkspace(); const router = useRouter(); const params = useSearchParams(); const qc = useQueryClient();
  const [creating, setCreating] = useState(false); const teams = useTeams(ws.id);
  const { roster } = useRoster();
  const read = readProjectFilters(params);
  // The field owns what is typed; the URL follows for links and reloads.
  const [query, setQuery] = useState(read.q);
  const filters: ProjectFilters = { ...read, q: query };
  const apiQuery = projectsApiQuery(filters);
  const projects = useQuery({ queryKey: ['projects', ws.id, { statuses: filters.statuses, teams: filters.teams, members: filters.members, archived: filters.archived }], queryFn: ({ signal }) => api.get<Page<Project>>(`/workspaces/${ws.id}/projects${apiQuery ? `?${apiQuery}` : ''}`, signal) });
  const list = projects.data?.data ?? [];
  const people = useQueries({ queries: list.map((project) => ({ queryKey: ['assignable', project.id], queryFn: ({ signal }: { signal: AbortSignal }) => api.get<Page<Assignable>>(`/projects/${project.id}/assignable`, signal), staleTime: 30_000 })) });
  const go = (next: ProjectFilters) => {
    setQuery(next.q);
    const text = projectFilterSearch(params.toString(), next);
    router.replace(`/w/${ws.id}/projects${text ? `?${text}` : ''}`, { scroll: false });
  };
  const teamChoices = useMemo(() => (teams.data?.data ?? []).filter((item) => !item.archivedAt).map(teamChoice), [teams.data]);
  const memberChoices = useMemo(() => (roster.data?.data ?? []).filter((member) => member.role !== 'guest' && member.status !== 'deactivated').map(personChoice), [roster.data]);
  const filtering = projectFilterCount(filters) > 0;
  const rows = list.map((project, index) => ({ project, people: people[index] }))
    .filter(({ project }) => (filters.archived ? Boolean(project.archivedAt) : true) && fold(project.name).includes(fold(query)));

  return <main className="ui-page">
    <PageHeader title="Projects" actions={<>
      <Link href={`/w/${ws.id}/import`} title="Import from Trello" className="ui-button tap text-secondary-foreground hover:bg-hover"><Icon name="import" /><span className="sr-only sm:not-sr-only">Import from Trello</span></Link><Button onClick={() => setCreating(true)}><Icon name="plus" />New project</Button>
    </>} />
    <ProjectFilterBar filters={filters} onChange={go} teams={teamChoices} members={memberChoices} peopleLoading={roster.isPending} />

    {projects.isPending ? <LoadingSkeleton variant="rows" label="Loading projects" />
      : projects.error ? <div role="alert" className="space-y-3"><p>{errorMessage(projects.error)}</p><Button variant="secondary" onClick={() => void projects.refetch()}>Retry projects</Button></div>
      : rows.length ? <div className="ui-panel overflow-hidden" role="table" aria-label="Projects">
        <div role="row" className="hidden grid-cols-[minmax(0,2fr)_minmax(0,1fr)_8rem_2.75rem] gap-4 border-b border-border bg-subtle px-4 py-2 text-caption font-medium text-muted-foreground sm:grid">
          <span role="columnheader">Name</span><span role="columnheader">Members</span><span role="columnheader">Status</span><span role="columnheader"><span className="sr-only">Actions</span></span>
        </div>
        {rows.map(({ project, people: members }) => <div key={project.id} role="row" data-testid="project-row" className="relative grid grid-cols-[minmax(0,1fr)_auto_2.75rem] items-center gap-x-3 gap-y-2 border-b border-border px-4 py-2.5 last:border-b-0 hover:bg-hover sm:min-h-14 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_8rem_2.75rem] sm:gap-x-4">
          <span role="cell" className="flex min-w-0 items-center gap-3">
            <ProjectIcon project={project} />
            {/* The stretched link opens the board from anywhere in the row; avatars and the menu sit above it. */}
            <Link href={`/w/${ws.id}/p/${project.id}/b/${project.defaultBoardId}`} data-tour="project" className="min-w-0 truncate font-medium after:absolute after:inset-0 after:content-['']">{project.name}</Link>
          </span>
          <span role="cell" className="col-span-3 row-start-2 flex min-w-0 pl-10 sm:col-span-1 sm:row-start-auto sm:pl-0">
            {members?.data ? <AvatarStack people={members.data.data} label={`People on ${project.name}`} size={26} />
              : members?.isError ? null
              : <span aria-label="Loading people" className="flex -space-x-1.5">{[0, 1].map((n) => <span key={n} className="size-[26px] animate-pulse rounded-full bg-muted ring-2 ring-surface motion-reduce:animate-none" />)}</span>}
          </span>
          <span role="cell" className="flex">{project.archivedAt ? <span className="rounded-full border border-border bg-subtle px-2 py-0.5 text-caption font-medium text-muted-foreground">Archived</span> : <ProjectStatusPill project={project} compact />}</span>
          <span role="cell" className="relative z-10 flex justify-end"><ProjectMenu project={project} /></span>
        </div>)}
      </div>
      : filters.archived && !query && projectFilterCount(filters) === 1 ? <EmptyState icon="projects" title="No archived projects" description="Archive a project from the menu next to its name. It stays here until someone restores or deletes it." action={<Button variant="secondary" onClick={() => go({ ...filters, archived: false })}>Show open projects</Button>} />
      : query || filtering ? <EmptyState icon="search" title="No projects match" description={query && !filtering ? `Nothing is named like “${query}”.` : 'No project matches these filters.'} action={<Button variant="secondary" onClick={() => go(NO_PROJECT_FILTERS)}>{filtering ? 'Clear filters' : 'Clear search'}</Button>} />
      : <EmptyState title="No projects shared with you yet" description="Ask a project admin to share a project or add you to a team, or create your own project." action={<div className="flex flex-wrap justify-center gap-2"><Button onClick={() => setCreating(true)}>Create project</Button><Button variant="secondary" onClick={() => { void qc.invalidateQueries({ queryKey: ['projects', ws.id] }); void teams.refetch(); }}>Refresh projects</Button></div>} />}
    {creating ? <ProjectEditor onClose={() => setCreating(false)} onSaved={(project) => { setCreating(false); router.push(`/w/${ws.id}/p/${project.id}/b/${project.defaultBoardId}`); }} /> : null}
  </main>;
}
