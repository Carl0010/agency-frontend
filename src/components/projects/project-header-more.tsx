'use client';

import Link from 'next/link';
import { useId, useRef, useState } from 'react';
import { ArrivalSettingsForm } from '@/components/arrival-settings';
import { ArchivedCards } from '@/components/board/project-menu';
import { Icon } from '@/components/icon';
import { Dialog } from '@/components/ui-dialog';
import type { Project } from '@/lib/types';
import { ProjectEditor } from './project-editor';
import { DeleteProjectDialog, useProjectLifecycle } from './project-header-menu';
import { ProjectSharing } from './project-sharing';
import { useProjectSections } from './project-tabs';

type Dialogs = 'share' | 'edit' | 'delete' | 'archived' | 'arrival';

/**
 * Phones only: the project header keeps the name and status, and everything else lives here.
 * The sections (Board, Shared, Team), Share, and on a board the project's own actions: Edit,
 * Archive or Restore, Archived cards, Arrival settings and, for admins, Delete. Wider screens
 * keep these as tabs, buttons and the header's own menus. No project-name title, no Open board.
 */
export function ProjectHeaderMore({ project, board }: { project: Project; board?: { id: string; cardHref: (id: string) => string } }) {
  const id = useId();
  const menu = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const [dialog, setDialog] = useState<Dialogs | null>(null);
  const sections = useProjectSections(project);
  const { archived, admin, busy, toggleArchive, afterDelete } = useProjectLifecycle(project);
  const unread = sections.some((section) => section.unread);
  const items = () => [...(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)') ?? [])];
  const close = () => menu.current?.hidePopover();
  const open = (which: Dialogs) => { close(); setDialog(which); };
  const item = 'ui-nav-link tap w-full';

  return <>
    <button type="button" popoverTarget={id} aria-haspopup="menu" aria-label={unread ? 'More project options, unread messages' : 'More project options'} data-testid="project-header-more" disabled={busy}
      onClick={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        setPosition({ top: rect.bottom + 4, left: Math.max(8, Math.min(rect.right - 240, window.innerWidth - 248)) });
      }}
      className="tap relative inline-flex size-9 shrink-0 items-center justify-center rounded-md text-secondary-foreground hover:bg-hover hover:text-foreground disabled:opacity-60 sm:hidden">
      <Icon name="more" />
      {unread ? <span aria-hidden="true" data-testid="unread-dot" className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-primary" /> : null}
    </button>
    <div ref={menu} id={id} popover="auto" role="menu" aria-label="More project options" style={position}
      onToggle={(event) => { if (event.newState === 'open') items()[0]?.focus(); }}
      onKeyDown={(event) => {
        const all = items(); const index = all.indexOf(document.activeElement as HTMLElement);
        const next = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: all.length - 1 }[event.key];
        if (next === undefined) return;
        event.preventDefault(); all[(next + all.length) % all.length]?.focus();
      }}
      className="fixed m-0 max-h-[calc(100dvh-5rem)] w-60 overflow-y-auto rounded-xl border border-border bg-popover p-1.5 text-foreground shadow-lg">
      {sections.map((section) => (
        <Link key={section.label} href={section.href} role="menuitem" tabIndex={-1} aria-current={section.selected ? 'page' : undefined} onClick={close}
          className={`${item} ${section.selected ? 'bg-subtle font-medium text-foreground' : ''}`}>
          <Icon name={section.icon} />
          <span className="min-w-0 flex-1 truncate">{section.label}</span>
          {section.unread ? <span role="img" aria-label={`Unread in ${section.label}`} className="size-1.5 shrink-0 rounded-full bg-primary" /> : null}
        </Link>
      ))}
      {admin || board ? <div role="separator" className="my-1 h-px bg-border" /> : null}
      {admin ? <button type="button" role="menuitem" tabIndex={-1} className={item} onClick={() => open('share')}><Icon name="people" />Share</button> : null}
      {board ? <>
        <button type="button" role="menuitem" tabIndex={-1} className={item} onClick={() => open('edit')}><Icon name="settings" />Edit project</button>
        <button type="button" role="menuitem" tabIndex={-1} className={item} onClick={() => { close(); void toggleArchive(); }}><Icon name="inbox" />{archived ? 'Restore project' : 'Archive project'}</button>
        <button type="button" role="menuitem" tabIndex={-1} className={item} onClick={() => open('archived')}><Icon name="inbox" />Archived cards</button>
        <button type="button" role="menuitem" tabIndex={-1} className={item} onClick={() => open('arrival')}><Icon name="clock" />Arrival settings</button>
        {admin ? <>
          <div role="separator" className="my-1 h-px bg-border" />
          <button type="button" role="menuitem" tabIndex={-1} className={`${item} text-danger-text hover:text-danger-text`} onClick={() => open('delete')}><Icon name="trash" />Delete project</button>
        </> : null}
      </> : null}
    </div>
    {dialog === 'share' ? <ProjectSharing project={project} onClose={() => setDialog(null)} /> : null}
    {dialog === 'edit' ? <ProjectEditor project={project} onClose={() => setDialog(null)} onSaved={() => setDialog(null)} /> : null}
    {dialog === 'delete' ? <DeleteProjectDialog project={project} onClose={() => setDialog(null)} onDeleted={async () => { setDialog(null); await afterDelete(); }} /> : null}
    {dialog === 'archived' && board ? <Dialog title="Archived cards" onClose={() => setDialog(null)}><ArchivedCards boardId={board.id} cardHref={board.cardHref} onOpen={() => setDialog(null)} /></Dialog> : null}
    {dialog === 'arrival' ? <Dialog title="Arrival settings" onClose={() => setDialog(null)}><ArrivalSettingsForm projectId={project.id} canEdit={admin} /></Dialog> : null}
  </>;
}
