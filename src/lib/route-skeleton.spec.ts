import { boardViewFrom, routeSkeleton } from './route-skeleton';

describe('routeSkeleton', () => {
  it.each([
    ['/w/ws1', 'projects'],
    ['/w/ws1/projects', 'projects'],
    ['/w/ws1/teams', 'teams'],
    ['/w/ws1/teams/t1', 'team'],
    ['/w/ws1/settings/teams', 'admin-teams'],
    ['/w/ws1/settings/teams/t1', 'team'],
    ['/w/ws1/settings/members', 'members'],
    ['/w/ws1/settings/billing', 'billing'],
    ['/w/ws1/me/notifications', 'notifications'],
    ['/w/ws1/inbox', 'inbox'],
    ['/w/ws1/search?q=a', 'search'],
    ['/w/ws1/my-tasks', 'my-tasks'],
    ['/w/ws1/p/p1', 'board'],
    ['/w/ws1/p/p1/b/b1', 'board'],
    ['/w/ws1/p/p1/b/b1/c/c1', 'board'],
    ['/w/ws1/p/p1/chat', 'board'],
    ['/w/ws1/p/p1/team', 'board'],
    ['/w/ws1/import', 'generic'],
    ['/w/ws1/import/j1', 'import-job'],
    ['/w/ws1/me', 'generic'],
  ])('%s → %s', (path, expected) => {
    expect(routeSkeleton(path)).toBe(expected);
  });

  it('reads the board view like the board does', () => {
    expect(boardViewFrom('list')).toBe('list');
    expect(boardViewFrom('calendar')).toBe('calendar');
    expect(boardViewFrom(null)).toBe('kanban');
    expect(boardViewFrom('compact')).toBe('kanban');
  });
});
