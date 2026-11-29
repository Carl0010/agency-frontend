'use client';

import { BoardSkeleton } from '@/components/skeleton';

import {
  closestCenter,
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type CollisionDetection,
  type ClientRect,
  type KeyboardCoordinateGetter,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { horizontalListSortingStrategy, SortableContext, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Icon } from '@/components/icon';
import { ProjectArrivalLine } from '@/components/arrival';
import { ConfidencePrompt } from '@/components/arrival-actions';
import { useBoardArrivals } from '@/lib/arrival';
import { useDragAutoScroll } from '@/lib/drag-scroll';
import { useShowArrivals, withArrivals } from '@/lib/board-display';
import { ProjectActions } from '@/components/project-chrome';
import { ProjectHeaderMenu } from '@/components/projects/project-header-menu';
import { ProjectHeaderMore } from '@/components/projects/project-header-more';
import { ProjectIcon } from '@/components/projects/project-icon';
import { ProjectStatusMenu } from '@/components/projects/project-status';
import { ProjectTabs } from '@/components/projects/project-tabs';
import { useToast } from '@/components/toast';
import { Avatar, Switch } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { findCard, moveCardLocal, moveListLocal, upsertCard, upsertList } from '@/lib/board-state';
import { isFiltering, matchesFilters, parseFilters, writeFilters, type BoardFilters } from '@/lib/filters';
import { useProjectRealtime } from '@/lib/realtime';
import type { Board, CardTile, Label, Page, Project } from '@/lib/types';
import { useGroupingClock } from '@/lib/use-grouping-clock';
import { parseGrouping } from '@/lib/board-grouping';
import { useSession } from '@/lib/session';
import { useWorkspace } from '@/lib/workspace';
import { useProjectPeople } from '@/lib/project-people';
import { ProjectError } from '@/components/projects/project-error';
import { AddList } from './add-list';
import { BoardListView } from './list-view';
import { CalendarView } from './calendar-view';
import { CardTileView } from './card-tile';
import { FilterBar } from './filter-bar';
import { ListColumn } from './list-column';
import { GroupedBoard } from './grouped-board';
import { GroupingSelect } from './grouping-select';
import { ProjectMenu } from './project-menu';

type Drag = { type: 'card' | 'list'; activeId: string; board: Board; snapshot: Board };

const listIdOf = (id: string) => id.replace(/^(list|cards):/, '');

/** Resolves a drop target to (list, index-in-list). Containers mean "end of list". */
function resolveOver(board: Board, overId: string): { listId: string; index: number } | null {
  if (overId.startsWith('list:') || overId.startsWith('cards:')) {
    const list = board.lists.find((l) => l.id === listIdOf(overId));
    return list ? { listId: list.id, index: list.cards.length } : null;
  }
  const found = findCard(board, overId);
  return found ? { listId: found.list.id, index: found.index } : null;
}

/** Compare list headers (60px), so columns with different card counts have the same drag target. */
const listHeaderRect = (rect: ClientRect): ClientRect => ({
  left: rect.left, right: rect.right, width: rect.width,
  top: rect.top, bottom: rect.top + 60, height: 60,
});

/** Lists only collide with list headers; cards collide with cards and list bodies. */
const collision: CollisionDetection = (args) => {
  const isList = args.active.data.current?.type === 'list';
  const droppableContainers = args.droppableContainers.filter((c) => (c.data.current?.type === 'list') === isList);
  return isList ? closestCenter({
    ...args, droppableContainers, collisionRect: listHeaderRect(args.collisionRect),
    droppableRects: new Map([...args.droppableRects].map(([id, rect]) => [id, listHeaderRect(rect)])),
  }) : closestCorners({ ...args, droppableContainers });
};

/** List keyboard moves must ignore the inset card-drop zones inside each list. */
const boardKeyboardCoordinates: KeyboardCoordinateGetter = (event, args) => {
  if (args.context.active?.data.current?.type !== 'list') return sortableKeyboardCoordinates(event, args);
  const droppableRects = new Map([...args.context.droppableRects].filter(([id]) =>
    args.context.droppableContainers.get(id)?.data.current?.type === 'list',
  ).map(([id, rect]) => [id, listHeaderRect(rect)]));
  return sortableKeyboardCoordinates(event, { ...args, context: {
    ...args.context, droppableRects,
    collisionRect: args.context.collisionRect ? listHeaderRect(args.context.collisionRect) : null,
  } });
};

export function BoardScreen({ boardId, projectId }: { boardId: string; projectId: string }) {
  const ws = useWorkspace();
  const qc = useQueryClient();
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { user } = useSession();
  const timezone = user?.timezone ?? 'UTC';
  const [drag, setDrag] = useState<Drag | null>(null);
  const [editingListId, setEditingListId] = useState<string | null>(null);
  const onListCreated = (id: string) => setEditingListId(id);
  const onListEditFinished = (id: string) => setEditingListId((current) => current === id ? null : current);
  const showArrivals = useShowArrivals();

  useProjectRealtime(projectId);
  // The scoped project supplies member access; board data also includes the icon.
  const project = useQuery({ queryKey: ['project', projectId], queryFn: () => api.get<Project>(`/projects/${projectId}`) });
  useEffect(() => { if (project.error) toast(errorMessage(project.error)); }, [project.error, toast]);
  const board = useQuery({ queryKey: ['board', boardId], queryFn: () => api.get<Board>(`/boards/${boardId}`) });
  const arrivals = useBoardArrivals(boardId);
  const now = useGroupingClock(board.data, timezone);
  const grouping = parseGrouping(params.get('group'));
  const members = useProjectPeople(ws.id, projectId);
  const labels = useQuery({ queryKey: ['labels', ws.id], queryFn: () => api.get<Page<Label>>(`/workspaces/${ws.id}/labels`) });

  const filters = useMemo(() => parseFilters(new URLSearchParams(params.toString())), [params]);
  const setFilters = (update: (current: BoardFilters) => BoardFilters) => {
    // Client-only filters use Next's integrated History API. Compose against the
    // current URL so rapid selections cannot replace one another with stale props.
    const current = new URLSearchParams(window.location.search);
    const next = writeFilters(current, update(parseFilters(current))).toString();
    window.history.replaceState(null, '', `${pathname}${next ? `?${next}` : ''}${window.location.hash}`);
  };
  const filtering = isFiltering(filters);
  const viewParam = params.get('view');
  const view = viewParam === 'list' || viewParam === 'calendar' ? viewParam : 'kanban';
  const setView = (nextView: 'kanban' | 'list' | 'calendar') => {
    setDrag(null); // A cancelled drag preview must never become the other view's data.
    const next = new URLSearchParams(window.location.search);
    if (nextView === 'kanban') next.delete('view'); else next.set('view', nextView);
    if (nextView !== 'calendar') next.delete('month');
    const query = next.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const autoScroll = useDragAutoScroll();
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // Long-press then drag on touch, so scrolling the board still works (§3.7).
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    // Space lifts, arrows move, Space drops, Esc cancels (AC14). Enter is left free to open a card.
    useSensor(KeyboardSensor, {
      coordinateGetter: boardKeyboardCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space'] },
    }),
  );

  if (board.isPending) return <BoardSkeleton view={view} />;
  if (board.error) return <ProjectError error={board.error} retry={() => void board.refetch()} />;

  const shown = drag?.board ?? board.data;
  const qs = params.toString();
  const cardHref = (cardId: string) => `/w/${ws.id}/p/${projectId}/b/${boardId}/c/${cardId}${qs ? `?${qs}` : ''}`;
  const activeMembers = (members.data?.data ?? []).filter((m) => m.status === 'active' && m.role !== 'guest');
  const setShowArrivals = (on: boolean) => {
    const query = withArrivals(window.location.search, on).toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  function onDragStart(e: DragStartEvent) {
    const current = qc.getQueryData<Board>(['board', boardId]);
    if (!current) return;
    const type = e.active.data.current?.type === 'list' ? 'list' : 'card';
    setDrag({ type, activeId: type === 'list' ? listIdOf(String(e.active.id)) : String(e.active.id), board: current, snapshot: current });
  }

  function onDragOver(e: DragOverEvent) {
    if (!drag || drag.type !== 'card' || !e.over) return;
    const from = findCard(drag.board, drag.activeId);
    const to = resolveOver(drag.board, String(e.over.id));
    // Cross-list moves are applied live so the target list opens a gap; same-list order is handled by the sortable.
    if (!from || !to || to.listId === from.list.id) return;
    const moved = moveCardLocal(drag.board, drag.activeId, to.listId, to.index);
    if (moved) setDrag({ ...drag, board: moved.board });
  }

  function onDragEnd(e: DragEndEvent) {
    const d = drag;
    setDrag(null);
    if (!d || !e.over) return;
    if (d.type === 'card') void commitCardMove(d, String(e.over.id));
    else void commitListMove(d, String(e.over.id));
  }

  async function commitCardMove(d: Drag, overId: string) {
    const to = resolveOver(d.board, overId);
    if (!to) return;
    const result = moveCardLocal(d.board, d.activeId, to.listId, to.index);
    const before = findCard(d.snapshot, d.activeId);
    if (!result || !before) return;
    const originalNext = before.list.cards[before.index + 1]?.id ?? null;
    if (before.list.id === to.listId && originalNext === result.beforeCardId) return;
    // Optimistic: show the drop immediately; a failure restores the snapshot (AC12).
    qc.setQueryData(['board', boardId], result.board);
    try {
      const tile = await api.patch<CardTile>(`/cards/${d.activeId}/move`, { listId: to.listId, beforeCardId: result.beforeCardId });
      qc.setQueryData<Board>(['board', boardId], (b) => (b ? upsertCard(b, tile) : b));
    } catch (err) {
      qc.setQueryData(['board', boardId], d.snapshot);
      toast(`Couldn't move the card: ${errorMessage(err)} It's back where it was.`);
    } finally {
      void qc.invalidateQueries({ queryKey: ['board', boardId] });
    }
  }

  async function commitListMove(d: Drag, overId: string) {
    const overList = overId.startsWith('list:') || overId.startsWith('cards:') ? listIdOf(overId) : findCard(d.board, overId)?.list.id;
    const index = d.board.lists.findIndex((l) => l.id === overList);
    const from = d.board.lists.findIndex((l) => l.id === d.activeId);
    if (index < 0 || from < 0 || index === from) return;
    const result = moveListLocal(d.board, d.activeId, index);
    if (!result) return;
    qc.setQueryData(['board', boardId], result.board);
    try {
      const view = await api.patch<{ id: string; boardId: string; name: string; position: number }>(`/lists/${d.activeId}/position`, {
        beforeListId: result.beforeListId,
      });
      qc.setQueryData<Board>(['board', boardId], (b) => (b ? upsertList(b, view) : b));
    } catch (err) {
      qc.setQueryData(['board', boardId], d.snapshot);
      toast(`Couldn't move the list: ${errorMessage(err)}`);
    } finally {
      void qc.invalidateQueries({ queryKey: ['board', boardId] });
    }
  }

  const activeCard = drag?.type === 'card' ? findCard(drag.board, drag.activeId)?.card : undefined;
  const activeList = drag?.type === 'list' ? drag.board.lists.find((l) => l.id === drag.activeId) : undefined;

  return (
    <div data-testid="board-canvas" className="flex h-full bg-board-canvas">
      <div className="flex min-w-0 flex-1 flex-col">
        {/* The essentials only: name, status, Share. The rest is in the ⋯ menu and the Filters panel.
            Phones keep just the name and status; everything else is in More. */}
        <div data-testid="board-project-header" className="flex shrink-0 items-center gap-2 border-b border-border bg-chrome px-3 py-1.5 sm:gap-3 sm:px-4 sm:py-2">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
            <ProjectIcon project={{ color: project.data?.color ?? shown.project.color, icon: project.data?.icon ?? shown.project.icon }} />
            <h1 className="min-w-0 truncate text-body-lg font-semibold leading-6 sm:text-lg" data-testid="board-title">
              {project.data?.name ?? shown.project.name}
            </h1>
            {project.data ? <span className="hidden sm:contents"><ProjectHeaderMenu project={project.data} /></span> : null}
            {project.data?.archivedAt ? <span data-testid="project-archived" className="shrink-0 rounded-full border border-border bg-subtle px-2 py-0.5 text-caption font-medium text-muted-foreground">Archived</span> : null}
            {project.data ? <ProjectStatusMenu project={project.data} compact /> : null}
            <span aria-hidden="true" className="mx-0.5 hidden h-5 w-px bg-border sm:block" />
            <span className="hidden sm:contents"><ProjectTabs project={{ id: projectId, defaultBoardId: project.data?.defaultBoardId ?? boardId }} /></span>
            {showArrivals ? <span className="hidden md:inline"><ProjectArrivalLine projectId={projectId} /></span> : null}
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <div role="group" aria-label="Project members" className="hidden -space-x-1.5 lg:flex">
              {activeMembers.slice(0, 5).map((member) => (
                <Avatar key={member.userId} person={{ id: member.userId, name: member.name, avatarUrl: member.avatarUrl }} size={26} />
              ))}
            </div>
            {/* Phones: the name and status stay; tabs, Share and the menus fold into More. */}
            <span className="hidden sm:contents">
              <ProjectActions projectId={projectId} />
              <ProjectMenu projectId={projectId} boardId={boardId} canEdit={project.data?.access === 'admin'} cardHref={cardHref} />
            </span>
            {project.data ? <ProjectHeaderMore project={project.data} board={{ id: boardId, cardHref }} /> : null}
          </div>
        </div>
        <FilterBar filters={filters} onChange={setFilters} members={activeMembers} labels={labels.data?.data ?? []}
          leading={
            <div role="group" aria-label="Board view" className="inline-flex shrink-0 gap-0.5 rounded-lg border border-border bg-background p-0.5">
              <button type="button" aria-pressed={view === 'kanban'} aria-label="Kanban" onClick={() => setView('kanban')} className={`ui-button tap min-h-8 gap-1.5 px-2.5 ${view === 'kanban' ? 'bg-surface text-foreground shadow-sm' : 'text-muted-foreground hover:bg-hover'}`}><Icon name="board" /><span className="hidden sm:inline">Kanban</span></button>
              <button type="button" aria-pressed={view === 'list'} aria-label="List" onClick={() => setView('list')} className={`ui-button tap min-h-8 gap-1.5 px-2.5 ${view === 'list' ? 'bg-surface text-foreground shadow-sm' : 'text-muted-foreground hover:bg-hover'}`}><Icon name="list" /><span className="hidden sm:inline">List</span></button>
              <button type="button" aria-pressed={view === 'calendar'} aria-label="Calendar" onClick={() => setView('calendar')} className={`ui-button tap min-h-8 gap-1.5 px-2.5 ${view === 'calendar' ? 'bg-surface text-foreground shadow-sm' : 'text-muted-foreground hover:bg-hover'}`}><Icon name="calendar" /><span className="hidden sm:inline">Calendar</span></button>
            </div>
          }
          options={<>
            {view === 'calendar' ? null : <GroupingSelect stacked />}
            <Switch className="max-sm:min-h-11" checked={showArrivals} onChange={setShowArrivals} label="Show arrival estimates" />
          </>}
        />
        {showArrivals ? arrivals.error ? <p role="alert" className="px-4 py-1 text-caption text-danger-text">{errorMessage(arrivals.error)}</p> : arrivals.data?.history === 'insufficient' ? <p className="px-4 py-1 text-caption text-muted-foreground">Arrival estimates appear once the team has finished 20 cards.</p> : null : null}
        {/* The weekly question belongs to arrival estimates: it shows only when they are on. */}
        {showArrivals ? <ConfidencePrompt projectId={projectId} /> : null}

        {view === 'calendar' ? <CalendarView board={board.data} filters={filters} now={now} timezone={timezone} cardHref={cardHref} /> : grouping !== 'list' ? <GroupedBoard key={`${grouping}:${view}`} board={board.data} grouping={grouping} view={view} filters={filters} now={now} timezone={timezone} cardHref={cardHref} /> : view === 'list' ? <BoardListView editingListId={editingListId} onListCreated={onListCreated} onListEditFinished={onListEditFinished} board={shown} filters={filters} now={now} cardHref={cardHref} activeDrag={drag} onDragStart={onDragStart} onDragOver={onDragOver} onDragEnd={onDragEnd} onDragCancel={() => setDrag(null)} /> : <DndContext
          sensors={sensors}
          collisionDetection={collision}
          onDragStart={onDragStart}
          onDragOver={onDragOver}
          onDragEnd={onDragEnd}
          onDragCancel={() => setDrag(null)}
          autoScroll={autoScroll}
        >
          {/* Phones swipe between full-height columns; the next one peeks in at the edge. Snapping
              pauses during a drag, or each small auto-scroll would jump a whole column. */}
          <div className={`flex min-h-0 flex-1 items-start gap-3 overflow-auto scroll-px-3 p-3 sm:snap-none sm:gap-4 sm:p-4 ${drag ? 'snap-none' : 'snap-x snap-mandatory'}`} data-testid="board-lists">
            <SortableContext items={shown.lists.map((l) => `list:${l.id}`)} strategy={horizontalListSortingStrategy}>
              {shown.lists.map((l) => (
                <ListColumn
                  key={l.id}
                  list={l}
                  cards={filtering ? l.cards.filter((c) => matchesFilters(c, filters, now)) : l.cards}
                  board={shown}
                  now={now}
                  cardHref={cardHref}
                  dndDisabled={filtering}
                  startEditing={editingListId === l.id}
                  onEditingFinished={() => onListEditFinished(l.id)}
                />
              ))}
            </SortableContext>
            <AddList boardId={boardId} onCreated={onListCreated} />
          </div>
          <DragOverlay>
            {activeCard ? (
              <div className="w-80">
                <CardTileView card={activeCard} now={now} dragging />
              </div>
            ) : activeList ? (
              <div className="w-80 rounded-xl border border-border bg-lane p-4 text-sm font-semibold shadow-lg">{activeList.name}</div>
            ) : null}
          </DragOverlay>
        </DndContext>}
      </div>
    </div>
  );
}
