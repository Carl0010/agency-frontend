import { OPEN_STATUSES, PROJECT_STATUSES } from './project-status';
import type { ProjectStatus } from './types';

/**
 * The Projects screen's filters, kept in the URL: `?q=` (name), `?status=` (statuses, comma-separated),
 * `?team=` and `?member=` (ids, comma-separated) and `?archived=true` (archived projects only).
 * Nothing chosen means every project that is not archived. Status, teams and people are answered
 * by the API; the name search runs on the loaded list as you type.
 */
export interface ProjectFilters {
  q: string;
  statuses: ProjectStatus[];
  teams: string[];
  members: string[];
  archived: boolean;
}

export const NO_PROJECT_FILTERS: ProjectFilters = { q: '', statuses: [], teams: [], members: [], archived: false };

const STATUS_VALUES = new Set<string>(PROJECT_STATUSES.map((status) => status.value));
const list = (raw: string | null) => [...new Set((raw ?? '').split(',').map((part) => part.trim()).filter(Boolean))];

export function readProjectFilters(params: { get(name: string): string | null }): ProjectFilters {
  const raw = params.get('status');
  // Links from before multi-select: `open`, `all` and `archived` were the old single choices.
  const statuses = raw === 'open' ? [...OPEN_STATUSES]
    : list(raw).filter((value): value is ProjectStatus => STATUS_VALUES.has(value));
  return {
    q: params.get('q') ?? '',
    statuses: PROJECT_STATUSES.map((status) => status.value).filter((value) => statuses.includes(value)),
    teams: list(params.get('team')),
    members: list(params.get('member')),
    archived: params.get('archived') === 'true' || raw === 'archived',
  };
}

/** The `/workspaces/:id/projects` query string for the server-side filters ('' for none). */
export function projectsApiQuery(filters: ProjectFilters): string {
  const query = new URLSearchParams();
  if (filters.statuses.length) query.set('status', filters.statuses.join(','));
  if (filters.teams.length) query.set('team', filters.teams.join(','));
  if (filters.members.length) query.set('member', filters.members.join(','));
  if (filters.archived) query.set('archived', 'true');
  return query.toString().replaceAll('%2C', ',');
}

/** The page's own search string after a change, keeping any unrelated parameters. */
export function projectFilterSearch(current: string, filters: ProjectFilters): string {
  const search = new URLSearchParams(current);
  const put = (key: string, value: string) => { if (value) search.set(key, value); else search.delete(key); };
  put('q', filters.q);
  put('status', filters.statuses.join(','));
  put('team', filters.teams.join(','));
  put('member', filters.members.join(','));
  put('archived', filters.archived ? 'true' : '');
  return search.toString().replaceAll('%2C', ',');
}

/** How many filter choices are on, not counting the name search: the badge on the phone's Filters button. */
export function projectFilterCount(filters: ProjectFilters): number {
  return filters.statuses.length + filters.teams.length + filters.members.length + (filters.archived ? 1 : 0);
}
