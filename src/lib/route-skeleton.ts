/**
 * Which page-shaped skeleton stands in for a workspace route while it loads, so the shapes match the
 * page that is coming (a table for Projects, a board for a project, messages for a channel).
 */
export type RouteSkeleton =
  | 'projects' | 'teams' | 'admin-teams' | 'team' | 'inbox' | 'search' | 'members' | 'billing'
  | 'notifications' | 'import-job' | 'board' | 'chat' | 'my-tasks' | 'generic';

export function routeSkeleton(pathname: string): RouteSkeleton {
  const parts = pathname.split('?')[0]!.split('/').filter(Boolean);
  // `/w/:workspaceId/...`: look at what follows the workspace.
  const rest = parts[0] === 'w' ? parts.slice(2) : parts;
  const [first, second, third] = rest;
  if (!first || first === 'projects') return 'projects';
  if (first === 'teams') return second ? 'team' : 'teams';
  if (first === 'inbox') return 'inbox';
  if (first === 'search') return 'search';
  if (first === 'my-tasks') return 'my-tasks';
  // `/chat` and `/team` now redirect to the board (project chat is hidden for now).
  if (first === 'p' && second) return 'board';
  if (first === 'import' && second) return 'import-job';
  if (first === 'me' && second === 'notifications') return 'notifications';
  if (first === 'settings') {
    if (second === 'teams') return third ? 'team' : 'admin-teams';
    if (second === 'members') return 'members';
    if (second === 'billing') return 'billing';
    if (second === 'notifications') return 'notifications';
  }
  return 'generic';
}

/** The board view a URL asks for, as the board reads it. */
export function boardViewFrom(view: string | null): 'kanban' | 'list' | 'calendar' {
  return view === 'list' || view === 'calendar' ? view : 'kanban';
}
