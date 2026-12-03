// Edge-id stability of normalise() under vertex drags, collinear removal and short-edge merge (plan req 6, test 43).
import { describe, it, expect } from 'vitest';
import { normalise } from '../src/compute/normalise';
import type { Pt } from '../src/compute/normalise';

const ids4 = ['e0', 'e1', 'e2', 'e3'];

describe('normalise edge id stability', () => {
  it('drag of vertex 2 by 1.5 m keeps every edge id', () => {
    const rect: Pt[] = [[0, 0], [40, 0], [40, 30], [0, 30]];
    const dragged: Pt[] = [[0, 0], [40, 0], [41.5, 30], [0, 30]];
    const a = normalise(rect, ids4);
    const b = normalise(dragged, ids4);
    expect(b.ring).toHaveLength(4);
    expect(b.edgeIds).toEqual(['e0', 'e1', 'e2', 'e3']);
    expect(b.edgeIds[0]).toBe(a.edgeIds[0]);
    expect(b.edgeIds[3]).toBe('e3');
  });

  it('collinear middle vertex is removed and the merged edge keeps its start-vertex id', () => {
    const ring: Pt[] = [[0, 0], [20, 0], [40, 0], [40, 30], [0, 30]];
    const ids = ['e0', 'e1', 'e2', 'e3', 'e4'];
    const n = normalise(ring, ids);
    expect(n.ring).toEqual([[0, 0], [40, 0], [40, 30], [0, 30]]);
    expect(n.edgeIds).toEqual(['e0', 'e2', 'e3', 'e4']);
  });

  it('short edge (< 0.5 m) is merged and the survivor keeps the longer neighbour id', () => {
    const ring: Pt[] = [[0, 0], [40, 0], [40, 30], [39.8, 30.2], [0, 30]];
    const ids = ['e0', 'e1', 'e2', 'e3', 'e4'];
    const n = normalise(ring, ids);
    expect(n.ring).toHaveLength(4);
    expect(n.edgeIds).toEqual(['e0', 'e1', 'e3', 'e4']);
    expect(n.edgeIds).not.toContain('e2');
  });
});
