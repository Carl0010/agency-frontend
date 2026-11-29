'use client';

import Link from 'next/link';
import { Icon } from '@/components/icon';
import { NotificationBell } from '@/components/notifications';
import { useWorkspace } from '@/lib/workspace';
import { ADMIN_CONSOLE_PATH, canOpenAdminConsole, RAIL_LABELS, TEAMS_PATH, type WorkspaceModule } from './workspace-modules';

/** The 56px rail switches modules; the neighboring sidebar owns their details. Each icon carries its short name. */
export function ModuleRail({ activeModule, onNavigate }: { activeModule: WorkspaceModule; onNavigate?: () => void }) {
  const ws = useWorkspace();
  const base = `/w/${ws.id}`;
  return (
    <div className="flex h-full flex-col" data-testid="module-rail">
      <nav aria-label="Main modules" className="flex min-h-0 flex-1 flex-col items-center gap-1.5 overflow-y-auto py-3">
        <Link href={`${base}/projects`} onClick={onNavigate} title="Projects" aria-current={activeModule === 'projects' ? 'location' : undefined} className="ui-module-link tap">
          <Icon name="projects" className="size-5" /><span>{RAIL_LABELS.projects}</span>
        </Link>
        <NotificationBell active={activeModule === 'inbox'} onNavigate={onNavigate} />
        <Link href={base + TEAMS_PATH} onClick={onNavigate} title="Teams" aria-current={activeModule === 'teams' ? 'location' : undefined} className="ui-module-link tap">
          <Icon name="people" className="size-5" /><span>{RAIL_LABELS.teams}</span>
        </Link>
        {canOpenAdminConsole(ws.role) ? <Link href={base + ADMIN_CONSOLE_PATH} onClick={onNavigate} title="Admin console" aria-label="Admin console" aria-current={activeModule === 'admin' ? 'location' : undefined} className="ui-module-link tap">
          <Icon name="settings" className="size-5" /><span aria-hidden="true">{RAIL_LABELS.admin}</span>
        </Link> : null}
      </nav>
    </div>
  );
}
