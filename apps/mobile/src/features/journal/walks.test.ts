import { describe, expect, it } from '@jest/globals';

import { parseWalks, removeLastWalk } from '@/features/journal/walks';

const walk = (trailId: string, completedAt: string, km: number | null = 1) => ({ trailId, trailName: trailId, completedAt, km });

describe('parseWalks', () => {
  it('conserva los recorridos bien formados y descarta el resto', () => {
    const good = walk('t', '2026-12-25', null);
    expect(parseWalks([good, null, { trailId: 't' }, walk('t', '25-12-2026'), 'x'])).toEqual([good]);
    expect(parseWalks('nada')).toEqual([]);
  });

  it('una distancia imposible queda sin distancia', () => {
    expect(parseWalks([walk('t', '2026-12-25', -3)])[0].km).toBeNull();
  });
});

describe('removeLastWalk', () => {
  it('quita solo el último registro de ese sendero en esa fecha', () => {
    const walks = [walk('a', '2026-12-24'), walk('a', '2026-12-25', 1), walk('b', '2026-12-25'), walk('a', '2026-12-25', 2)];
    expect(removeLastWalk(walks, 'a', '2026-12-25')).toEqual(walks.slice(0, 3));
    expect(removeLastWalk(walks, 'c', '2026-12-25')).toBe(walks);
  });
});
