'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { api } from './api';
import type { Page, Project, Role } from './types';

/** How many recently opened projects the sidebar lists (the API keeps the same limit). */
export const RECENT_LIMIT = 10;

export const recentProjectsKey = (workspaceId: string) => ['projects', workspaceId, { recent: true }] as const;

/** Pure: the opened project moved to the front without repeats, at most `RECENT_LIMIT` long. Unknown ids leave the list as it is. */
export function moveToFront<T extends { id: string }>(projects: readonly T[], projectId: string): T[] {
  const opened = projects.find((project) => project.id === projectId);
  if (!opened) return [...projects].slice(0, RECENT_LIMIT);
  return [opened, ...projects.filter((project) => project.id !== projectId)].slice(0, RECENT_LIMIT);
}

/**
 * The person's last opened projects in the workspace, newest first, whatever their status and archived
 * or not. Kept by the API per person, so phone and desktop show the same list. Opening a project (the
 * route's `currentProjectId`) moves it to the front at once and tells the API.
 */
export function useRecentProjects(workspaceId: string, role: Role, currentProjectId?: string) {
  const queryClient = useQueryClient();
  const member = role !== 'guest';
  const recent = useQuery({
    queryKey: recentProjectsKey(workspaceId),
    queryFn: () => api.get<Page<Project>>(`/workspaces/${workspaceId}/projects?recent=true`),
    enabled: member,
  });
  useEffect(() => {
    if (!member || !currentProjectId) return;
    const key = recentProjectsKey(workspaceId);
    queryClient.setQueryData<Page<Project>>(key, (page) => (page ? { ...page, data: moveToFront(page.data, currentProjectId) } : page));
    let live = true;
    api
      .put(`/projects/${currentProjectId}/open`)
      .then(() => { if (live) void queryClient.invalidateQueries({ queryKey: key, exact: true }); })
      // A missed open only leaves Recent a step behind; it never blocks the project.
      .catch(() => undefined);
    return () => { live = false; };
  }, [member, workspaceId, currentProjectId, queryClient]);
  return { projects: (recent.data?.data ?? []).slice(0, RECENT_LIMIT), pending: member && recent.isPending };
}
