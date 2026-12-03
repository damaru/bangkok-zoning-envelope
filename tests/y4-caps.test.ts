// ย.4 fixture checks: MR55 width-based road setback and class GFA caps (plan req 13, gaps 1 and 2).
import { describe, it, expect } from 'vitest';
import { compute } from '../src/compute';
import { mr55RoadSetback } from '../src/compute/setbacks';
import rules from './fixtures/rules-y4.json';
import type { RulesFile } from '../src/compute/rules';

const R = rules as unknown as RulesFile;
const M = R.roadSetbackMr55!;

describe('MR55 road setback by width', () => {
  it('under 10 m: 6 m from centre line, so 6 - W/2 from the boundary', () => {
    expect(mr55RoadSetback(8, M)).toBeCloseTo(2, 9);
  });
  it('10 to 20 m: a tenth of the width from the boundary', () => {
    expect(mr55RoadSetback(10, M)).toBeCloseTo(1, 9);
    expect(mr55RoadSetback(15, M)).toBeCloseTo(1.5, 9);
  });
  it('over 20 m: 2 m from the boundary', () => {
    expect(mr55RoadSetback(24, M)).toBe(2);
  });
});

describe('class GFA caps on ย.4', () => {
  const plot: [number, number][] = [[0, 0], [50, 0], [50, 50], [0, 50]];
  const edges = [
    { id: 'r', class: 'road' as const, openings: true },
    { id: 's1', class: 'side' as const, openings: true },
    { id: 'b', class: 'rear' as const, openings: true },
    { id: 's2', class: 'side' as const, openings: true },
  ];
  it('caps every design at the 10,000 m2 large-class limit', () => {
    const res = compute({ plot, edges, roadWidth: { value: 10, source: 'user' }, buildingType: 'condo', toggles: {} }, R);
    expect(res.sizeClass).toBe('large');
    for (const d of res.designs) expect(d.totalGfa).toBeLessThanOrEqual(10000 + 1e-6);
  });
});
