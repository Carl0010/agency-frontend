import { moveToFront, RECENT_LIMIT } from './recent-projects';

describe('recent projects', () => {
  it('moves the opened project to the front without repeats and keeps at most the limit', () => {
    const projects = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    expect(moveToFront(projects, 'b').map((p) => p.id)).toEqual(['b', 'a', 'c']);
    expect(moveToFront(projects, 'a').map((p) => p.id)).toEqual(['a', 'b', 'c']);
    expect(moveToFront(projects, 'unknown').map((p) => p.id)).toEqual(['a', 'b', 'c']);
    const many = Array.from({ length: RECENT_LIMIT + 3 }, (_, i) => ({ id: `p${i}` }));
    expect(moveToFront(many, `p${RECENT_LIMIT + 2}`)).toHaveLength(RECENT_LIMIT);
    expect(moveToFront(many, `p${RECENT_LIMIT + 2}`)[0]?.id).toBe(`p${RECENT_LIMIT + 2}`);
  });

  it('shows ten at most', () => {
    expect(RECENT_LIMIT).toBe(10);
  });
});
