'use client';

import { useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Icon } from '@/components/icon';
import { Avatar, Button, Input, Switch } from '@/components/ui';
import { Dialog, DialogActions } from '@/components/ui-dialog';
import { NO_PROJECT_FILTERS, projectFilterCount, type ProjectFilters } from '@/lib/project-filters';
import { PROJECT_STATUSES } from '@/lib/project-status';
import { StatusDot } from './project-status';
import { fold } from '@/lib/teams';
import type { ProjectStatus } from '@/lib/types';

export interface FilterChoice { value: string; label: string; description?: string; icon?: ReactNode }

const toggle = <T extends string>(xs: T[], x: T) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);

const STATUS_CHOICES: FilterChoice[] = PROJECT_STATUSES.map((status) => ({
  value: status.value, label: status.label,
  icon: <StatusDot tone={status.tone} />,
}));

/**
 * The Projects screen's filter row. On a phone: name search and a Filters button that opens a
 * full-screen dialog with every filter. From `sm` up: name search, then one menu each for status,
 * teams and members, an Archived toggle and Clear, side by side.
 */
export function ProjectFilterBar({ filters, onChange, teams, members, peopleLoading }: {
  filters: ProjectFilters; onChange: (next: ProjectFilters) => void;
  teams: FilterChoice[]; members: FilterChoice[]; peopleLoading?: boolean;
}) {
  const [sheet, setSheet] = useState(false);
  const count = projectFilterCount(filters);
  const set = (patch: Partial<ProjectFilters>) => onChange({ ...filters, ...patch });
  const clear = () => onChange({ ...NO_PROJECT_FILTERS, q: filters.q });

  return <div data-testid="project-filters" className="mb-4 flex flex-wrap items-center gap-2">
    <div className="relative min-w-0 flex-1 sm:w-72 sm:flex-none">
      <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input type="search" aria-label="Find a project" placeholder="Search by name" value={filters.q} onChange={(event) => set({ q: event.target.value })} className="pl-9" />
    </div>

    <Button variant="ghost" aria-label="Filters" aria-haspopup="dialog" onClick={() => setSheet(true)}
      className={`shrink-0 border border-border px-2.5 sm:hidden ${count ? 'bg-primary-muted text-primary-text' : ''}`}>
      <Icon name="settings" />Filters{count ? <span className="inline-flex min-w-5 items-center justify-center rounded bg-primary-subtle px-1 text-caption text-primary-text">{count}</span> : null}
    </Button>

    <div className="hidden flex-wrap items-center gap-2 sm:flex">
      <FilterMenu label="Status" choices={STATUS_CHOICES} values={filters.statuses} onChange={(statuses) => set({ statuses: statuses as ProjectStatus[] })} />
      <FilterMenu label="Teams" choices={teams} values={filters.teams} onChange={(values) => set({ teams: values })} searchLabel="Find a team" emptyText="No teams yet" />
      <FilterMenu label="Members" choices={members} values={filters.members} onChange={(values) => set({ members: values })} searchLabel="Find a person" emptyText={peopleLoading ? 'Loading people…' : 'No one here yet'} />
      <Button variant="ghost" aria-pressed={filters.archived} onClick={() => set({ archived: !filters.archived })}
        className={`shrink-0 border border-border px-2.5 ${filters.archived ? 'bg-primary-muted text-primary-text' : ''}`}>
        <Icon name="folder" />Archived
      </Button>
      {count ? <Button variant="ghost" className="shrink-0 px-2" onClick={clear}>Clear</Button> : null}
    </div>

    {sheet ? <Dialog title="Filters" onClose={() => setSheet(false)}>
      <FilterSection title="Status"><ChoiceList label="Status" choices={STATUS_CHOICES} values={filters.statuses} onChange={(statuses) => set({ statuses: statuses as ProjectStatus[] })} /></FilterSection>
      <FilterSection title="Teams"><ChoiceList label="Teams" choices={teams} values={filters.teams} onChange={(values) => set({ teams: values })} searchLabel="Find a team" emptyText="No teams yet" /></FilterSection>
      <FilterSection title="Members"><ChoiceList label="Members" choices={members} values={filters.members} onChange={(values) => set({ members: values })} searchLabel="Find a person" emptyText={peopleLoading ? 'Loading people…' : 'No one here yet'} /></FilterSection>
      <div className="border-t border-border pt-4"><Switch label="Archived projects only" checked={filters.archived} onChange={(archived) => set({ archived })} /></div>
      <DialogActions className="pt-2">
        <Button variant="secondary" disabled={!count} onClick={clear}>Clear all</Button>
        <Button onClick={() => setSheet(false)}>Done</Button>
      </DialogActions>
    </Dialog> : null}
  </div>;
}

function FilterSection({ title, children }: { title: string; children: ReactNode }) {
  return <section aria-label={title} className="space-y-2"><h3 className="text-label font-semibold">{title}</h3>{children}</section>;
}

/** One filter as a button that opens an anchored panel of checkable choices. */
function FilterMenu({ label, choices, values, onChange, searchLabel, emptyText }: {
  label: string; choices: FilterChoice[]; values: string[]; onChange: (values: string[]) => void; searchLabel?: string; emptyText?: string;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<CSSProperties>({ top: 0, left: 0 });
  const chosen = values.filter((value) => choices.some((choice) => choice.value === value));
  const summary = chosen.length === 1 ? choices.find((choice) => choice.value === chosen[0])?.label : null;

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const button = trigger.current; const box = panel.current;
      if (!button || !box) return;
      const anchor = button.getBoundingClientRect();
      const width = box.getBoundingClientRect().width;
      setPosition({ left: Math.max(12, Math.min(anchor.left, window.innerWidth - width - 12)), top: anchor.bottom + 6, maxHeight: Math.max(160, window.innerHeight - anchor.bottom - 20) });
    };
    place();
    window.addEventListener('resize', place);
    document.addEventListener('scroll', place, true);
    return () => { window.removeEventListener('resize', place); document.removeEventListener('scroll', place, true); };
  }, [open]);

  return <>
    <Button ref={trigger} variant="ghost" popoverTarget={id} aria-haspopup="dialog" aria-expanded={open} aria-label={chosen.length ? `${label}: ${chosen.length} selected` : label}
      className={`max-w-56 shrink-0 border border-border px-2.5 ${chosen.length ? 'bg-primary-muted text-primary-text' : ''}`}>
      <span className="min-w-0 truncate">{summary ? <><span className="text-muted-foreground">{label}:</span> {summary}</> : label}</span>
      {chosen.length > 1 ? <span className="inline-flex min-w-5 items-center justify-center rounded bg-primary-subtle px-1 text-caption text-primary-text">{chosen.length}</span> : null}
      <Icon name="chevron" className="size-3 shrink-0 rotate-90" />
    </Button>
    <div ref={panel} id={id} popover="auto" role="dialog" aria-label={label} data-testid={`filter-${label.toLowerCase()}`}
      onToggle={(event) => setOpen(event.newState === 'open')}
      style={position} className="fixed inset-auto m-0 w-72 max-w-[calc(100vw-1.5rem)] overflow-y-auto overscroll-contain rounded-xl border border-border bg-popover p-2 text-foreground shadow-lg">
      {open ? <ChoiceList label={label} choices={choices} values={values} onChange={onChange} searchLabel={searchLabel} emptyText={emptyText} autoFocus /> : null}
      {chosen.length ? <div className="mt-1 border-t border-border pt-1"><Button variant="ghost" className="w-full justify-center text-label" onClick={() => onChange([])}>Clear {label.toLowerCase()}</Button></div> : null}
    </div>
  </>;
}

/** Checkable choices, with a search field once the list is long enough to need one. */
function ChoiceList({ label, choices, values, onChange, searchLabel, emptyText = 'Nothing to choose', autoFocus }: {
  label: string; choices: FilterChoice[]; values: string[]; onChange: (values: string[]) => void; searchLabel?: string; emptyText?: string; autoFocus?: boolean;
}) {
  const [query, setQuery] = useState('');
  const searchable = Boolean(searchLabel) && choices.length > 6;
  const shown = useMemo(() => {
    const needle = fold(query);
    return needle ? choices.filter((choice) => fold(`${choice.label} ${choice.description ?? ''}`).includes(needle)) : choices;
  }, [choices, query]);
  return <div className="space-y-1.5">
    {searchable ? <Input type="search" aria-label={searchLabel} placeholder={`${searchLabel}…`} value={query} autoFocus={autoFocus} onChange={(event) => setQuery(event.target.value)} className="py-1.5 text-label" /> : null}
    <div role="group" aria-label={label} className={`space-y-0.5 ${searchable ? 'max-h-64 overflow-y-auto overscroll-contain' : ''}`}>
      {shown.length ? shown.map((choice) => {
        const selected = values.includes(choice.value);
        return <button key={choice.value} type="button" role="checkbox" aria-checked={selected} onClick={() => onChange(toggle(values, choice.value))}
          className={`tap flex min-h-10 w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-label ${selected ? 'bg-primary-subtle text-primary-text' : 'text-secondary-foreground hover:bg-hover'}`}>
          {choice.icon}
          <span className="min-w-0 flex-1"><span className="block truncate">{choice.label}</span>{choice.description ? <span className="block truncate text-caption text-muted-foreground">{choice.description}</span> : null}</span>
          <span aria-hidden="true" className={`inline-flex size-4 shrink-0 items-center justify-center rounded border ${selected ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-field'}`}>{selected ? <Icon name="check" className="size-3" /> : null}</span>
        </button>;
      }) : <p className="px-2 py-2 text-label text-muted-foreground">{query ? 'No matches' : emptyText}</p>}
    </div>
  </div>;
}

/** People and teams as filter choices, with their avatars. */
export function personChoice(person: { userId: string; name: string; email?: string; avatarUrl: string | null }): FilterChoice {
  return { value: person.userId, label: person.name, description: person.email, icon: <span aria-hidden="true" className="flex"><Avatar person={{ id: person.userId, name: person.name, avatarUrl: person.avatarUrl }} size={22} plain /></span> };
}
export function teamChoice(team: { id: string; name: string }): FilterChoice {
  return { value: team.id, label: team.name, icon: <span aria-hidden="true" className="flex"><Avatar person={{ id: team.id, name: team.name, avatarUrl: null }} size={22} plain /></span> };
}
