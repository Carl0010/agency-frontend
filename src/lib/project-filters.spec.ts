import { NO_PROJECT_FILTERS, projectFilterCount, projectFilterSearch, projectsApiQuery, readProjectFilters } from './project-filters';

const read = (search: string) => readProjectFilters(new URLSearchParams(search));

describe('Projects screen filters', () => {
  it('starts with nothing chosen and asks the API for every project that is not archived', () => {
    expect(read('')).toEqual(NO_PROJECT_FILTERS);
    expect(projectsApiQuery(read(''))).toBe('');
  });

  it('reads several statuses, teams and people, in the status list order and without repeats', () => {
    const filters = read('q=acme&status=on_hold,planned,bogus,planned&team=t1,t2&member=u1&archived=true');
    expect(filters).toEqual({ q: 'acme', statuses: ['planned', 'on_hold'], teams: ['t1', 't2'], members: ['u1'], archived: true });
    expect(projectsApiQuery(filters)).toBe('status=planned,on_hold&team=t1,t2&member=u1&archived=true');
    expect(projectFilterCount(filters)).toBe(6);
  });

  it('keeps old links working: Open, All and Archived', () => {
    expect(read('status=open').statuses).toEqual(['planned', 'in_progress', 'on_hold']);
    expect(read('status=all').statuses).toEqual([]);
    expect(read('status=archived')).toMatchObject({ statuses: [], archived: true });
    expect(read('team=t1').teams).toEqual(['t1']);
  });

  it('writes the URL back, dropping empty filters and keeping other parameters', () => {
    expect(projectFilterSearch('status=open&tour=1', { ...NO_PROJECT_FILTERS, statuses: ['completed', 'cancelled'], members: ['u1', 'u2'] }))
      .toBe('status=completed,cancelled&tour=1&member=u1,u2');
    expect(projectFilterSearch('q=x&team=t1&archived=true', NO_PROJECT_FILTERS)).toBe('');
  });
});
